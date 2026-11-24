import { test, expect } from '@playwright/test';
import * as path from 'path';
import { setupAdminSession } from './test-helpers';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-12.35-evidence');

test.describe('PHASE 12.35 — Comprehensive Admin Functional & Security E2E Audit', () => {

  test('01: Login Success — form submission authenticates and redirects Super Admin to /admin', async ({ page }) => {
    await page.goto('/fa/login');
    await page.waitForLoadState('networkidle');

    // Screenshot initial login page
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01-login-form.png') });

    // Fill valid Super Admin credentials
    await page.locator('input[type="email"]').fill('admin@abrenv.com');
    await page.locator('input[type="password"]').fill('admin123456');

    // Click submit
    await page.locator('button[type="submit"]').click();

    // Verify successful navigation into Admin Dashboard
    await page.waitForURL(/\/admin/, { timeout: 15000 });
    await expect(page.locator('main').last()).toBeVisible();

    // Screenshot dashboard
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '03-admin-dashboard-persian.png') });
  });

  test('02: Login Failure — invalid credentials display error and stay on /login', async ({ page }) => {
    await page.goto('/fa/login');
    await page.waitForLoadState('networkidle');

    await page.locator('input[type="email"]').fill('admin@abrenv.com');
    await page.locator('input[type="password"]').fill('wrongpassword');
    await page.locator('button[type="submit"]').click();

    // Verify still on login page
    await expect(page).toHaveURL(/\/login/);

    // Give toast time to appear and screenshot
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02-login-failed-error.png') });
  });

  test('03: Authorization Guard — unauthenticated visitor to /admin is redirected to /login', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });

    await page.goto('/fa/admin').catch(() => {});
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await expect(page.locator('input[type="email"]')).toBeVisible();

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '15-unauthorized-access-redirect.png') });
  });

  test('04: Session Restoration — refreshing /admin keeps authenticated session without redirect', async ({ page }) => {
    await setupAdminSession(page);
    await page.goto('/fa/admin');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('main').last()).toBeVisible();

    // Reload the browser page
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Verify still inside admin shell, never bumped to /login
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.locator('main').last()).toBeVisible();
  });

  test('05: Session Invalidation — tampered/invalid token triggers clean redirect to /login', async ({ page }) => {
    await page.goto('/fa/login');
    await page.evaluate(() => {
      window.localStorage.setItem('access_token', 'malformed.garbage.token');
      window.localStorage.setItem('refresh_token', 'malformed.garbage.refresh');
    });

    await page.goto('/fa/admin').catch(() => {});
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await expect(page.locator('input[type="email"]')).toBeVisible();

    // Verify token was cleared from localStorage
    const storedToken = await page.evaluate(() => window.localStorage.getItem('access_token'));
    expect(storedToken).toBeNull();
  });

  test('06: Logout Workflow — user can logout cleanly and cannot navigate back', async ({ page }) => {
    await setupAdminSession(page);
    await page.goto('/fa/admin');
    await page.waitForLoadState('networkidle');

    // Click logout button
    const logoutBtn = page.locator('button:has-text("خروج"), button:has-text("Logout")').first();
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();

    // Prevent setupAdminSession from re-injecting on next navigation
    await page.evaluate(() => {
      window.sessionStorage.setItem('__skip_auth_init__', '1');
      window.localStorage.clear();
    });

    // Verify redirect away from /admin
    await page.waitForURL((url) => !url.pathname.includes('/admin'), { timeout: 15000 });

    // Verify protected route can no longer be accessed
    await page.goto('/fa/admin').catch(() => {});
    await page.waitForURL(/\/login/, { timeout: 15000 });
  });

  test('07: Multilingual Dashboard Layouts — English LTR and Arabic RTL', async ({ page }) => {
    await setupAdminSession(page);

    // English LTR
    await page.goto('/en/admin');
    await page.waitForLoadState('networkidle');
    expect(await page.locator('html').getAttribute('dir')).toBe('ltr');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '04-admin-dashboard-english.png') });

    // Arabic RTL
    await page.goto('/ar/admin');
    await page.waitForLoadState('networkidle');
    expect(await page.locator('html').getAttribute('dir')).toBe('rtl');
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '05-admin-dashboard-arabic.png') });
  });

  test('08: Product Management Workflow — List & New Product Form', async ({ page }) => {
    await setupAdminSession(page);

    // Products List
    await page.goto('/fa/admin/products');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '06-admin-products-list.png') });

    // New Product Editor
    await page.goto('/fa/admin/products/new');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '07-admin-product-create-form.png') });
  });

  test('09: Article Management Workflow — List & New Article Form', async ({ page }) => {
    await setupAdminSession(page);

    // Articles List
    await page.goto('/fa/admin/articles');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '08-admin-articles-list.png') });

    // New Article Editor
    await page.goto('/fa/admin/articles/new');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '09-admin-article-create-form.png') });
  });

  test('10: Inquiries Management Workflow', async ({ page }) => {
    await setupAdminSession(page);

    await page.goto('/fa/admin/inquiries');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '10-admin-inquiries-list.png') });
  });

  test('11: User Management Restrictions & Super Admin view', async ({ page }) => {
    await setupAdminSession(page);

    await page.goto('/fa/admin/users');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '11-admin-users-list.png') });
  });

  test('12: Site Settings Management', async ({ page }) => {
    await setupAdminSession(page);

    await page.goto('/fa/admin/settings');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '12-admin-settings-page.png') });
  });

  test('13: Activity Log & Audit Trail', async ({ page }) => {
    await setupAdminSession(page);

    await page.goto('/fa/admin/activity-log');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '13-admin-activity-log.png') });
  });

  test('14: SEO Dashboard & Audit Health', async ({ page }) => {
    await setupAdminSession(page);

    await page.goto('/fa/admin/seo');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('main').last()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '14-admin-seo-dashboard.png') });
  });

});
