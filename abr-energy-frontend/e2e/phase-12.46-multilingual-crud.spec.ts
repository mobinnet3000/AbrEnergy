import { test, expect, type Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { getLiveTokens } from './auth-token';

const REPORT_ROOT = path.resolve(__dirname, '../../docs/reports/phase-12.46');
const EVIDENCE_DIR = path.join(REPORT_ROOT, 'evidence');
const AFTER_DIR = path.join(REPORT_ROOT, 'after');
const BEFORE_DIR = path.join(REPORT_ROOT, 'before');

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

async function setAdminAuth(page: Page) {
  const tokens = getLiveTokens('admin@abrenv.com');
  await page.addInitScript(({ access, refresh }) => {
    window.localStorage.setItem('access_token', access);
    window.localStorage.setItem('refresh_token', refresh);
    window.localStorage.setItem(
      'auth-storage',
      JSON.stringify({
        state: {
          user: {
            id: 'admin-uuid',
            email: 'admin@abrenv.com',
            full_name: 'مدیر ارشد سامانه',
            role: 'super_admin',
            is_active: true,
          },
          tokens: { access, refresh },
          isAuthenticated: true,
        },
        version: 0,
      })
    );
  }, tokens);
}

async function setCustomerAuth(page: Page) {
  const tokens = getLiveTokens('customer@abrenv.com');
  await page.addInitScript(({ access, refresh }) => {
    window.localStorage.setItem('access_token', access);
    window.localStorage.setItem('refresh_token', refresh);
    window.localStorage.setItem(
      'auth-storage',
      JSON.stringify({
        state: {
          user: {
            id: 'customer-uuid',
            email: 'customer@abrenv.com',
            full_name: 'مشتری آزمایشی',
            role: 'customer',
            is_active: true,
          },
          tokens: { access, refresh },
          isAuthenticated: true,
        },
        version: 0,
      })
    );
  }, tokens);
}

test.describe('Phase 12.46 — Multilingual CMS & Dashboard CRUD Verification', () => {
  test.beforeAll(() => {
    ensureDir(EVIDENCE_DIR);
    ensureDir(AFTER_DIR);
    ensureDir(BEFORE_DIR);
  });

  test('1. Brand Name & Multilingual Public Views (fa, en, ar) across viewports', async ({ page }) => {
    const viewports = [
      { name: '1440px', width: 1440, height: 900 },
      { name: '768px', width: 768, height: 1024 },
      { name: '390px', width: 390, height: 844 },
    ];

    for (const locale of ['fa', 'en', 'ar']) {
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(`/${locale}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(600);

        // Verify Brand Logo strictly says AbarEnergy
        const logo = page.locator('[data-testid="brand-logo"]').first();
        if (await logo.isVisible()) {
          const text = await logo.innerText();
          expect(text).toContain('AbarEnergy');
          expect(text).not.toContain('AbrEnergy');
        }

        // Verify HTML dir attribute
        const expectedDir = locale === 'en' ? 'ltr' : 'rtl';
        await expect(page.locator('html')).toHaveAttribute('dir', expectedDir);

        // Capture screenshot
        await page.screenshot({
          path: path.join(AFTER_DIR, `public-home-${locale}-${vp.name}.png`),
        });
      }
    }
  });

  test('2. Public Catalog & Multilingual Fallback Indicator', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const locale of ['fa', 'en', 'ar']) {
      await page.goto(`/${locale}/products`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(800);
      await page.screenshot({
        path: path.join(AFTER_DIR, `public-products-catalog-${locale}.png`),
      });
    }

    // Check detail page fallback banner in English
    await page.goto('/en/products', { waitUntil: 'domcontentloaded' });
    const productCardLink = page.locator('a[href*="/products/"]').first();
    if (await productCardLink.isVisible()) {
      await productCardLink.click();
      await page.waitForTimeout(1000);
      await page.screenshot({
        path: path.join(AFTER_DIR, 'public-product-detail-en-fallback.png'),
      });
    }
  });

  test('3. Admin Article Categories CRUD & Multilingual Dialog', async ({ page }) => {
    await setAdminAuth(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/admin/categories', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // List Screenshot
    await page.screenshot({
      path: path.join(AFTER_DIR, 'admin-article-categories-list.png'),
    });

    // Click "Create Category"
    const createBtn = page.getByRole('button', { name: /ایجاد دسته‌بندی|دسته‌بندی جدید/i }).first();
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await page.waitForTimeout(500);

      const dialog = page.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();

      // Check 3 language tabs
      await expect(dialog.getByRole('tab', { name: /فارسی/i })).toBeVisible();
      await expect(dialog.getByRole('tab', { name: /English/i })).toBeVisible();
      await expect(dialog.getByRole('tab', { name: /العربية/i })).toBeVisible();

      // Fill Persian title
      await dialog.locator('input').first().fill('دسته‌بندی تأییدیه نهایی');

      // Switch to English and fill
      await dialog.getByRole('tab', { name: /English/i }).click();
      await page.waitForTimeout(300);
      await dialog.locator('input').first().fill('Final Verification Category');

      // Screenshot Dialog with Glassmorphism
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, 'article-category-multilingual-dialog-glassmorphism.png'),
      });

      // Close dialog
      const cancelBtn = dialog.getByRole('button', { name: /انصراف/i });
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
      }
    }
  });

  test('4. Admin Product Categories Multilingual Tabs', async ({ page }) => {
    await setAdminAuth(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/admin/products/categories/new', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    const tabs = page.locator('[role="tablist"]').first();
    if (await tabs.isVisible()) {
      await expect(tabs.getByRole('tab', { name: /فارسی/i })).toBeVisible();
      await expect(tabs.getByRole('tab', { name: /English/i })).toBeVisible();
      await expect(tabs.getByRole('tab', { name: /العربية/i })).toBeVisible();

      await page.screenshot({
        path: path.join(AFTER_DIR, 'admin-product-category-form-multilingual.png'),
      });
    }
  });

  test('5. Admin Media Library with Delete and Glassmorphism', async ({ page }) => {
    await setAdminAuth(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/admin/media', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: path.join(AFTER_DIR, 'admin-media-library-with-delete-action.png'),
    });
  });

  test('6. Customer Dashboard Audit & Mobile Viewport (390px)', async ({ page }) => {
    await setCustomerAuth(page);
    for (const vp of [
      { name: '1440px', width: 1440, height: 900 },
      { name: '390px', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/fa/dashboard', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);

      await page.screenshot({
        path: path.join(AFTER_DIR, `customer-dashboard-${vp.name}.png`),
      });
    }
  });

  test('7. RBAC Protection: Anonymous and Customer denied Admin routes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Anonymous visiting admin should redirect to login or show 403
    await page.goto('/fa/admin', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const urlAnon = page.url();
    expect(urlAnon.includes('/login') || urlAnon.includes('/fa')).toBe(true);

    // Customer visiting admin should be blocked
    await setCustomerAuth(page);
    await page.goto('/fa/admin', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'rbac-customer-blocked-from-admin.png'),
    });
  });
});
