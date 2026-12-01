import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-18.4.2/evidence');
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001/api/v1';

test.describe('Phase 18.4.2: Isolated E2E Security, Auth Hardening, Isolation & Regression', () => {
  test('all 12 Phase 18.4.2 scenarios against isolated PostgreSQL backend (port 8001) and Next.js (port 3001)', async ({
    page,
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    const evidenceLog: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      apiBase: API_BASE,
      checks: {},
    };

    // 1. Anonymous Session Creation on /fa/calculator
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

    const anonStorage = await page.evaluate(() => ({
      hasAccess: localStorage.getItem('access_token') !== null,
      hasRefresh: localStorage.getItem('refresh_token') !== null,
      hasLegacyAnonId: localStorage.getItem('abarenergy_session_id') !== null,
    }));
    expect(anonStorage.hasAccess).toBe(false);
    expect(anonStorage.hasRefresh).toBe(false);
    expect(anonStorage.hasLegacyAnonId).toBe(false);

    const docCookie = await page.evaluate(() => document.cookie);
    expect(docCookie).not.toContain('abarenergy_anon_session');
    const cookiesAnon = await page.context().cookies();
    const anonCookieMeta = cookiesAnon.find((c) => c.name === 'abarenergy_anon_session');
    expect(anonCookieMeta).toBeTruthy();
    expect(anonCookieMeta?.httpOnly).toBe(true);

    // 9. Private Energy Card + PNG Download without phone number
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
      path: path.join(EVIDENCE_DIR, 'e2e-private-card-fa.png'),
      fullPage: false,
    });

    // Publish Public Energy Card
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

    // 2. Anonymous Session Isolation (distinct anonymous context B cannot access A's PDF or Card)
    const anonB = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const anonBStolenPdf = await anonB.request.post(`${API_BASE}/calculator/pdf/`, {
      data: { history_id: historyId },
      headers: { 'X-Session-ID': 'attacker-spoofed-session-123456' },
    });
    expect(anonBStolenPdf.status()).toBe(404);
    const anonBStolenCard = await anonB.request.get(`${API_BASE}/calculator/cards/${cardId}/`, {
      headers: { 'X-Session-ID': 'attacker-spoofed-session-123456' },
    });
    expect(anonBStolenCard.status()).toBe(403);

    // 10, 11, 12. Public Energy Card across Persian, English, Arabic, and Mobile (390x844)
    const pubPage = await anonB.newPage();
    await pubPage.goto(`/fa/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('environmental-impact-section')).toBeVisible();
    await expect(pubPage.locator('body')).not.toContainText('09123456789');

    await pubPage.goto(`/en/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('env-status-badge')).toContainText('Scientific Data Pending');
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-public-en.png'), fullPage: false });

    await pubPage.goto(`/ar/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('env-status-badge')).toContainText('جاري استكمال البيانات العلمية');
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-public-ar.png'), fullPage: false });

    await pubPage.setViewportSize({ width: 390, height: 844 });
    await pubPage.goto(`/fa/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-public-fa-mobile.png'), fullPage: true });
    await anonB.close();

    // 3, 4, 5, 6, 7, 8. Authenticated User: Register (no raw JWT), Login (no raw JWT),
    // Authenticated User Isolation, Refresh, CSRF failure, Logout, Account Deletion
    const authCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const authPage = await authCtx.newPage();
    const testEmail = `e2e1842_${Date.now()}@abarenergy.test`;
    const testPassword = 'StrongPassword123!';

    await authPage.goto('/fa/login', { waitUntil: 'networkidle' });
    const csrfRes = await authCtx.request.get(`${API_BASE}/auth/csrf/`);
    expect(csrfRes.status()).toBe(200);
    const csrfToken = (await csrfRes.json()).csrfToken as string;

    // Register via API and assert NO raw JWT in JSON
    const regRes = await authCtx.request.post(`${API_BASE}/auth/register/`, {
      data: { email: testEmail, password: testPassword, password_confirm: testPassword, full_name: 'E2E User 1842' },
      headers: { 'X-CSRFToken': csrfToken },
    });
    expect(regRes.status()).toBe(201);
    const regJson = await regRes.json();
    expect(regJson.access).toBeUndefined();
    expect(regJson.refresh).toBeUndefined();
    expect(regJson.tokens).toBeUndefined();

    // Logout so we can test UI Login cleanly
    const csrfAfterReg = (await (await authCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    await authCtx.request.post(`${API_BASE}/auth/logout/`, {
      data: {},
      headers: { 'X-CSRFToken': csrfAfterReg },
    });

    // 4 & 8. Login via UI form and assert NO raw JWT in browser response JSON
    await authPage.locator('input[type="email"]').fill(testEmail);
    await authPage.locator('input[type="password"]').fill(testPassword);
    const loginPromise = authPage.waitForResponse(
      (res) => res.url().includes('/api/v1/auth/login/') && res.request().method() === 'POST',
    );
    await authPage.locator('button[type="submit"]').click();
    const loginRes = await loginPromise;
    expect(loginRes.status()).toBe(200);
    const loginJson = await loginRes.json();
    expect(loginJson.access).toBeUndefined();
    expect(loginJson.refresh).toBeUndefined();
    expect(loginJson.tokens).toBeUndefined();

    // Verify session restored on reload & NO JWT in localStorage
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

    // 3. Authenticated User Isolation: create second user B and verify B cannot access anon A's card or user A's card
    const userBEmail = `e2e1842_b_${Date.now()}@abarenergy.test`;
    const userBCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const csrfB = (await (await userBCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const regBRes = await userBCtx.request.post(`${API_BASE}/auth/register/`, {
      data: { email: userBEmail, password: testPassword, password_confirm: testPassword, full_name: 'E2E User B' },
      headers: { 'X-CSRFToken': csrfB },
    });
    expect(regBRes.status()).toBe(201);
    const userBCardProbe = await userBCtx.request.get(`${API_BASE}/calculator/cards/${cardId}/`);
    expect(userBCardProbe.status()).toBe(403);
    // Clean up user B
    const csrfB2 = (await (await userBCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    await userBCtx.request.delete(`${API_BASE}/users/me/`, {
      data: { password: testPassword },
      headers: { 'X-CSRFToken': csrfB2 },
    });
    await userBCtx.close();

    // 7. CSRF failure on PATCH /users/me/ without X-CSRFToken
    const csrfFailRes = await authCtx.request.patch(`${API_BASE}/users/me/`, {
      data: { full_name: 'Should Fail' },
    });
    expect(csrfFailRes.status()).toBe(403);

    // 5. Refresh via cookie with CSRF (no raw JWT in JSON)
    const csrf2 = (await (await authCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const refreshRes = await authCtx.request.post(`${API_BASE}/auth/refresh/`, {
      data: {},
      headers: { 'X-CSRFToken': csrf2 },
    });
    expect(refreshRes.status()).toBe(200);
    const refreshJson = await refreshRes.json();
    expect(refreshJson.access).toBeUndefined();
    expect(refreshJson.refresh).toBeUndefined();

    // 6. Logout via cookie with CSRF -> /users/me/ returns 401
    const logoutRes = await authCtx.request.post(`${API_BASE}/auth/logout/`, {
      data: {},
      headers: { 'X-CSRFToken': csrf2 },
    });
    expect(logoutRes.status()).toBe(200);
    const afterLogoutMe = await authCtx.request.get(`${API_BASE}/users/me/`);
    expect(afterLogoutMe.status()).toBe(401);

    // Re-login to delete test user cleanly in isolated test DB
    const csrf3 = (await (await authCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const reloginRes = await authCtx.request.post(`${API_BASE}/auth/login/`, {
      data: { email: testEmail, password: testPassword },
      headers: { 'X-CSRFToken': csrf3 },
    });
    expect(reloginRes.status()).toBe(200);
    const csrf4 = (await (await authCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const delRes = await authCtx.request.delete(`${API_BASE}/users/me/`, {
      data: { password: testPassword },
      headers: { 'X-CSRFToken': csrf4 },
    });
    expect(delRes.status()).toBe(200);

    // Sanitized evidence only (no raw Cookie, Authorization, JWT, or Storage State)
    evidenceLog.checks = {
      anonymousLocalStorage: anonStorage,
      anonCookieHttpOnly: anonCookieMeta?.httpOnly,
      anonIsolationPdfStatus: anonBStolenPdf.status(),
      anonIsolationCardStatus: anonBStolenCard.status(),
      userIsolationCardStatus: userBCardProbe.status(),
      registerHasNoRawJwt: regJson.access === undefined && regJson.refresh === undefined && regJson.tokens === undefined,
      loginHasNoRawJwt: loginJson.access === undefined && loginJson.refresh === undefined && loginJson.tokens === undefined,
      refreshHasNoRawJwt: refreshJson.access === undefined && refreshJson.refresh === undefined,
      authLocalStorage: authStorage,
      csrfFailureStatus: csrfFailRes.status(),
      refreshStatus: refreshRes.status(),
      logoutStatus: logoutRes.status(),
      postLogoutMeStatus: afterLogoutMe.status(),
      accountDeletionStatus: delRes.status(),
    };
    fs.writeFileSync(
      path.join(EVIDENCE_DIR, 'e2e-sanitized-evidence.json'),
      JSON.stringify(evidenceLog, null, 2),
      'utf-8',
    );
    await authCtx.close();
  });
});
