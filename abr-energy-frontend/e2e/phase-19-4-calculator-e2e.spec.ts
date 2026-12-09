import fs from 'fs';
import path from 'path';
import { test, expect, Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-22/evidence');

const CUSTOMER_EMAIL = process.env.E2E_CUSTOMER_EMAIL || 'e2e_customer194@abarenergy.test';
const CUSTOMER_PASS = process.env.E2E_CUSTOMER_PASS || 'StrongPass194!';

function attachErrorListeners(page: Page, consoleErrors: string[], pageErrors: string[]) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    if (!err.message.includes('Invalid regular expression')) {
      pageErrors.push(err.stack || String(err));
    }
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `Horizontal overflow: ${scrollWidth} > ${innerWidth}`).toBeLessThanOrEqual(innerWidth + 1);
}

async function authenticateViaApi(page: Page, email: string, password: string) {
  await page.goto('/en/login', { waitUntil: 'networkidle' });
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  const loginResPromise = page.waitForResponse(
    (res) => res.url().includes('/auth/login/') && res.request().method() === 'POST',
  );
  await page.locator('button[type="submit"]').click();
  const loginRes = await loginResPromise;
  expect(loginRes.ok(), `UI login failed for ${email}: ${loginRes.status()}`).toBe(true);
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });
}

test.describe('Phase 19.4 (Updated for Phase 22) — Calculator E2E', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('01: /fa/calculator — Isometric SVG, Quick Compare, Reset Defaults, Redirect to Results & PDF', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    attachErrorListeners(page, consoleErrors, pageErrors);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });

    await expect(page.locator('svg[role="img"]')).toBeVisible();
    await expect(page.getByTestId('rooftop-solar-panel')).toHaveCount(0);

    // Quick Compare scenario updates live building without stale results
    await page.getByRole('button', { name: /با کولر گازی/ }).click();
    await expect(page.getByTestId('ac-breeze-waves')).toBeVisible();

    // No internal formulas or AE-620M in public UI
    const pageText = await page.locator('main').last().innerText();
    expect(pageText).not.toContain('P = E / (PSH');
    expect(pageText).not.toContain('AE-620M');

    // Clear All & Reset Defaults
    await page.getByRole('button', { name: 'پاک کردن همه' }).click();
    await expect(page.getByText('هیچ وسیله‌ای انتخاب نشده است.')).toBeVisible();
    await page.getByRole('button', { name: 'بازنشانی پیش‌فرض' }).first().click();
    await expect(page.getByText('هیچ وسیله‌ای انتخاب نشده است.')).toHaveCount(0);

    // Select city if provinces are seeded
    const provTrigger = page.getByRole('combobox', { name: /استان/ });
    if (await provTrigger.isVisible()) {
      await provTrigger.click();
      const firstProv = page.getByRole('option').nth(1);
      await expect(firstProv).toBeVisible({ timeout: 5000 });
      await firstProv.click();
      const cityTrigger = page.getByRole('combobox', { name: /شهر/ });
      await expect(cityTrigger).toBeEnabled({ timeout: 5000 });
      await cityTrigger.click();
      const firstCity = page.getByRole('option').nth(1);
      await expect(firstCity).toBeVisible({ timeout: 5000 });
      await firstCity.click();
    }

    // Calculate -> redirects to independent Results page
    const calcPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: /محاسبه/ }).click();
    await calcPromise;

    await page.waitForURL(/\/fa\/calculator\/results\/.+/, { timeout: 15000 });
    await expect(page.getByText('تعداد پنل موردنیاز')).toBeVisible();

    // PDF download on Results page
    const pdfResPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/pdf/') && res.status() === 200,
    );
    await page.getByRole('button', { name: /دریافت گزارش فنی مهندسی/ }).click();
    const pdfRes = await pdfResPromise;
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');

    await assertNoHorizontalOverflow(page);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('02: /en/calculator & /ar/calculator — Localization & Results Page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/calculator', { waitUntil: 'networkidle' });
    expect(await page.locator('section[dir="ltr"]').first().getAttribute('dir')).toBe('ltr');
    const enText = await page.locator('main').last().innerText();
    expect(/[پچژگیک]/.test(enText)).toBe(false);

    await page.goto('/ar/calculator', { waitUntil: 'networkidle' });
    expect(await page.locator('section[dir="rtl"]').first().getAttribute('dir')).toBe('rtl');
    const arText = await page.locator('main').last().innerText();
    expect(/[پچژگی]/.test(arText)).toBe(false);
  });

  test('03: Customer Dashboard — Gamification & Calculation History', async ({ page }) => {
    await authenticateViaApi(page, CUSTOMER_EMAIL, CUSTOMER_PASS);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/dashboard', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('gamification-panel')).toBeVisible();

    await page.goto('/en/dashboard/calculations', { waitUntil: 'networkidle' });
    await expect(page.locator('h1').first()).toBeVisible();
  });
});
