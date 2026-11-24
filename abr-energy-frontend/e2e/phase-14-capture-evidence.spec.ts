import { test, expect, Page } from '@playwright/test';
import * as path from 'path';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-14/evidence');
const AFTER_DIR = path.resolve(__dirname, '../../docs/reports/phase-14/after');

async function loginAsAdmin(page: Page) {
  await page.goto('/fa/login');
  await page.waitForLoadState('networkidle');
  await page.locator('input[type="email"]').fill('admin@abrenv.com');
  await page.locator('input[type="password"]').fill('admin123456');
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin/, { timeout: 15000 });
  await page.waitForTimeout(1000);
}

test.describe('Phase 14 Visual Evidence Capture', () => {
  test.use({ baseURL: 'http://localhost:3000', viewport: { width: 1440, height: 950 } });

  test('Capture Admin Appliances Catalog', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/fa/admin/appliances');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'admin-appliances-catalog.png'), fullPage: true });
    await page.screenshot({ path: path.join(AFTER_DIR, 'admin-appliances-catalog.png'), fullPage: true });
  });

  test('Capture Admin Appliance Modal and Variants', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/fa/admin/appliances');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // Open add appliance modal
    const createBtn = page.getByRole('button', { name: /افزودن مصرف‌کننده جدید/ });
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'admin-appliance-dialog.png') });
      await page.screenshot({ path: path.join(AFTER_DIR, 'admin-appliance-dialog.png') });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }

    // Open variants modal on the first appliance
    const variantBtn = page.getByRole('button', { name: /گونه‌ها/ }).first();
    if (await variantBtn.isVisible()) {
      await variantBtn.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'admin-appliance-variants-dialog.png') });
      await page.screenshot({ path: path.join(AFTER_DIR, 'admin-appliance-variants-dialog.png') });
    }
  });

  test('Capture Admin Zones - Cities List', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/fa/admin/zones');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'admin-zones-cities.png'), fullPage: true });
    await page.screenshot({ path: path.join(AFTER_DIR, 'admin-zones-cities.png'), fullPage: true });
  });

  test('Capture Admin Zones - Solar Zones Config Tab', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/fa/admin/zones');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    const zonesTabBtn = page.getByRole('button', { name: /زون‌های تابش خورشیدی/ });
    if (await zonesTabBtn.isVisible()) {
      await zonesTabBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'admin-zones-config.png'), fullPage: true });
      await page.screenshot({ path: path.join(AFTER_DIR, 'admin-zones-config.png'), fullPage: true });
    }
  });

  test('Capture Admin Zones - Excel Import Tool Tab', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/fa/admin/zones');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    const importTabBtn = page.getByRole('button', { name: /همگام‌سازی و ایمپورت اکسل/ });
    if (await importTabBtn.isVisible()) {
      await importTabBtn.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'admin-zones-import-tool.png'), fullPage: true });
      await page.screenshot({ path: path.join(AFTER_DIR, 'admin-zones-import-tool.png'), fullPage: true });
    }
  });

  test('Capture Public Solar Calculator with City and PSH Selection', async ({ page }) => {
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'public-calculator-phase14.png'), fullPage: true });
    await page.screenshot({ path: path.join(AFTER_DIR, 'public-calculator-phase14.png'), fullPage: true });
  });
});
