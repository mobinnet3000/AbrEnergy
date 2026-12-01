import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-18.3/evidence');

test.describe('Phase 18.3: Security, Privacy, Private PNG & 15-Year-Old Zagros Oak E2E', () => {
  test('complete Phase 18.3 journey across fa/en/ar + mobile + security/privacy checks', async ({
    page,
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

    // 1. Create calculation on /fa/calculator
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });
    const calcPromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /محاسبه|Calculate/i }).click();
    const calcRes = await calcPromise;
    expect(calcRes.status()).toBe(200);
    const calcData = await calcRes.json();
    const historyId = calcData.history_id as string;
    expect(historyId).toBeTruthy();

    // 2. Create private Energy Card without phone
    const openCardBtn = page.getByTestId('open-energy-card-btn');
    await expect(openCardBtn).toBeVisible();
    const createCardPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/v1/calculator/cards/') && res.request().method() === 'POST',
    );
    await openCardBtn.click();
    const createCardRes = await createCardPromise;
    expect([200, 201]).toContain(createCardRes.status());

    // Verify 15-year-old Zagros Oak section & Unavailable state (no fake numbers)
    const envSection = page.getByTestId('environmental-impact-section');
    await expect(envSection).toBeVisible();
    await expect(page.getByTestId('env-status-badge')).toContainText('در حال تکمیل داده‌های علمی');
    await expect(page.getByTestId('env-unavailable-explanation')).toBeVisible();
    await expect(envSection).toContainText('Quercus brantii Lindl.');
    await expect(envSection).toContainText('15');
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-3-fa-desktop.png'),
      fullPage: false,
    });

    // 3. Download private PNG WITHOUT entering phone number or checking phone consent
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /دانلود تصویر PNG/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('AbarEnergy_Card.png');
    const dlPath = await download.path();
    const pngBytes = fs.readFileSync(dlPath!);
    expect(pngBytes.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-3-private-png-no-phone.png'),
      fullPage: false,
    });

    // 4. Publish publicly with explicit phone + sharing consent
    await page.locator('#ec-display-name').fill('خانه خورشیدی زاگرس');
    await page.locator('#ec-phone-number').fill('09123456789');
    const checkboxes = page.getByRole('checkbox');
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();

    const pubPromise = page.waitForResponse(
      (res) => res.url().includes('/publish/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /انتشار و ساخت لینک اشتراک/i }).click();
    const pubRes = await pubPromise;
    expect(pubRes.status()).toBe(200);
    const pubData = await pubRes.json();
    const token1 = pubData.share_token as string;
    expect(token1).toBeTruthy();

    // 5 & 6. Anonymous access to public card + no PII leaked + fa/en/ar + mobile screenshots
    const anonCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const pubPage = await anonCtx.newPage();
    await pubPage.goto(`/fa/energy-card/${token1}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('environmental-impact-section')).toBeVisible();
    await expect(pubPage.getByTestId('env-unavailable-explanation')).toBeVisible();
    const bodyText = await pubPage.locator('body').innerText();
    expect(bodyText).not.toContain('09123456789');
    await pubPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-3-public-card-oak.png'),
      fullPage: false,
    });

    // English locale
    await pubPage.goto(`/en/energy-card/${token1}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('env-status-badge')).toContainText('Scientific Data Pending');
    await pubPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-3-en-desktop.png'),
      fullPage: false,
    });

    // Arabic locale
    await pubPage.goto(`/ar/energy-card/${token1}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('env-status-badge')).toContainText('جاري استكمال البيانات العلمية');
    await pubPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-3-ar-desktop.png'),
      fullPage: false,
    });

    // Mobile Persian viewport
    await pubPage.setViewportSize({ width: 390, height: 844 });
    await pubPage.goto(`/fa/energy-card/${token1}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('environmental-impact-section')).toBeVisible();
    await pubPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-3-fa-mobile.png'),
      fullPage: true,
    });

    // 9. Prevent exporting another user's/session's PDF by history_id
    const stolenPdfRes = await anonCtx.request.post('http://localhost:8000/api/v1/calculator/pdf/', {
      data: { history_id: historyId },
      headers: { 'X-Session-ID': 'attacker-session-id-999999' },
    });
    expect(stolenPdfRes.status()).toBe(404);
    await anonCtx.close();

    // 7 & 8. Regenerate token & Revoke
    const regenPromise = page.waitForResponse(
      (res) => res.url().includes('/regenerate-token/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /بازتولید توکن جدید/i }).click();
    const regenRes = await regenPromise;
    expect(regenRes.status()).toBe(200);
    const token2 = (await regenRes.json()).share_token as string;
    expect(token2).not.toBe(token1);

    const oldCheck = await page.request.get(`http://localhost:8000/api/v1/calculator/cards/public/${token1}/`);
    expect(oldCheck.status()).toBe(404);

    const revokePromise = page.waitForResponse(
      (res) => res.url().includes('/revoke/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /لغو اشتراک عمومی/i }).click();
    const revokeRes = await revokePromise;
    expect(revokeRes.status()).toBe(200);

    const revokedCheck = await page.request.get(`http://localhost:8000/api/v1/calculator/cards/public/${token2}/`);
    expect(revokedCheck.status()).toBe(404);
  });
});
