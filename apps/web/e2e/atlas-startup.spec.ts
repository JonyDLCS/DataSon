import { expect, test } from '@playwright/test';
import type { ChoroplethSeriesResponse, IndicatorSummary } from '../lib/api';

const periods = ['2010', '2020'];
const density = {
  code: 'population_density',
  name: 'Population density',
  domain: 'population',
  unit: 'people/km²',
  available_periods: periods,
};
const newIndicator = { ...density, code: 'water_access', name: 'Water access', unit: '%' };

function series(indicator: IndicatorSummary): ChoroplethSeriesResponse {
  return {
    indicator: { ...indicator, palette_key: 'population_density' },
    periods,
    class_breaks: [1, 2, 3, 4, 5],
    geographies: [{
      code: '26030',
      name: 'Hermosillo',
      values: {
        '2010': { value: 2, rank: 1, status: 'observed' },
        '2020': { value: 4, rank: 1, status: 'observed' },
      },
    }],
    metadata: { provenance: null },
  };
}

test.beforeEach(async ({ page }) => {
  await page.route(/basemaps\.cartocdn\.com\/.*\/style\.json/, (route) => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: { version: 8, sources: {}, layers: [] },
  }));
});

test('draws the map and searches while the live catalog and series wait', async ({ page }) => {
  let releaseCatalog!: () => void;
  let releaseSeries!: () => void;
  const catalog = new Promise<void>((resolve) => { releaseCatalog = resolve; });
  const data = new Promise<void>((resolve) => { releaseSeries = resolve; });
  let seriesRequests = 0;

  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/indicators')) {
      await catalog;
      return route.fulfill({ json: [density, newIndicator] });
    }
    if (url.pathname.endsWith('/series')) {
      seriesRequests++;
      await data;
      return route.fulfill({ json: series(density) });
    }
    return route.fulfill({ status: 500 });
  });

  await page.goto('/atlas', { waitUntil: 'domcontentloaded' });
  const map = page.locator('[data-map-mode]');
  const canvas = map.locator('canvas.maplibregl-canvas');
  await expect(canvas).toBeVisible();
  await expect(map).toHaveAttribute('data-map-mode', 'flat');
  await expect(map).not.toHaveAttribute('data-map-indicator', /.+/);
  const tooltip = page.locator('div[class*="bottom-20"][class*="pointer-events-none"]');
  const bounds = (await canvas.boundingBox())!;
  await expect(async () => {
    const x = bounds.x + bounds.width * 0.49;
    const y = bounds.y + bounds.height * 0.56;
    await page.mouse.move(x - 2, y);
    await page.mouse.move(x, y);
    await expect(tooltip).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 10_000 });
  await page.getByRole('combobox', { name: 'Search municipalities' }).fill('Hermosillo');
  await expect(page.getByRole('option', { name: /Hermosillo/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Search municipalities' }).press('Escape');

  releaseCatalog();
  await page.getByRole('button', { name: /Indicator Population density/ }).click();
  await expect(page.getByRole('option', { name: /Water access/ })).toBeVisible();
  await page.getByRole('button', { name: /Indicator Population density/ }).click();
  await page.getByRole('slider', { name: 'Period' }).press('ArrowLeft');
  await expect(map).toHaveAttribute('data-map-period', '2010');

  releaseSeries();
  await expect(map).toHaveAttribute('data-map-indicator', density.code);
  await expect(map).toHaveAttribute('data-map-mode', 'extruded');
  await expect(map).toHaveAttribute('data-map-height-indicator', density.code);
  await expect(map).toHaveAttribute('data-map-period', '2010');
  expect(seriesRequests).toBe(1);
});

test('keeps the view flat until a separate height series recovers', async ({ page }) => {
  let recover = false;
  let heightRequests = 0;
  await page.route('**/api/v1/indicators', (route) => route.fulfill({ json: [density, newIndicator] }));
  await page.route('**/api/v1/map/choropleth/series?*', (route) => {
    const code = new URL(route.request().url()).searchParams.get('indicator');
    if (code !== newIndicator.code) return route.fulfill({ json: series(density) });
    heightRequests++;
    if (heightRequests === 1) return route.fulfill({ status: 503 });
    if (!recover) return route.fulfill({ status: 404 });
    return route.fulfill({ json: series(newIndicator) });
  });

  await page.goto('/atlas?heightIndicator=water_access&period=2010&geo=26030', {
    waitUntil: 'domcontentloaded',
  });
  const map = page.locator('[data-map-mode]');
  await expect(map).toHaveAttribute('data-map-indicator', density.code);
  await expect(map).toHaveAttribute('data-map-mode', 'flat');
  await expect(map).not.toHaveAttribute('data-map-height-indicator', /.+/);

  const retry = page.getByRole('button', { name: 'Retry', exact: true });
  await expect(retry).toBeVisible({ timeout: 12_000 });
  expect(heightRequests).toBe(2);
  recover = true;
  await retry.click();
  await expect(map).toHaveAttribute('data-map-mode', 'extruded');
  await expect(map).toHaveAttribute('data-map-height-indicator', newIndicator.code);
  await expect(map).toHaveAttribute('data-map-period', '2010');
  await expect(page).toHaveURL(/geo=26030/);
  expect(heightRequests).toBe(3);
});
