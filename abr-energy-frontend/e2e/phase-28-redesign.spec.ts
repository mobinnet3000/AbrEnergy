import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'http://localhost:8000/api/v1';
const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-28/evidence');

test.describe('Phase 28 — E2E, Isometric Bucketing, PDF, Energy Card & Visual Evidence', () => {
  test.beforeAll(() => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  });

  test('Full calculator -> results -> isometric -> PDF -> Energy Card -> ownership isolation (Desktop & Mobile)', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    // 1. Fetch CSRF token & seed calculation via authoritative backend API within browser context
    const csrfRes = await page.request.get(`${API_BASE}/auth/csrf/`);
    const { csrfToken } = await csrfRes.json();
    const postHeaders = { 'X-CSRFToken': csrfToken || '', Referer: 'http://localhost:3000/' };

    const calcRes = await page.request.post(`${API_BASE}/calculator/calculate/`, {
      headers: postHeaders,
      data: {
        appliances: [
          { is_custom: true, name: 'یخچال و فریزر', power_w: 180, quantity: 1, usage_hours: 24 },
          { is_custom: true, name: 'روشنایی LED', power_w: 20, quantity: 6, usage_hours: 6 },
          { is_custom: true, name: 'اسپیلت اینورتر', power_w: 1200, quantity: 1, usage_hours: 4 },
        ],
        psh: 5.75,
        autonomy_days: 1.0,
        battery_type: 'lithium',
        city: 'تهران',
        save_history: true,
      },
    });
    expect(calcRes.ok()).toBeTruthy();
    const calcJson = await calcRes.json();
    const historyId = calcJson.history_id;
    expect(historyId).toBeTruthy();
    expect(calcJson.psh_zone?.code).toBe('zone_2');
    expect([2, 4, 8, 12]).toContain(calcJson.visual_panel_count);

    // 2. Navigate to Persian Results Page (Desktop)
    await page.goto(`/fa/calculator/results/${historyId}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="results-isometric-section"]', { timeout: 15000 });
    await page.waitForSelector('[data-testid="rooftop-solar-panel"]', { timeout: 15000 });

    const bodyText = await page.locator('main').innerText();
    // PSH zone displayed without raw numeric PSH
    expect(bodyText).toContain('شعله');
    expect(bodyText).not.toContain('5.75');
    expect(bodyText).not.toContain('0.76');
    expect(bodyText).not.toContain('1.25');

    // Save Desktop Results screenshot
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'results-fa-desktop.png'), fullPage: true });

    // 3. Open Energy Card Modal & capture screenshot
    await page.locator('[data-testid="open-energy-card-btn"]').click();
    const cardEl = page.locator('[data-testid="energy-card-visual"]');
    await cardEl.waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(450);
    await cardEl.screenshot({ path: path.join(EVIDENCE_DIR, 'energy-card-desktop.png') });

    // Capture QR code element screenshot
    const qrSvg = page.locator('[data-testid="energy-card-visual"] svg[role="img"]').first();
    if ((await qrSvg.count()) > 0) {
      await qrSvg.screenshot({ path: path.join(EVIDENCE_DIR, 'qr-code.png') });
    }

    // Close modal
    await page.keyboard.press('Escape');

    // 4. Download PDF in fa & en and save to evidence
    for (const lang of ['fa', 'en', 'ar']) {
      const pdfRes = await page.request.post(`${API_BASE}/calculator/pdf/`, {
        headers: postHeaders,
        data: { history_id: historyId, lang },
      });
      expect(pdfRes.ok()).toBeTruthy();
      const buf = await pdfRes.body();
      expect(buf.slice(0, 4).toString()).toBe('%PDF');
      fs.writeFileSync(path.join(EVIDENCE_DIR, `sample-report-${lang}.pdf`), buf);
    }

    // 5. Verify ownership isolation: a fresh browser context (different anonymous session) cannot read historyId
    const otherContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const otherPage = await otherContext.newPage();
    const unauthorizedRes = await otherPage.request.get(`${API_BASE}/calculator/history/${historyId}/`);
    expect(unauthorizedRes.status()).toBe(404);
    await otherContext.close();

    // 6. Responsive Mobile check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(hasOverflow).toBeFalsy();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'results-fa-mobile.png'), fullPage: true });

    await page.locator('[data-testid="open-energy-card-btn"]').click();
    const mobileCardEl = page.locator('[data-testid="energy-card-visual"]');
    await mobileCardEl.waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(450);
    await mobileCardEl.screenshot({ path: path.join(EVIDENCE_DIR, 'energy-card-mobile.png') });

    await context.close();
  });

  test('Capture isometric visual evidence for 2, 4, 8, and 12 rooftop panel tiers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Create calculations yielding 2, 4, 8, and 12 visual panels
    const cases = [
      { targetPanels: 2, powerW: 200, hours: 10 }, // ~0.46 kW -> 1 real -> 2 visual
      { targetPanels: 4, powerW: 800, hours: 10 }, // ~1.84 kW -> 3 real -> 4 visual
      { targetPanels: 8, powerW: 2000, hours: 10 }, // ~4.6 kW -> 8 real -> 8 visual
      { targetPanels: 12, powerW: 3500, hours: 10 }, // ~8.0 kW -> 13 real -> 12 visual
    ];

    for (const c of cases) {
      const csrfRes = await page.request.get(`${API_BASE}/auth/csrf/`);
      const { csrfToken } = await csrfRes.json();
      const calcRes = await page.request.post(`${API_BASE}/calculator/calculate/`, {
        headers: { 'X-CSRFToken': csrfToken || '', Referer: 'http://localhost:3000/' },
        data: {
          appliances: [
            { is_custom: true, name: 'بار نمونه', power_w: c.powerW, quantity: 1, usage_hours: c.hours },
          ],
          psh: 5.75,
          autonomy_days: 1.0,
          battery_type: 'lithium',
          city: 'تهران',
          save_history: true,
        },
      });
      expect(calcRes.ok()).toBeTruthy();
      const json = await calcRes.json();
      expect(json.visual_panel_count).toBe(c.targetPanels);

      await page.goto(`/fa/calculator/results/${json.history_id}`, { waitUntil: 'networkidle' });
      const isoSection = page.locator('[data-testid="results-isometric-section"]');
      await isoSection.waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForSelector('[data-testid="rooftop-solar-panel"]', { timeout: 15000 });
      const renderedCount = await page.locator('[data-testid="rooftop-solar-panel"]').count();
      expect(renderedCount).toBe(c.targetPanels);

      await isoSection.screenshot({
        path: path.join(EVIDENCE_DIR, `isometric-${c.targetPanels}-panels.png`),
      });
    }
  });
});
