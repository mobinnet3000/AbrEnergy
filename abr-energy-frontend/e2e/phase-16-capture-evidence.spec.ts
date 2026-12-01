import { test, expect } from '@playwright/test';
import * as path from 'path';
import { getLiveTokens } from './auth-token';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-16/evidence');
const BEFORE_DIR = path.resolve(__dirname, '../../docs/reports/phase-16/before');
const AFTER_DIR = path.resolve(__dirname, '../../docs/reports/phase-16/after');

test.describe('Phase 16 — Solar Sizing & Intelligent Recommendations E2E Visual Verification', () => {
  test.describe.configure({ mode: 'serial' });

  test('Desktop (1440px): Calculator Before & After Calculation, Scenarios, and Recommendations', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // 1. Initial State before calculation
    await page.screenshot({
      path: path.join(BEFORE_DIR, '01-desktop-calculator-before.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '01-desktop-calculator-before.png'),
      fullPage: true,
    });

    // Verify Scenario bar and Panel dropdown are visible
    await expect(page.getByText('مقایسه سریع سناریوهای مصرفی ساختمان')).toBeVisible();
    await expect(page.getByText('پنل خورشیدی پیشنهادی / مرجع محاسبات')).toBeVisible();

    // Check no horizontal overflow on Desktop before calculation
    const desktopOverflowBefore = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(desktopOverflowBefore).toBe(false);

    // 2. Perform Calculation & verify server response
    const calcResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST'
    );
    const calcButton = page.getByRole('button', { name: /^محاسبه$/ });
    await calcButton.click();
    const calcRes = await calcResponsePromise;
    expect(calcRes.status()).toBe(200);
    const calcJson = await calcRes.json();
    expect(Number(calcJson.solar.panel_rated_power_w)).toBe(620);
    expect(calcJson.solar.panel_count).toBeGreaterThan(0);
    expect(Number(calcJson.solar.actual_array_capacity_w)).toBe(
      calcJson.solar.panel_count * 620
    );
    await page.waitForTimeout(1000);

    // Verify 10-point conclusion section is rendered
    await expect(page.getByText('خلاصه ۱۰ گانه نتایج و مشخصات فنی سیستم')).toBeVisible();
    await expect(page.getByText(/تعداد پنل پیشنهادی:/)).toBeVisible();
    await expect(page.getByText(/ظرفیت واقعی آرایه پنل:/)).toBeVisible();

    // Check no horizontal overflow on Desktop after calculation
    const desktopOverflowAfter = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(desktopOverflowAfter).toBe(false);

    // Capture After Calculation State
    await page.screenshot({
      path: path.join(AFTER_DIR, '02-desktop-calculator-after.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '02-desktop-calculator-after.png'),
      fullPage: true,
    });

    // 3. Test Scenarios & verify consumer load updates
    // Scenario: No fridge
    const noFridgeBtn = page.getByRole('button', { name: /بدون یخچال/ });
    const noFridgeCalcPromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST'
    );
    await noFridgeBtn.click();
    const noFridgeJson = await (await noFridgeCalcPromise).json();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(AFTER_DIR, '03-desktop-scenario-no-fridge.png'),
      fullPage: true,
    });

    // Scenario: With AC
    const withAcBtn = page.getByRole('button', { name: /با کولر گازی/ });
    const withAcCalcPromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST'
    );
    await withAcBtn.click();
    const withAcJson = await (await withAcCalcPromise).json();
    expect(Number(withAcJson.energy.total_energy_wh)).toBeGreaterThan(
      Number(noFridgeJson.energy.total_energy_wh)
    );
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(AFTER_DIR, '04-desktop-scenario-with-ac.png'),
      fullPage: true,
    });

    // Scenario: High lighting
    const highLightingBtn = page.getByRole('button', { name: /با روشنایی بیشتر/ });
    await highLightingBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(AFTER_DIR, '05-desktop-scenario-high-lighting.png'),
      fullPage: true,
    });

    // 4. Panel Selection & Default Panel Behavior
    const panelTrigger = page.locator('button[role="combobox"]').filter({ hasText: /620|پیش‌فرض/ }).first();
    await panelTrigger.click();
    const option550 = page.getByRole('option', { name: /550/ }).first();
    const panelSwitchCalcPromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST'
    );
    await option550.click();
    const panelSwitchJson = await (await panelSwitchCalcPromise).json();
    expect(Number(panelSwitchJson.solar.panel_rated_power_w)).toBe(550);
    expect(Number(panelSwitchJson.solar.actual_array_capacity_w)).toBe(
      panelSwitchJson.solar.panel_count * 550
    );

    // 5. PDF Generation includes selected panel info
    const pdfResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/pdf/') && res.request().method() === 'POST'
    );
    const pdfBtn = page.getByRole('button', { name: /دریافت گزارش|PDF/ }).first();
    await pdfBtn.click();
    const pdfRes = await pdfResponsePromise;
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
    const pdfBody = await pdfRes.body();
    expect(pdfBody.subarray(0, 4).toString('ascii')).toBe('%PDF');
  });

  test('Tablet (768px): Calculator Responsive Layout Verification', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Before
    await page.screenshot({
      path: path.join(BEFORE_DIR, '06-tablet-calculator-before.png'),
      fullPage: true,
    });

    // Calculate
    const calcButton = page.getByRole('button', { name: /^محاسبه$/ });
    await calcButton.click();
    await page.waitForTimeout(1500);

    // After
    await page.screenshot({
      path: path.join(AFTER_DIR, '07-tablet-calculator-after.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '07-tablet-calculator-after.png'),
      fullPage: true,
    });
  });

  test('Mobile (390px): Mobile Viewport & Touch Ergonomics Verification', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fa/calculator');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Before
    await page.screenshot({
      path: path.join(BEFORE_DIR, '08-mobile-calculator-before.png'),
      fullPage: true,
    });

    // Calculate
    const calcButton = page.getByRole('button', { name: /^محاسبه$/ });
    await calcButton.click();
    await page.waitForTimeout(1500);

    // After
    await page.screenshot({
      path: path.join(AFTER_DIR, '09-mobile-calculator-after.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '09-mobile-calculator-after.png'),
      fullPage: true,
    });

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);
  });

  test('Admin Authorization Enforcement (/admin/panels & API)', async ({ page, request }) => {
    // 1. Unauthenticated API call to admin panels must be denied (401)
    const apiRes = await request.get('http://127.0.0.1:8000/api/v1/calculator/admin/panels/');
    expect([401, 403]).toContain(apiRes.status());

    // 2. Unauthenticated browser visit to /fa/admin/panels must redirect to login or deny access
    await page.goto('/fa/admin/panels');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    expect(page.url()).toContain('/login');
  });

  test('Admin Panels Dashboard (/admin/panels): Desktop & Mobile CRUD Verification', async ({ page }) => {
    // Inject auth token
    const tokens = getLiveTokens();
    await page.addInitScript(({ access, refresh }) => {
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
    }, tokens);

    await page.setViewportSize({ width: 1440, height: 950 });
    await page.goto('/fa/admin/panels');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    await expect(page.getByText('AE-620M')).toBeVisible();

    await page.screenshot({
      path: path.join(AFTER_DIR, '10-admin-panels-desktop.png'),
      fullPage: true,
    });
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '10-admin-panels-desktop.png'),
      fullPage: true,
    });

    // CRUD: Create a temporary panel, verify it appears, then delete it
    await page.getByRole('button', { name: /افزودن پنل جدید/ }).click();
    await page.getByPlaceholder(/مثال: پنل خورشیدی ۶۲۰ وات/).fill('پنل تست E2E 450 وات');
    await page.getByPlaceholder(/مثال: AE-620M/).fill('E2E-450M');
    const powerInput = page.locator('div[role="dialog"] input[type="number"]').first();
    await powerInput.fill('450');
    await page.getByRole('button', { name: /ایجاد|ثبت|ذخیره/ }).last().click();
    await expect(page.getByText('E2E-450M')).toBeVisible({ timeout: 10000 });

    // Delete the temporary panel
    const tempCard = page.locator('div').filter({ hasText: 'E2E-450M' }).filter({ has: page.locator('button[title="حذف پنل"]') }).last();
    await tempCard.locator('button[title="حذف پنل"]').click();
    await page.getByRole('button', { name: /حذف|تایید/ }).last().click();
    await expect(page.getByText('E2E-450M')).toHaveCount(0, { timeout: 10000 });

    // Mobile admin view
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    const adminMobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(adminMobileOverflow).toBe(false);
    await page.screenshot({
      path: path.join(AFTER_DIR, '11-admin-panels-mobile.png'),
      fullPage: true,
    });
  });
});
