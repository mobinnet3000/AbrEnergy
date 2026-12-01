import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-18.4/evidence');
const API_BASE = 'http://localhost:8000/api/v1';

test.describe('Phase 18.4: Anonymous Session Security, Cookie Auth, Isolation & Regression E2E', () => {
  test('full Phase 18.4 security, auth, isolation, account deletion, and fa/en/ar/mobile regression', async ({
    page,
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    const evidenceLog: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      checks: {},
    };

    // 1. Anonymous User Journey on /fa/calculator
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

    // Verify NO JWT and NO abarenergy_session_id in localStorage
    const anonStorage = await page.evaluate(() => ({
      keys: Object.keys(localStorage),
      hasAccess: localStorage.getItem('access_token') !== null,
      hasRefresh: localStorage.getItem('refresh_token') !== null,
      hasLegacyAnonId: localStorage.getItem('abarenergy_session_id') !== null,
    }));
    expect(anonStorage.hasAccess).toBe(false);
    expect(anonStorage.hasRefresh).toBe(false);
    expect(anonStorage.hasLegacyAnonId).toBe(false);

    // Verify abarenergy_anon_session cookie is HttpOnly (not visible to document.cookie)
    const docCookie = await page.evaluate(() => document.cookie);
    expect(docCookie).not.toContain('abarenergy_anon_session');
    const cookiesAnon = await page.context().cookies();
    const anonCookieMeta = cookiesAnon.find((c) => c.name === 'abarenergy_anon_session');
    expect(anonCookieMeta).toBeTruthy();
    expect(anonCookieMeta?.httpOnly).toBe(true);
    evidenceLog.checks = {
      ...(evidenceLog.checks as object),
      anonymousLocalStorage: anonStorage,
      anonCookieHttpOnly: anonCookieMeta?.httpOnly,
    };

    // 2. Private Energy Card + PNG Download without phone
    const openCardBtn = page.getByTestId('open-energy-card-btn');
    await expect(openCardBtn).toBeVisible();
    const createCardPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/v1/calculator/cards/') && res.request().method() === 'POST',
    );
    await openCardBtn.click();
    const createCardRes = await createCardPromise;
    expect([200, 201]).toContain(createCardRes.status());
    const cardId = (await createCardRes.json()).card.id as string;

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /دانلود تصویر PNG/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('AbarEnergy_Card.png');
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'phase18-4-private-card-fa.png'),
      fullPage: false,
    });

    // 3. Publish Public Energy Card
    await page.locator('#ec-display-name').fill('نیروگاه خورشیدی زاگرس');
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
    const shareToken = (await pubRes.json()).share_token as string;
    expect(shareToken).toBeTruthy();

    // 4. Isolation: Attacker context cannot access anonymous history/card even with X-Session-ID
    const attackerCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const stolenPdfRes = await attackerCtx.request.post(`${API_BASE}/calculator/pdf/`, {
      data: { history_id: historyId },
      headers: { 'X-Session-ID': 'attacker-spoofed-session-123456' },
    });
    expect(stolenPdfRes.status()).toBe(404);
    const stolenCardRes = await attackerCtx.request.get(`${API_BASE}/calculator/cards/${cardId}/`, {
      headers: { 'X-Session-ID': 'attacker-spoofed-session-123456' },
    });
    expect(stolenCardRes.status()).toBe(403);

    // 5. Public Card Access across fa / en / ar + mobile (390x844)
    const pubPage = await attackerCtx.newPage();
    await pubPage.goto(`/fa/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('environmental-impact-section')).toBeVisible();
    await expect(pubPage.locator('body')).not.toContainText('09123456789');

    await pubPage.goto(`/en/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('env-status-badge')).toContainText('Scientific Data Pending');
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'phase18-4-public-en.png'), fullPage: false });

    await pubPage.goto(`/ar/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('env-status-badge')).toContainText('جاري استكمال البيانات العلمية');
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'phase18-4-public-ar.png'), fullPage: false });

    await pubPage.setViewportSize({ width: 390, height: 844 });
    await pubPage.goto(`/fa/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'phase18-4-public-fa-mobile.png'), fullPage: true });
    await attackerCtx.close();

    // 6. Authenticated User: Register -> Login -> Reload -> CSRF Failure -> Logout -> Account Deletion
    const authCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const authPage = await authCtx.newPage();
    const testEmail = `e2e184_${Date.now()}@abarenergy.test`;
    const testPassword = 'StrongPassword123!';

    await authPage.goto('/fa/login', { waitUntil: 'networkidle' });
    const csrfRes = await authCtx.request.get(`${API_BASE}/auth/csrf/`);
    expect(csrfRes.status()).toBe(200);
    const csrfToken = (await csrfRes.json()).csrfToken as string;

    // Register new user with CSRF token
    const regRes = await authCtx.request.post(`${API_BASE}/auth/register/`, {
      data: { email: testEmail, password: testPassword, password_confirm: testPassword, full_name: 'E2E User 184' },
      headers: { 'X-CSRFToken': csrfToken },
    });
    expect(regRes.status()).toBe(201);

    // Login via UI form
    await authPage.locator('input[type="email"]').fill(testEmail);
    await authPage.locator('input[type="password"]').fill(testPassword);
    const loginPromise = authPage.waitForResponse(
      (res) => res.url().includes('/api/v1/auth/login/') && res.request().method() === 'POST',
    );
    await authPage.locator('button[type="submit"]').click();
    const loginRes = await loginPromise;
    expect(loginRes.status()).toBe(200);

    // Reload & verify session restored + NO JWT in localStorage
    await authPage.goto('/fa/calculator', { waitUntil: 'networkidle' });
    const authStorage = await authPage.evaluate(() => ({
      hasAccess: localStorage.getItem('access_token') !== null,
      hasRefresh: localStorage.getItem('refresh_token') !== null,
      hasSessionHint: localStorage.getItem('abarenergy_has_session'),
      hasLegacyAnonId: localStorage.getItem('abarenergy_session_id') !== null,
    }));
    expect(authStorage.hasAccess).toBe(false);
    expect(authStorage.hasRefresh).toBe(false);
    expect(authStorage.hasLegacyAnonId).toBe(false);

    // CSRF failure on PATCH /users/me/ without X-CSRFToken
    const csrfFailRes = await authCtx.request.patch(`${API_BASE}/users/me/`, {
      data: { full_name: 'Should Fail' },
    });
    expect(csrfFailRes.status()).toBe(403);

    // Refresh via cookie with CSRF
    const csrf2Res = await authCtx.request.get(`${API_BASE}/auth/csrf/`);
    const csrf2 = (await csrf2Res.json()).csrfToken as string;
    const refreshRes = await authCtx.request.post(`${API_BASE}/auth/refresh/`, {
      data: {},
      headers: { 'X-CSRFToken': csrf2 },
    });
    expect(refreshRes.status()).toBe(200);

    // Account Deletion via DELETE /users/me/ with password confirmation
    const delRes = await authCtx.request.delete(`${API_BASE}/users/me/`, {
      data: { password: testPassword },
      headers: { 'X-CSRFToken': csrf2 },
    });
    expect(delRes.status()).toBe(200);

    // Post-deletion: /users/me/ returns 401
    const afterDelMe = await authCtx.request.get(`${API_BASE}/users/me/`);
    expect(afterDelMe.status()).toBe(401);

    evidenceLog.checks = {
      ...(evidenceLog.checks as object),
      authLocalStorage: authStorage,
      isolationPdfStatus: stolenPdfRes.status(),
      isolationCardStatus: stolenCardRes.status(),
      csrfFailureStatus: csrfFailRes.status(),
      refreshStatus: refreshRes.status(),
      accountDeletionStatus: delRes.status(),
      postDeletionMeStatus: afterDelMe.status(),
    };
    fs.writeFileSync(
      path.join(EVIDENCE_DIR, 'auth-and-localstorage-evidence.json'),
      JSON.stringify(evidenceLog, null, 2),
      'utf-8',
    );
    await authCtx.close();
  });
});
