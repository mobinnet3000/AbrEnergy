import { test, expect } from '@playwright/test';

test.describe('Real Browser Smoke Test', () => {
  test('loads public homepage and verifies title and content', async ({ page }) => {
    await page.goto('/fa');
    await expect(page).toHaveTitle(/ابر انرژی/);
    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();
  });
});
