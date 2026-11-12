import { test, expect } from '@playwright/test';

test('atlas page loads shell', async ({ page }) => {
  await page.goto('/atlas?indicator=population_density&period=2020');
  await expect(page.getByRole('heading', { name: 'Atlas' })).toBeVisible();
});
