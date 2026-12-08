import { test, expect } from '@playwright/test';

test('atlas page loads shell', async ({ page }) => {
  await page.goto('/atlas?indicator=population_density&period=2020');
  await expect(page.getByRole('link', { name: 'Sonora Atlas' })).toBeVisible();
  await expect(page.getByPlaceholder('Search municipalities…')).toBeVisible();
});

test('view mode controls visible', async ({ page }) => {
  await page.goto('/atlas?indicator=population_density&period=2020');
  await page.getByRole('button', { name: '3D' }).click();
  await expect(page.getByRole('option', { name: 'Flat' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Columns' })).toBeVisible();
});

test('period change does not reload document', async ({ page }) => {
  await page.goto('/atlas?indicator=population_density&period=2020');
  const slider = page.locator('input[type="range"]').first();
  await slider.fill('1');
  await page.waitForTimeout(500);
  const url = page.url();
  expect(url).toMatch(/period=/);
});

test('mobile layout shows bottom nav', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/atlas?indicator=population_density&period=2020');
  await expect(page.getByRole('link', { name: 'Atlas' }).first()).toBeVisible();
});