import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-18.1/evidence');

test.describe('Phase 18.1: Energy Card, Privacy, Token Lifecycle & Gamification E2E', () => {
  test('full journey: calculation -> gamification -> preview -> PNG download -> publish -> independent public context -> regenerate -> revoke -> privacy & negative checks', async ({
    page,
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

    // 1. Visit calculator page
    await page.goto('/fa/calculator', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('gamification-panel')).toBeVisible();
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-01-before-calculator-desktop.png'),
      fullPage: false,
    });

    // 2. Trigger real server-authoritative calculation
    const calcPromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /محاسبه|Calculate/i }).click();
    const calcResponse = await calcPromise;
    expect(calcResponse.status()).toBe(200);
    const calcData = await calcResponse.json();
    expect(calcData.history_id).toBeTruthy();
    expect(calcData.gamification).toBeTruthy();
    const ptsAfterFirstCalc = calcData.gamification.total_points;
    expect(ptsAfterFirstCalc).toBeGreaterThan(0);

    // Verify no duplicate points on identical repeat calculation
    const repeatCalcPromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /محاسبه|Calculate/i }).click();
    const repeatCalcRes = await repeatCalcPromise;
    expect(repeatCalcRes.status()).toBe(200);
    const repeatCalcData = await repeatCalcRes.json();
    expect(repeatCalcData.gamification.newly_unlocked).toEqual([]);
    expect(repeatCalcData.gamification.total_points).toBe(ptsAfterFirstCalc);

    // 3. Open Energy Card preview modal & verify card info
    const openCardBtn = page.getByTestId('open-energy-card-btn');
    await expect(openCardBtn).toBeVisible();
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-02-after-calculation-gamification.png'),
      fullPage: false,
    });

    const createCardPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/v1/calculator/cards/') && res.request().method() === 'POST',
    );
    await openCardBtn.click();
    const createCardRes = await createCardPromise;
    expect([200, 201]).toContain(createCardRes.status());
    const createdPayload = await createCardRes.json();
    const cardId = createdPayload.card.id;
    expect(cardId).toBeTruthy();
    expect(createdPayload.card.is_public).toBe(false);

    const cardVisual = page.getByTestId('energy-card-visual');
    await expect(cardVisual).toBeVisible();
    await expect(cardVisual).toContainText(String(createdPayload.card.panel_count));
    await expect(cardVisual).toContainText(createdPayload.card.panel_model_name);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-03-energy-card-preview-modal.png'),
      fullPage: false,
    });

    // 4. Fill display name, phone number, and explicit consents, then test REAL PNG download
    await page.locator('#ec-display-name').fill('خانه خورشیدی البرز');
    await page.locator('#ec-phone-number').fill('09123456789');
    const checkboxes = page.getByRole('checkbox');
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /دانلود تصویر PNG/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('AbarEnergy_Card.png');
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const pngBytes = fs.readFileSync(downloadPath!);
    expect(pngBytes.length).toBeGreaterThan(1000);
    // Verify PNG magic signature
    expect(pngBytes.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

    // 5. Publish public card and verify QR code & public URL
    const publishPromise = page.waitForResponse(
      (res) => res.url().includes('/publish/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /انتشار و ساخت لینک اشتراک/i }).click();
    const publishRes = await publishPromise;
    expect(publishRes.status()).toBe(200);
    const publishData = await publishRes.json();
    const token1 = publishData.share_token as string;
    expect(token1).toBeTruthy();
    expect(token1.length).toBeGreaterThanOrEqual(32);

    const qrImg = page.getByRole('img', { name: /QR Code/i });
    await expect(qrImg).toBeVisible();
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-04-energy-card-published.png'),
      fullPage: false,
    });

    // 6. Open public card in a COMPLETELY INDEPENDENT, unauthenticated browser context
    const anonContext = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const publicPage = await anonContext.newPage();

    const publicApiPromise = publicPage.waitForResponse(
      (res) => res.url().includes(`/api/v1/calculator/cards/public/${token1}/`),
    );
    await publicPage.goto(`/fa/energy-card/${token1}`, { waitUntil: 'networkidle' });
    const publicApiRes = await publicApiPromise;
    expect(publicApiRes.status()).toBe(200);
    const publicJson = await publicApiRes.json();

    // Privacy check on API payload: no phone, email, internal IDs, session, or appliances
    for (const forbidden of ['id', 'user', 'session_id', 'phone_number', 'email', 'appliances', 'calculation']) {
      expect(publicJson).not.toHaveProperty(forbidden);
    }

    await expect(publicPage.getByTestId('energy-card-visual')).toBeVisible();
    await expect(publicPage.getByText('خانه خورشیدی البرز')).toBeVisible();
    const publicBodyText = await publicPage.locator('body').innerText();
    expect(publicBodyText).not.toContain('09123456789');
    expect(publicBodyText).not.toContain(cardId);

    await publicPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-05-public-card-unauth-desktop.png'),
      fullPage: false,
    });

    // Privacy negative check: another unauthenticated context with different X-Session-ID cannot access private card
    const otherContext = await browser.newContext();
    const otherReq = otherContext.request;
    const apiBase = 'http://localhost:8000/api/v1';
    const crossGet = await otherReq.get(`${apiBase}/calculator/cards/${cardId}/`, {
      headers: { 'X-Session-ID': 'other-attacker-session-123456' },
    });
    expect(crossGet.status()).toBe(403);
    const crossRevoke = await otherReq.post(`${apiBase}/calculator/cards/${cardId}/revoke/`, {
      headers: { 'X-Session-ID': 'other-attacker-session-123456' },
    });
    expect(crossRevoke.status()).toBe(403);

    // Gamification anti-tampering: client cannot forge achievements via fake fields
    const spoofCalc = await otherReq.post(`${apiBase}/calculator/calculate/`, {
      headers: { 'X-Session-ID': 'spoof-test-session-123456' },
      data: {
        appliances: [{ is_custom: true, name: 'LED', power_w: 10, quantity: 1, usage_hours: 1 }],
        psh: 5.0,
        autonomy_days: 1.0,
        battery_type: 'lithium',
        save_history: true,
        unlocked_achievement_codes: ['energy_card_shared', 'system_refiner'],
      },
    });
    expect(spoofCalc.status()).toBe(200);
    const spoofProgressRes = await otherReq.get(`${apiBase}/calculator/gamification/progress/`, {
      headers: { 'X-Session-ID': 'spoof-test-session-123456' },
    });
    const spoofProgress = await spoofProgressRes.json();
    const unlockedCodes = spoofProgress.achievements
      .filter((a: { unlocked: boolean }) => a.unlocked)
      .map((a: { code: string }) => a.code);
    expect(unlockedCodes).not.toContain('energy_card_shared');
    expect(unlockedCodes).not.toContain('system_refiner');
    await otherContext.close();

    // 7. Regenerate token and verify token1 is IMMEDIATELY invalidated while token2 works
    const regenPromise = page.waitForResponse(
      (res) => res.url().includes('/regenerate-token/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /بازتولید توکن جدید/i }).click();
    const regenRes = await regenPromise;
    expect(regenRes.status()).toBe(200);
    const regenData = await regenRes.json();
    const token2 = regenData.share_token as string;
    expect(token2).toBeTruthy();
    expect(token2).not.toBe(token1);

    await publicPage.reload({ waitUntil: 'networkidle' });
    await expect(publicPage.getByTestId('public-card-unavailable')).toBeVisible();
    await publicPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-06-old-token-invalidated.png'),
      fullPage: false,
    });

    await publicPage.goto(`/fa/energy-card/${token2}`, { waitUntil: 'networkidle' });
    await expect(publicPage.getByTestId('energy-card-visual')).toBeVisible();
    await publicPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-07-new-token-active.png'),
      fullPage: false,
    });

    // 8. Revoke public sharing and verify token2 becomes unavailable
    const revokePromise = page.waitForResponse(
      (res) => res.url().includes('/revoke/') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /لغو اشتراک عمومی/i }).click();
    const revokeRes = await revokePromise;
    expect(revokeRes.status()).toBe(200);

    await publicPage.reload({ waitUntil: 'networkidle' });
    await expect(publicPage.getByTestId('public-card-unavailable')).toBeVisible();
    await publicPage.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-08-revoked-card-unavailable.png'),
      fullPage: false,
    });

    await anonContext.close();
  });
});
