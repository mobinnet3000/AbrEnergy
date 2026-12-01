import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { test, expect, type Page } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-19.2/evidence');
const API_ORIGIN = process.env.E2E_API_ORIGIN || 'http://localhost:8019';

function formatFaNumber(value: number): string {
  return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value);
}

async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto('/fa/login', { waitUntil: 'networkidle' });
  await page.locator('input[type="email"], input[name="email"]').first().fill(email);
  await page.locator('input[type="password"], input[name="password"]').first().fill(password);
  const loginResPromise = page.waitForResponse(
    (res) => res.url().includes('/api/v1/auth/login/') && res.request().method() === 'POST',
  );
  await page.locator('button[type="submit"]').click();
  const loginRes = await loginResPromise;
  expect(loginRes.status()).toBe(200);
  await page.waitForURL((url) => !url.pathname.endsWith('/login'));
}

function parseXlsxFile(filePath: string): {
  sheetnames: string[];
  sheets: Record<string, (string | number | boolean | null)[][]>;
} {
  const pyScript = `
import json, sys
from openpyxl import load_workbook
wb = load_workbook(sys.argv[1], data_only=True)
out = {"sheetnames": wb.sheetnames, "sheets": {}}
for name in wb.sheetnames:
    ws = wb[name]
    out["sheets"][name] = [list(r) for r in ws.iter_rows(values_only=True)]
print(json.dumps(out, default=str, ensure_ascii=False))
`;
  const raw = execFileSync('python', ['-c', pyScript, filePath], { encoding: 'utf-8' });
  return JSON.parse(raw);
}

function kpiCardByLabel(page: Page, label: string) {
  return page
    .locator('[data-slot="card"]')
    .filter({ has: page.locator('p', { hasText: label }) })
    .first();
}

test.describe('Phase 19.2: Admin Analytics, BI & Excel Reporting E2E', () => {
  test('KPI accuracy, all 10 filters, XLSX content audit, empty state, mobile 390px & customer 403', async ({
    page,
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

    // 1. Admin login
    await loginViaUi(page, 'e2e_admin@abarenergy.test', 'AdminPass123!');

    // 2. Navigate to /fa/admin/analytics and capture baseline API responses
    const overviewPromise = page.waitForResponse(
      (r) => r.url().includes('/api/v1/admin/analytics/overview/') && r.status() === 200,
    );
    const calcsPromise = page.waitForResponse(
      (r) => r.url().includes('/api/v1/admin/analytics/calculations/') && r.url().includes('page=1') && r.status() === 200,
    );
    await page.goto('/fa/admin/analytics', { waitUntil: 'networkidle' });

    const overviewRes = await overviewPromise;
    expect(overviewRes.status()).toBe(200);
    const overviewJson = await overviewRes.json();

    const calcsRes = await calcsPromise;
    expect(calcsRes.status()).toBe(200);
    const calcsJson = await calcsRes.json();

    // Check RTL direction
    expect(await page.locator('html').getAttribute('dir')).toBe('rtl');

    // 6.1 KPI Assertions: verify rendered KPI numbers equal real API values
    const kpis = overviewJson.kpis;
    const kpiExpectations: Array<[string, number | null]> = [
      ['تعداد کل محاسبات', kpis.total_calculations.value],
      ['محاسبات موفق', kpis.successful_calculations.value],
      ['کاربران ثبت‌نام‌شده ماشین‌حساب', kpis.registered_calculator_users.value],
      ['کاربران فعال در بازه', kpis.active_calculator_users.value],
      ['میانگین مصرف روزانه', kpis.avg_daily_consumption_wh.value],
      ['میانگین ظرفیت PV پیشنهادی', kpis.avg_pv_capacity_kw.value],
      ['میانگین تعداد پنل پیشنهادی', kpis.avg_panel_count.value],
      ['میانگین ظرفیت باتری پیشنهادی', kpis.avg_battery_capacity_ah.value],
      ['Energy Cardهای ایجادشده', kpis.energy_cards_created.value],
      ['کارت‌های منتشرشده عمومی', kpis.energy_cards_public.value],
    ];

    for (const [label, expectedVal] of kpiExpectations) {
      const card = kpiCardByLabel(page, label);
      await expect(card).toBeVisible();
      const expectedText = expectedVal != null ? formatFaNumber(expectedVal) : '—';
      await expect(card).toContainText(expectedText);
    }

    // Verify UNAVAILABLE KPIs & anonymous session subtitle
    await expect(kpiCardByLabel(page, 'محاسبات ناموفق')).toContainText('غیرقابل محاسبه (UNAVAILABLE)');
    await expect(kpiCardByLabel(page, 'نرخ تکمیل محاسبه')).toContainText('غیرقابل محاسبه (UNAVAILABLE)');
    await expect(kpiCardByLabel(page, 'کاربران فعال در بازه')).toContainText(
      `${formatFaNumber(kpis.active_calculator_users.anonymous_sessions_count)} نشست ناشناس`,
    );
    await expect(page.getByText(`مجموع رکوردها: ${formatFaNumber(calcsJson.count)}`)).toBeVisible();

    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase19-2-desktop-rtl.png'),
      fullPage: true,
    });

    // 6.2 Filter Assertions across all 10 filters
    const assertFilterSync = async (
      paramKey: string,
      paramVal: string,
      applyAction: () => Promise<void>,
    ) => {
      const ovWait = page.waitForResponse(
        (r) =>
          r.url().includes('/api/v1/admin/analytics/overview/') &&
          r.url().includes(`${paramKey}=${encodeURIComponent(paramVal)}`),
      );
      const calcWait = page.waitForResponse(
        (r) =>
          r.url().includes('/api/v1/admin/analytics/calculations/') &&
          r.url().includes(`${paramKey}=${encodeURIComponent(paramVal)}`),
      );
      await applyAction();
      const [fOvRes, fCalcRes] = await Promise.all([ovWait, calcWait]);
      expect(fOvRes.status()).toBe(200);
      expect(fCalcRes.status()).toBe(200);
      const fOvJson = await fOvRes.json();
      const fCalcJson = await fCalcRes.json();
      expect(fOvJson.kpis.total_calculations.value).toBe(fCalcJson.count);

      await expect(kpiCardByLabel(page, 'تعداد کل محاسبات')).toContainText(
        formatFaNumber(fOvJson.kpis.total_calculations.value),
      );
      await expect(page.getByText(`مجموع رکوردها: ${formatFaNumber(fCalcJson.count)}`)).toBeVisible();
      return { fOvJson, fCalcJson };
    };

    const resetAllFilters = async () => {
      await page.getByRole('button', { name: /بازنشانی فیلترها|Reset Filters/i }).click();
      await expect(kpiCardByLabel(page, 'تعداد کل محاسبات')).toContainText(
        formatFaNumber(kpis.total_calculations.value),
      );
      await expect(page.getByText(`مجموع رکوردها: ${formatFaNumber(calcsJson.count)}`)).toBeVisible();
    };

    // Start Date & End Date (Asia/Tehran)
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(new Date());
    const startInput = page.getByLabel(/تاریخ شروع|Start Date/i);
    const endInput = page.getByLabel(/تاریخ پایان|End Date/i);
    await assertFilterSync('start_date', today, async () => {
      await startInput.fill(today);
    });
    await assertFilterSync('end_date', today, async () => {
      await endInput.fill(today);
    });
    await resetAllFilters();

    // Province + City (combined AND)
    const provSelect = page.getByLabel(/استان|Province/i);
    const provVal = await provSelect.locator('option').nth(1).getAttribute('value');
    expect(provVal).toBeTruthy();
    await assertFilterSync('province_id', provVal!, async () => {
      await provSelect.selectOption(provVal!);
    });

    const citySelect = page.getByLabel(/شهر|City/i);
    const cityVal = await citySelect.locator('option').nth(1).getAttribute('value');
    expect(cityVal).toBeTruthy();
    await assertFilterSync('city_id', cityVal!, async () => {
      await citySelect.selectOption(cityVal!);
    });
    await resetAllFilters();

    // Zone
    const zoneSelect = page.getByLabel(/زون تابش خورشیدی|Solar Zone/i);
    const zoneVal = await zoneSelect.locator('option').nth(1).getAttribute('value');
    expect(zoneVal).toBeTruthy();
    await assertFilterSync('zone_id', zoneVal!, async () => {
      await zoneSelect.selectOption(zoneVal!);
    });
    await resetAllFilters();

    // Category + Appliance (combined AND)
    const catSelect = page.getByLabel(/دسته تجهیزات|Category/i);
    const catVal = await catSelect.locator('option').nth(1).getAttribute('value');
    expect(catVal).toBeTruthy();
    await assertFilterSync('category_id', catVal!, async () => {
      await catSelect.selectOption(catVal!);
    });

    const appSelect = page.getByLabel(/^تجهیز$|^Appliance$/i);
    const appVal = await appSelect.locator('option').nth(1).getAttribute('value');
    expect(appVal).toBeTruthy();
    await assertFilterSync('appliance_id', appVal!, async () => {
      await appSelect.selectOption(appVal!);
    });
    await resetAllFilters();

    // Panel Model
    const panelSelect = page.getByLabel(/نوع پنل|Panel Model/i);
    const panelVal = await panelSelect.locator('option').nth(1).getAttribute('value');
    expect(panelVal).toBeTruthy();
    await assertFilterSync('panel_model', panelVal!, async () => {
      await panelSelect.selectOption(panelVal!);
    });
    await resetAllFilters();

    // System Type (select hybrid)
    const sysSelect = page.getByLabel(/نوع سیستم|System Type/i);
    const hybResult = await assertFilterSync('system_type', 'hybrid', async () => {
      await sysSelect.selectOption('hybrid');
    });
    expect(hybResult.fOvJson.kpis.total_calculations.value).toBeGreaterThan(0);

    // Filtered Excel export check (verify filter metadata + row count in XLSX)
    const filteredDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /خروجی Excel|Export Excel/i }).click();
    const filteredDownload = await filteredDownloadPromise;
    const filteredXlsxPath = path.join(EVIDENCE_DIR, 'filtered_hybrid_export.xlsx');
    await filteredDownload.saveAs(filteredXlsxPath);
    const filteredWb = parseXlsxFile(filteredXlsxPath);
    expect(filteredWb.sheetnames).toEqual([
      'Executive Summary',
      'Calculations',
      'Appliance Usage',
      'Geographic Analysis',
      'System Capacity',
      'Metadata',
    ]);
    const filteredMetaMap = Object.fromEntries(
      filteredWb.sheets['Metadata'].slice(1).map((r) => [String(r[0]), r[1]]),
    );
    expect(filteredMetaMap['Filter: system_type']).toBe('hybrid');
    expect(Number(filteredMetaMap['Exported Calculation Rows'])).toBe(
      hybResult.fOvJson.kpis.total_calculations.value,
    );
    expect(filteredWb.sheets['Calculations'].length - 1).toBe(
      hybResult.fOvJson.kpis.total_calculations.value,
    );

    await resetAllFilters();

    // Battery Type
    const batSelect = page.getByLabel(/نوع باتری|Battery Type/i);
    await assertFilterSync('battery_type', 'lithium', async () => {
      await batSelect.selectOption('lithium');
    });
    await resetAllFilters();

    // Table Pagination (Next page)
    const nextBtn = page.getByRole('button', { name: /بعدی|Next/i });
    await expect(nextBtn).toBeVisible();
    await expect(nextBtn).toBeEnabled();
    const page2Promise = page.waitForResponse(
      (r) => r.url().includes('/api/v1/admin/analytics/calculations/') && r.url().includes('page=2'),
    );
    await nextBtn.click();
    expect((await page2Promise).status()).toBe(200);
    await page.getByRole('button', { name: /قبلی|Previous/i }).click();

    // 6.3 Full Excel Export & Deep Content Verification
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /خروجی Excel|Export Excel/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.xlsx$/);
    const fullXlsxPath = path.join(EVIDENCE_DIR, 'phase19_2_analytics_export.xlsx');
    await download.saveAs(fullXlsxPath);

    const wb = parseXlsxFile(fullXlsxPath);
    expect(wb.sheetnames).toEqual([
      'Executive Summary',
      'Calculations',
      'Appliance Usage',
      'Geographic Analysis',
      'System Capacity',
      'Metadata',
    ]);

    const summaryRows = Object.fromEntries(
      wb.sheets['Executive Summary'].slice(1).map((r) => [String(r[0]), r[2]]),
    );
    expect(Number(summaryRows['total_calculations'])).toBe(kpis.total_calculations.value);
    expect(Number(summaryRows['successful_calculations'])).toBe(kpis.successful_calculations.value);
    expect(Number(summaryRows['registered_calculator_users'])).toBe(kpis.registered_calculator_users.value);
    expect(Number(summaryRows['avg_daily_consumption_wh'])).toBe(kpis.avg_daily_consumption_wh.value);
    expect(Number(summaryRows['avg_pv_capacity_kw'])).toBe(kpis.avg_pv_capacity_kw.value);
    expect(Number(summaryRows['avg_panel_count'])).toBe(kpis.avg_panel_count.value);
    expect(Number(summaryRows['energy_cards_created'])).toBe(kpis.energy_cards_created.value);
    expect(Number(summaryRows['energy_cards_public'])).toBe(kpis.energy_cards_public.value);
    expect(summaryRows['failed_calculations']).toBe('UNAVAILABLE');
    expect(summaryRows['completion_rate']).toBe('UNAVAILABLE');

    expect(wb.sheets['Calculations'].length - 1).toBe(kpis.total_calculations.value);
    expect(wb.sheets['Appliance Usage'].length).toBeGreaterThan(1);
    expect(wb.sheets['Geographic Analysis'].length).toBeGreaterThan(1);
    expect(wb.sheets['System Capacity'].length).toBeGreaterThan(1);

    const metaMap = Object.fromEntries(wb.sheets['Metadata'].slice(1).map((r) => [String(r[0]), r[1]]));
    expect(metaMap['Timezone']).toBe('Asia/Tehran');
    expect(Number(metaMap['Exported Calculation Rows'])).toBe(kpis.total_calculations.value);
    expect(metaMap['Filter: system_type']).toBe('All');

    // No unnecessary PII across entire workbook
    const serializedWorkbook = JSON.stringify(wb.sheets);
    expect(serializedWorkbook).not.toContain('e2e_admin@abarenergy.test');
    expect(serializedWorkbook).not.toContain('e2e_customer@abarenergy.test');
    expect(serializedWorkbook).not.toContain('09120000001');
    expect(serializedWorkbook).not.toContain('SecretCardOwner');

    // 6.4 Empty State (real empty response via status=failed)
    const statusSelect = page.getByLabel(/وضعیت محاسبه|Status/i);
    const emptyOvWait = page.waitForResponse(
      (r) => r.url().includes('/api/v1/admin/analytics/overview/') && r.url().includes('status=failed'),
    );
    const emptyCalcWait = page.waitForResponse(
      (r) => r.url().includes('/api/v1/admin/analytics/calculations/') && r.url().includes('status=failed'),
    );
    await statusSelect.selectOption('failed');
    expect((await emptyOvWait).status()).toBe(200);
    expect((await emptyCalcWait).status()).toBe(200);

    // Ensure old KPI values from previous request are cleared and no permanent loading remains
    await expect(kpiCardByLabel(page, 'تعداد کل محاسبات')).toContainText('۰');
    await expect(kpiCardByLabel(page, 'میانگین مصرف روزانه')).toContainText('—');
    await expect(page.getByText(`مجموع رکوردها: ${formatFaNumber(0)}`)).toBeVisible();
    await expect(page.locator('.animate-pulse')).toHaveCount(0);
    await expect(page.getByText(/داده‌ای برای فیلترهای انتخاب‌شده یافت نشد|No data found/i).first()).toBeVisible();
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase19-2-empty-state.png'),
      fullPage: true,
    });
    await resetAllFilters();

    // 6.5 Mobile layout check at 390px width
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);

    const mobileOverflowClosed = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(mobileOverflowClosed).toBe(true);

    // Toggle mobile filters drawer & verify filters + KPIs + charts + table + Export
    const mobileFilterBtn = page.getByRole('button', { name: /فیلترهای گزارش|Report Filters/i });
    await expect(mobileFilterBtn).toBeVisible();
    await mobileFilterBtn.click();
    await expect(page.getByLabel(/نوع سیستم|System Type/i)).toBeVisible();

    const mobileOverflowOpen = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(mobileOverflowOpen).toBe(true);

    await expect(kpiCardByLabel(page, 'تعداد کل محاسبات')).toBeVisible();
    await expect(page.getByRole('button', { name: /خروجی Excel|Export Excel/i })).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();
    await expect(page.locator('table').last()).toBeVisible();

    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase19-2-mobile-rtl.png'),
      fullPage: true,
    });

    // 6.6 Unauthorized customer role denied (403 on API + blocked in UI)
    const custContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const custPage = await custContext.newPage();
    await loginViaUi(custPage, 'e2e_customer@abarenergy.test', 'CustomerPass123!');
    const api403 = await custPage.evaluate(async (origin) => {
      const r = await fetch(`${origin}/api/v1/admin/analytics/overview/`, { credentials: 'include' });
      return r.status;
    }, API_ORIGIN);
    expect(api403).toBe(403);
    await custPage.goto('/fa/admin/analytics', { waitUntil: 'networkidle' });
    await expect(custPage).not.toHaveURL(/\/admin\/analytics/);
    await custContext.close();
  });
});
