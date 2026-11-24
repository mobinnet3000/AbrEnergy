import { test, expect, type Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { getLiveTokens } from './auth-token';

const AFTER_ROOT = path.resolve(__dirname, '../../docs/reports/phase-12.41/after');

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

async function injectSession(page: Page, email = 'admin@abrenv.com') {
  const { access, refresh } = getLiveTokens(email);
  await page.route('http://localhost:8000/api/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': 'http://localhost:3005',
          'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'access-control-allow-headers': 'authorization,content-type,accept-language',
          'access-control-allow-credentials': 'true',
        },
      });
      return;
    }
    const response = await route.fetch();
    const headers = { ...response.headers() };
    headers['access-control-allow-origin'] = 'http://localhost:3005';
    headers['access-control-allow-credentials'] = 'true';
    await route.fulfill({ response, headers });
  });
  await page.addInitScript(
    ({ accessToken, refreshToken }) => {
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
    },
    { accessToken: access, refreshToken: refresh },
  );
}

async function assertCleanPage(page: Page, expectRtl: boolean) {
  const dir = await page.locator('html').getAttribute('dir');
  expect(dir).toBe(expectRtl ? 'rtl' : 'ltr');

  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth + 1;
  });
  expect(overflow, 'Page should not have horizontal overflow').toBe(false);

  const rawKeys = await page.evaluate(() => {
    const text = document.body.innerText || '';
    const matches = text.match(/\b(?:admin|dashboard|common)\.[a-z0-9_]+\b/g);
    return matches ? Array.from(new Set(matches)) : [];
  });
  expect(rawKeys, `No raw translation keys expected, found: ${rawKeys.join(', ')}`).toEqual([]);
}

test.use({ baseURL: 'http://localhost:3005' });

test.describe('Phase 12.41 — Enterprise Dashboard Visual QA', () => {
  test.beforeEach(async ({ page }) => {
    await injectSession(page);
  });

  const adminRoutes = [
    { slug: 'dashboard', path: '/admin' },
    { slug: 'products', path: '/admin/products' },
    { slug: 'categories', path: '/admin/products/categories' },
    { slug: 'services', path: '/admin/services' },
    { slug: 'projects', path: '/admin/projects' },
    { slug: 'articles', path: '/admin/articles' },
    { slug: 'homepage', path: '/admin/content/homepage' },
    { slug: 'media', path: '/admin/media' },
    { slug: 'users', path: '/admin/users' },
    { slug: 'settings', path: '/admin/settings' },
  ];

  test('Admin Desktop (1440px) — Persian RTL + Recharts verification', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const outDir = path.join(AFTER_ROOT, 'admin', 'desktop');
    ensureDir(outDir);

    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    for (const r of adminRoutes) {
      await page.goto(`/fa${r.path}`);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('main').last()).toBeVisible();
      await assertCleanPage(page, true);

      if (r.slug === 'dashboard') {
        // Verify Recharts SVG charts actually rendered
        const chartCount = await page.locator('.recharts-surface').count();
        expect(chartCount).toBeGreaterThan(0);
      }

      await page.screenshot({
        path: path.join(outDir, `fa-${r.slug}.png`),
        fullPage: r.slug === 'dashboard',
      });
    }

    // Also capture English LTR admin dashboard
    await page.goto('/en/admin');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, false);
    await page.screenshot({ path: path.join(outDir, 'en-dashboard.png'), fullPage: true });

    expect(errors).toEqual([]);
  });

  test('Admin Tablet (768px) & Mobile (390px) — Responsive & Drawer QA', async ({ page }) => {
    const tabletDir = path.join(AFTER_ROOT, 'admin', 'tablet');
    const mobileDir = path.join(AFTER_ROOT, 'admin', 'mobile');
    ensureDir(tabletDir);
    ensureDir(mobileDir);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/fa/admin');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(tabletDir, 'fa-dashboard.png'), fullPage: false });

    await page.goto('/fa/admin/products');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(tabletDir, 'fa-products.png'), fullPage: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa/admin');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(mobileDir, 'fa-dashboard.png'), fullPage: false });

    // Verify mobile drawer opens cleanly
    const menuBtn = page.getByRole('button', { name: /باز کردن منو|open/i }).first();
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(mobileDir, 'fa-drawer-open.png'), fullPage: false });
      const closeBtn = page.getByRole('button', { name: /بستن منو|close/i }).first();
      if (await closeBtn.isVisible()) await closeBtn.click();
    }

    await page.goto('/fa/admin/products');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(mobileDir, 'fa-products.png'), fullPage: false });
  });

  test('Customer Dashboard Desktop (1440px), Tablet (768px), Mobile (390px)', async ({ page }) => {
    const desktopDir = path.join(AFTER_ROOT, 'customer', 'desktop');
    const tabletDir = path.join(AFTER_ROOT, 'customer', 'tablet');
    const mobileDir = path.join(AFTER_ROOT, 'customer', 'mobile');
    ensureDir(desktopDir);
    ensureDir(tabletDir);
    ensureDir(mobileDir);

    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    const customerRoutes = [
      { slug: 'overview', path: '/dashboard' },
      { slug: 'calculations', path: '/dashboard/calculations' },
      { slug: 'profile', path: '/dashboard/profile' },
      { slug: 'notifications', path: '/dashboard/notifications' },
    ];

    await page.setViewportSize({ width: 1440, height: 900 });
    for (const r of customerRoutes) {
      await page.goto(`/fa${r.path}`);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('main').last()).toBeVisible();
      await assertCleanPage(page, true);
      await page.screenshot({
        path: path.join(desktopDir, `fa-${r.slug}.png`),
        fullPage: r.slug === 'overview',
      });
    }

    await page.goto('/en/dashboard');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, false);
    await page.screenshot({ path: path.join(desktopDir, 'en-overview.png'), fullPage: true });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/fa/dashboard');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(tabletDir, 'fa-overview.png'), fullPage: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa/dashboard');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(mobileDir, 'fa-overview.png'), fullPage: false });

    await page.goto('/fa/dashboard/calculations');
    await page.waitForLoadState('networkidle');
    await assertCleanPage(page, true);
    await page.screenshot({ path: path.join(mobileDir, 'fa-calculations.png'), fullPage: false });

    expect(errors).toEqual([]);
  });
});
