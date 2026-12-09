import fs from 'fs';
import path from 'path';
import { test, expect, Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-22.1/evidence');

async function assertNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `Horizontal overflow: ${scrollWidth} > ${innerWidth}`).toBeLessThanOrEqual(innerWidth + 1);
}

async function selectFirstCityIfPresent(page: Page) {
  const provTrigger = page.getByRole('combobox', { name: /استان|province|المحافظة/i });
  if (await provTrigger.isVisible()) {
    await provTrigger.click();
    const firstProv = page.getByRole('option').nth(1);
    await expect(firstProv).toBeVisible({ timeout: 5000 });
    await firstProv.click();
    const cityTrigger = page.getByRole('combobox', { name: /شهر|city|المدينة/i });
    await expect(cityTrigger).toBeEnabled({ timeout: 5000 });
    await cityTrigger.click();
    const firstCity = page.getByRole('option').nth(1);
    await expect(firstCity).toBeVisible({ timeout: 5000 });
    await firstCity.click();
  }
}

test.describe('Phase 22.1 — Advanced Isometric Visualization & Edit-State Restoration E2E', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('01: Isometric views, mobile layout, and FA/EN/AR localization', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });

    await expect(page.getByTestId('isometric-view-switcher')).toBeVisible();
    await expect(page.locator('[data-appliance-icon="tv"]').first()).toBeVisible();
    await expect(page.locator('[data-appliance-icon="refrigerator"]').first()).toBeVisible();

    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01-fa-form-with-appliances.png'), fullPage: true });

    // Overview schematic screenshot
    const schematicCard = page.locator('[data-view-mode]').first();
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '02-fa-isometric-overview.png') });

    // Switch to Rooftop detail view
    await page.getByTestId('view-btn-rooftop').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'rooftop');
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '03-fa-isometric-rooftop-detail.png') });

    // Switch to Interior detail view
    await page.getByTestId('view-btn-interior').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'interior');
    await schematicCard.screenshot({ path: path.join(EVIDENCE_DIR, '04-fa-isometric-interior-detail.png') });

    // Switch back to overview
    await page.getByTestId('view-btn-overview').click();
    await expect(schematicCard).toHaveAttribute('data-view-mode', 'overview');

    // Mobile 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '05-fa-mobile-isometric.png'), fullPage: false });

    // English LTR
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/calculator', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('isometric-view-switcher')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '08-en-calculator-isometric.png'), fullPage: false });

    // Arabic RTL
    await page.goto('/ar/calculator', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('isometric-view-switcher')).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '09-ar-calculator-isometric.png'), fullPage: false });
  });

  test('02: Create calculation, open results, click Edit, verify restored TV & Fridge, update qty, recalculate', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });
    await selectFirstCityIfPresent(page);

    const calcPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: /محاسبه/ }).click();
    await calcPromise;

    await page.waitForURL(/\/fa\/calculator\/results\/.+/, { timeout: 15000 });
    const firstResultsUrl = page.url();

    // Click Edit ("ویرایش اطلاعات")
    const editBtn = page.getByRole('button', { name: /ویرایش اطلاعات/i }).first();
    await expect(editBtn).toBeVisible({ timeout: 10000 });
    await editBtn.click();

    await page.waitForURL(/\/fa\/calculator\?edit=.+/, { timeout: 15000 });

    // Wait for TV and Fridge to be restored with their real representations (not generic)
    await expect(page.getByTestId('isometric-view-switcher')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-appliance-icon="tv"]').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-appliance-icon="refrigerator"]').first()).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '06-fa-edit-restored.png'), fullPage: false });

    // Increment quantity of the first item (or TV) and verify schematic updates
    const incBtn = page.getByRole('button', { name: /افزایش تعداد/i }).first();
    await expect(incBtn).toBeVisible();
    await incBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '07-fa-edit-qty-updated.png'), fullPage: false });

    // Recalculate and verify a new history ID is created
    const recalcPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: /محاسبه/ }).click();
    await recalcPromise;

    await page.waitForURL(/\/fa\/calculator\/results\/.+/, { timeout: 15000 });
    expect(page.url()).not.toBe(firstResultsUrl);
  });
});
