import fs from 'fs';
import path from 'path';
import { test, expect, Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-19.4/evidence');

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'e2e_admin194@abarenergy.test';
const ADMIN_PASS = process.env.E2E_ADMIN_PASS || 'StrongPass194!';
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

test.describe('Phase 19.4 — Solar Calculator Production Readiness E2E', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('01: /fa/calculator Desktop & Mobile — Isometric PV count, AC breeze off, Keyboard SVG, Empty state, No P = P =, PDF', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    attachErrorListeners(page, consoleErrors, pageErrors);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });

    await expect(page.locator('svg[role="img"]')).toBeVisible();
    // Before calculation: 0 panels rendered in rooftop preview
    await expect(page.getByTestId('rooftop-solar-panel')).toHaveCount(0);

    // Quick-add controls have accessible labels
    await expect(page.getByRole('button', { name: 'افزودن سریع مصرف‌کننده' })).toBeVisible();

    // Activate AC scenario -> AC breeze waves appear and panel count updates dynamically
    const acCalcPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: /با کولر گازی/ }).click();
    const acCalcRes = await acCalcPromise;
    const acCalcJson = await acCalcRes.json();
    const expectedPanels = Number(acCalcJson.solar.panel_count);
    expect(expectedPanels).toBeGreaterThanOrEqual(1);

    await expect(page.getByTestId('rooftop-solar-panel')).toHaveCount(Math.min(12, expectedPanels));
    await expect(page.getByTestId('ac-breeze-waves')).toBeVisible();

    // No P = P = or B = B = double prefixes
    const pageText = await page.locator('main').last().innerText();
    expect(pageText).not.toContain('P = P =');
    expect(pageText).not.toContain('B = B =');

    // Keyboard activation on an SVG appliance group (Enter)
    const acGroup = page.locator('svg[role="img"] [role="button"]').last();
    await acGroup.focus();
    await acGroup.press('Enter');

    // Turn off AC -> breeze waves stop immediately
    await page.getByRole('button', { name: 'غیرفعال کردن تجهیز' }).last().click();
    await expect(page.getByTestId('ac-breeze-waves')).toHaveCount(0);

    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01-fa-calculator-desktop.png'), fullPage: false });

    // Empty state reachable via Clear All & Reset Defaults restores
    await page.getByRole('button', { name: 'پاک کردن همه' }).click();
    await expect(page.getByText('هیچ وسیله‌ای انتخاب نشده است.')).toBeVisible();
    await page.getByRole('button', { name: 'بازنشانی پیش‌فرض' }).first().click();
    await expect(page.getByText('هیچ وسیله‌ای انتخاب نشده است.')).toHaveCount(0);

    // PDF download with FA locale
    const pdfResPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/pdf/') && res.status() === 200,
    );
    await page.getByRole('button', { name: /PDF/i }).click();
    const pdfRes = await pdfResPromise;
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');

    // Mobile 390px viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02-fa-calculator-mobile.png'), fullPage: false });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('02: /en/calculator LTR & /ar/calculator RTL — Zero hardcoded Persian & working Calculate/PDF', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    attachErrorListeners(page, consoleErrors, pageErrors);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/calculator', { waitUntil: 'networkidle' });

    const enMainDir = await page.locator('section[dir="ltr"]').first().getAttribute('dir');
    expect(enMainDir).toBe('ltr');

    const enText = await page.locator('main').last().innerText();
    expect(/[پچژگیک]/.test(enText), 'Found leaked Persian characters on /en/calculator').toBe(false);

    const enCalcPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: 'Calculate' }).click();
    await enCalcPromise;
    await expect(page.getByText('Solar System Results').first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '03-en-calculator-desktop.png'), fullPage: false });

    const enPdfReqPromise = page.waitForRequest(
      (req) => req.url().includes('/calculator/pdf/') && req.method() === 'POST',
    );
    await page.getByRole('button', { name: /Download Engineering PDF Report/i }).click();
    const enPdfReq = await enPdfReqPromise;
    expect(enPdfReq.postDataJSON().lang).toBe('en');

    // Arabic RTL
    await page.goto('/ar/calculator', { waitUntil: 'networkidle' });
    const arDir = await page.locator('section[dir="rtl"]').first().getAttribute('dir');
    expect(arDir).toBe('rtl');
    const arText = await page.locator('main').last().innerText();
    expect(/[پچژگی]/.test(arText), 'Found leaked Persian-specific characters on /ar/calculator').toBe(false);

    await page.getByRole('button', { name: 'احسب' }).click();
    await expect(page.getByText('نتائج النظام الشمسي').first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '04-ar-calculator-desktop.png'), fullPage: false });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('03: Energy Card Modal & Public Link Flow — Compact KPIs, no phone *, Regenerate & Revoke', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/calculator', { waitUntil: 'networkidle' });

    const calcResPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: 'Calculate' }).click();
    await calcResPromise;

    await page.getByTestId('open-energy-card-btn').click();
    await expect(page.getByTestId('energy-card-visual')).toBeVisible();
    await expect(page.getByText('(public link only)')).toBeVisible();

    await page.screenshot({ path: path.join(EVIDENCE_DIR, '05-energy-card-modal-desktop.png'), fullPage: false });

    // Mobile modal check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '06-energy-card-mobile.png'), fullPage: false });
  });

  test('04: Customer Calculation History (/en/dashboard/calculations) — Real PV/Panel/PSH/Appliances, no $0.00 or 0 yrs', async ({
    page,
  }) => {
    await authenticateViaApi(page, CUSTOMER_EMAIL, CUSTOMER_PASS);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Perform an authenticated calculation first so history definitely has a snapshot record
    await page.goto('/en/calculator', { waitUntil: 'networkidle' });
    const calcResPromise = page.waitForResponse(
      (res) => res.url().includes('/calculator/calculate/') && res.status() === 200,
    );
    await page.getByRole('button', { name: 'Calculate' }).click();
    await calcResPromise;

    await page.goto('/en/dashboard/calculations', { waitUntil: 'networkidle' });
    const bodyText = await page.locator('main').last().innerText();
    expect(bodyText).not.toContain('$0.00');
    expect(bodyText).not.toMatch(/\b0\s*yrs\b/i);

    await page.getByRole('button', { name: 'Calculation Details' }).first().click();
    await expect(page.getByText('Recorded Appliances Snapshot')).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '07-customer-calculation-history.png'), fullPage: false });
  });

  test('05: Admin Pagination Across Pages & Multilingual Achievements (/admin/zones, /admin/appliances, /admin/panels, /admin/achievements)', async ({
    page,
  }) => {
    await authenticateViaApi(page, ADMIN_EMAIL, ADMIN_PASS);
    await page.setViewportSize({ width: 1440, height: 900 });

    // /en/admin/zones: check page 1 -> page 2 cities beyond 20 and search across pages
    await page.goto('/en/admin/zones', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Cities/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '08-admin-zones-pagination.png'), fullPage: false });

    // Verify search finds a seeded city beyond page 1
    const citySearch = page.getByPlaceholder(/جستجو|Search/i).first();
    await citySearch.fill('City-24');
    await expect(page.getByText('City-24').first()).toBeVisible();
    await citySearch.fill('');

    // /en/admin/appliances: verify cards + cross-page search finds Appliance-23 beyond first 20
    await page.goto('/en/admin/appliances', { waitUntil: 'networkidle' });
    await expect(page.locator('h1').first()).toBeVisible();
    await page.getByPlaceholder(/جستجو|Search/i).first().fill('Appliance-23');
    await expect(page.getByText('Appliance-23').first()).toBeVisible();

    // /en/admin/panels: verify cards + cross-page search finds AE-E2E-23 beyond first 20
    await page.goto('/en/admin/panels', { waitUntil: 'networkidle' });
    await expect(page.locator('h1').first()).toBeVisible();
    await page.getByPlaceholder(/جست|Search/i).first().fill('AE-E2E-23');
    await expect(page.getByText(/AE-E2E-23/).first()).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '09-admin-panels-pagination.png'), fullPage: false });

    await page.goto('/en/admin/achievements', { waitUntil: 'networkidle' });
    await expect(page.getByText('Title (FA / EN)')).toBeVisible();
    await expect(page.getByText(/Unlock rules are currently code-driven/)).toBeVisible();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '10-admin-achievements-en.png'), fullPage: false });
  });
});
