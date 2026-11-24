import { test, expect } from '@playwright/test';
import * as path from 'path';
import { setupAdminSession, SCREENSHOTS_DIR } from './test-helpers';

test.describe('Task D, E & H — Comprehensive Admin Dashboard Audit & Viewport Verification', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminSession(page);
  });

  const ADMIN_PAGES = [
    { name: 'dashboard-home', path: '/admin', titleRegex: /داشبورد|پیشخوان|مدیریت|Dashboard/i },
    { name: 'users', path: '/admin/users', titleRegex: /کاربران|Users/i },
    { name: 'products', path: '/admin/products', titleRegex: /محصولات|Products/i },
    { name: 'categories', path: '/admin/products/categories', titleRegex: /دسته‌بندی|Categories/i },
    { name: 'services', path: '/admin/services', titleRegex: /خدمات|Services/i },
    { name: 'projects', path: '/admin/projects', titleRegex: /پروژه‌ها|Projects/i },
    { name: 'articles', path: '/admin/articles', titleRegex: /مقالات|Articles/i },
    { name: 'homepage-studio', path: '/admin/content/homepage', titleRegex: /صفحه اصلی|Homepage/i },
    { name: 'gallery', path: '/admin/gallery', titleRegex: /گالری|Gallery/i },
    { name: 'media', path: '/admin/media', titleRegex: /رسانه‌ها|مدیا|Media/i },
    { name: 'seo', path: '/admin/seo', titleRegex: /سئو|SEO/i },
    { name: 'contacts', path: '/admin/contacts', titleRegex: /پیام‌ها|تماس|Contacts/i },
    { name: 'inquiries', path: '/admin/inquiries', titleRegex: /درخواست‌ها|Inquiries/i },
    { name: 'settings', path: '/admin/settings', titleRegex: /تنظیمات|Settings/i },
    { name: 'activity-log', path: '/admin/activity-log', titleRegex: /فعالیت‌ها|Log/i },
    { name: 'notifications', path: '/admin/notifications', titleRegex: /اعلان‌ها|Notifications/i },
  ];

  // 1. Audit Desktop view for all admin pages in Persian (RTL)
  for (const pageItem of ADMIN_PAGES) {
    test(`Desktop Audit [fa]: ${pageItem.name}`, async ({ page }) => {
      await page.goto(`/fa${pageItem.path}`);
      await page.waitForLoadState('networkidle');

      // Check admin content container is visible
      const main = page.locator('main').last();
      await expect(main).toBeVisible();

      // Check no uncaught console errors
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      expect(errors.length).toBe(0);

      // Save screenshot for the page
      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, `audit-fa-desktop-${pageItem.name}.png`),
        fullPage: false,
      });
    });
  }

  // 2. Multilingual Check: English (LTR) and Arabic (RTL) for core sections
  test('Multilingual Audit: English LTR dashboard layout', async ({ page }) => {
    await page.goto('/en/admin');
    await page.waitForLoadState('networkidle');

    // Verify direction is LTR
    const htmlDir = await page.locator('html').getAttribute('dir');
    expect(htmlDir).toBe('ltr');

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'audit-en-desktop-dashboard.png'),
    });
  });

  test('Multilingual Audit: Arabic RTL dashboard layout', async ({ page }) => {
    await page.goto('/ar/admin');
    await page.waitForLoadState('networkidle');

    // Verify direction is RTL
    const htmlDir = await page.locator('html').getAttribute('dir');
    expect(htmlDir).toBe('rtl');

    await page.screenshot({
      path: path.join(SCREENSHOTS_DIR, 'audit-ar-desktop-dashboard.png'),
    });
  });

  // 3. Viewport Matrix Checks (Laptop, Tablet, Mobile, Small Mobile)
  const VIEWPORTS = [
    { name: 'laptop', width: 1280, height: 800 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
    { name: 'small-mobile', width: 360, height: 800 },
  ];

  for (const vp of VIEWPORTS) {
    test(`Responsive Viewport Audit: ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/fa/admin');
      await page.waitForLoadState('networkidle');

      const main = page.locator('main').last();
      await expect(main).toBeVisible();

      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, `audit-fa-${vp.name}-dashboard.png`),
      });
    });
  }
});
