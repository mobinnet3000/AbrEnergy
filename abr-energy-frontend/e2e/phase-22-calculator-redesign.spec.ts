import fs from 'fs';
import path from 'path';
import { test, expect, Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-22/evidence');

const CUSTOMER_EMAIL = process.env.E2E_CUSTOMER_EMAIL || 'e2e_customer194@abarenergy.test';
const CUSTOMER_PASS = process.env.E2E_CUSTOMER_PASS || 'StrongPass194!';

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

test.describe('Phase 22 — Complete Calculator UX/UI Redesign & Results E2E', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('01: Calculator Input Validation, Stepped Form & Isometric Visual (FA Desktop & Mobile)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });

    // 3 guided steps visible, no GamificationPanel, no formulas, no AE-620M
    await expect(page.getByText('موقعیت پروژه')).toBeVisible();
    await expect(page.getByText('انتخاب تجهیزات برقی')).toBeVisible();
    await expect(page.getByText('تنظیمات ضروری سیستم')).toBeVisible();
    await expect(page.getByTestId('gamification-panel')).toHaveCount(0);

    const bodyText = await page.locator('main').last().innerText();
    expect(bodyText).not.toContain('P = E / (PSH');
    expect(bodyText).not.toContain('AE-620M');
    expect(bodyText).not.toContain('رو به بالا گرد شده');

    // Validation prevents calculation when appliances are cleared
    await page.getByRole('button', { name: 'پاک کردن همه' }).click();
    await page.getByRole('button', { name: /محاسبه/ }).click();
    await expect(page.getByRole('alert').first()).toBeVisible();

    // Restore defaults & add custom appliance
    await page.getByRole('button', { name: 'بازنشانی پیش‌فرض' }).first().click();
    await page.getByRole('button', { name: /افزودن بار دلخواه دستی/ }).click();
    await page.getByPlaceholder(/دستگاه ساکشن/i).fill('پمپ آزمایشی');
    await page.getByLabel(/توان الکتریکی/i).fill('200');
    await page.getByLabel(/ساعات کارکرد/i).fill('2');
    await page.getByRole('dialog').locator('button[type="submit"]').click();

    await selectFirstCityIfPresent(page);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'p22-01-fa-calculator-desktop.png'), fullPage: true });

    // Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'p22-02-fa-calculator-mobile.png'), fullPage: false });
  });

  test('02: Independent Results Page, Refresh Recovery, Environmental Impact & Actions', async ({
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
    const resultsUrl = page.url();

    await expect(page.getByText('ظرفیت پیشنهادی سیستم')).toBeVisible();
    await expect(page.getByText('تعداد پنل موردنیاز')).toBeVisible();
    await expect(page.getByText('ظرفیت باتری موردنیاز')).toBeVisible();
    await expect(page.getByText('برآورد اثر زیست‌محیطی')).toBeVisible();

    const resultsText = await page.locator('main').last().innerText();
    expect(resultsText).not.toContain('رو به بالا گرد شده');
    expect(resultsText).not.toContain('AE-620M');

    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'p22-03-fa-results-desktop.png'), fullPage: true });

    // Refresh recovery
    await page.reload({ waitUntil: 'networkidle' });
    expect(page.url()).toBe(resultsUrl);
    await expect(page.getByText('ظرفیت پیشنهادی سیستم')).toBeVisible();

    // Preview Report modal
    await page.getByRole('button', { name: /پیش‌نمایش گزارش فنی/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /بستن/ }).click();

    // Energy Card Preview modal
    await page.getByTestId('open-energy-card-btn').click();
    await expect(page.getByTestId('energy-card-visual')).toBeVisible();
    await page.keyboard.press('Escape');

    // Consultation modal -> real POST /project-inquiry/
    await page.getByRole('button', { name: /درخواست مشاوره/ }).click();
    await page.locator('#consult-name').fill('کاربر تست');
    await page.locator('#consult-phone').fill('09123456789');
    const inquiryPromise = page.waitForResponse(
      (res) => res.url().includes('/project-inquiry/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /ثبت درخواست مشاوره/ }).click();
    const inqRes = await inquiryPromise;
    expect(inqRes.status()).toBe(201);

    // Edit Inputs -> returns to /fa/calculator?edit=...
    await page.getByRole('button', { name: /ویرایش اطلاعات/ }).click();
    await page.waitForURL(/\/fa\/calculator\?edit=.+/, { timeout: 10000 });
  });

  test('03: Responsive Matrix (1440, 1024, 768, 390) & EN/AR Screenshots', async ({ page }) => {
    for (const loc of ['en', 'ar'] as const) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/${loc}/calculator`, { waitUntil: 'networkidle' });
      await assertNoHorizontalOverflow(page);
      await page.screenshot({
        path: path.join(EVIDENCE_DIR, `p22-04-${loc}-calculator-desktop.png`),
        fullPage: false,
      });
    }

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto('/fa/calculator', { waitUntil: 'networkidle' });
      await assertNoHorizontalOverflow(page);
    }
  });

  test('04: User Account Gamification & History Access', async ({ page }) => {
    await page.goto('/en/login', { waitUntil: 'networkidle' });
    await page.locator('input[type="email"]').fill(CUSTOMER_EMAIL);
    await page.locator('input[type="password"]').fill(CUSTOMER_PASS);
    const loginResPromise = page.waitForResponse(
      (res) => res.url().includes('/auth/login/') && res.request().method() === 'POST',
    );
    await page.locator('button[type="submit"]').click();
    const loginRes = await loginResPromise;
    expect(loginRes.ok()).toBe(true);
    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/dashboard', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('gamification-panel')).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'p22-05-fa-dashboard-desktop.png'), fullPage: true });
  });
});
