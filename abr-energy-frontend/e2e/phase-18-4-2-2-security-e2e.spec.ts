import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-18.4.2.2/evidence');
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001/api/v1';

test.describe('Phase 18.4.2.2: Isolated Browser JWT Extraction Remediation & Security E2E', () => {
  test('browser JS cannot extract raw JWTs and all cookie/CSRF/calculator/card flows pass on isolated port 8001 & 3001', async ({
    page,
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    const evidenceLog: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      apiBase: API_BASE,
      checks: {},
    };

    // 1. Anonymous Calculator & Signed HttpOnly Anonymous Session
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

    const cookiesAnon = await page.context().cookies();
    const anonCookieMeta = cookiesAnon.find((c) => c.name === 'abarenergy_anon_session');
    expect(anonCookieMeta).toBeTruthy();
    expect(anonCookieMeta?.httpOnly).toBe(true);

    // 2. Private & Public Energy Card Flow
    const openCardBtn = page.getByTestId('open-energy-card-btn');
    await expect(openCardBtn).toBeVisible();
    const createCardPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/v1/calculator/cards/') && res.request().method() === 'POST',
    );
    await openCardBtn.click();
    const createCardRes = await createCardPromise;
    expect([200, 201]).toContain(createCardRes.status());
    const cardId = (await createCardRes.json()).card.id as string;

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
    await page.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-calculator-card-fa.png'), fullPage: false });

    // Anonymous Isolation & Public Card
    const anonB = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const anonBStolenCard = await anonB.request.get(`${API_BASE}/calculator/cards/${cardId}/`, {
      headers: { 'X-Session-ID': 'attacker-spoofed-session-123456' },
    });
    expect(anonBStolenCard.status()).toBe(403);
    const pubPage = await anonB.newPage();
    await pubPage.goto(`/fa/energy-card/${shareToken}`, { waitUntil: 'networkidle' });
    await expect(pubPage.getByTestId('environmental-impact-section')).toBeVisible();
    await expect(pubPage.locator('body')).not.toContainText('09123456789');
    await pubPage.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-public-card-fa.png'), fullPage: false });
    await anonB.close();

    // 3. Authenticated Browser Flow & Negative Browser JS JWT Extraction Checks
    const authCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const authPage = await authCtx.newPage();
    const testEmail = `e2e18422_${Date.now()}@abarenergy.test`;
    const testPassword = 'StrongPassword123!';

    await authPage.goto('/fa/login', { waitUntil: 'networkidle' });
    const csrfRes = await authCtx.request.get(`${API_BASE}/auth/csrf/`);
    expect(csrfRes.status()).toBe(200);
    const csrfToken = (await csrfRes.json()).csrfToken as string;

    // Register via API and assert NO raw JWT in JSON
    const regRes = await authCtx.request.post(`${API_BASE}/auth/register/`, {
      data: { email: testEmail, password: testPassword, password_confirm: testPassword, full_name: 'E2E User 18422' },
      headers: { 'X-CSRFToken': csrfToken },
    });
    expect(regRes.status()).toBe(201);
    const regBodyText = await regRes.text();
    expect(regBodyText).not.toContain('eyJ');
    const regJson = JSON.parse(regBodyText);
    expect(regJson.access).toBeUndefined();
    expect(regJson.refresh).toBeUndefined();

    // Logout so we can test UI Login
    const csrfAfterReg = (await (await authCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    await authCtx.request.post(`${API_BASE}/auth/logout/`, {
      data: {},
      headers: { 'X-CSRFToken': csrfAfterReg },
    });

    // Negative browser JS checks: /auth/token/, /auth/token/refresh/, body-mode /auth/refresh/
    const browserJwtProbe = await authPage.evaluate(
      async ({ apiBase, email, password, csrf }) => {
        const tokenRes = await fetch(`${apiBase}/auth/token/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
        });
        const tokenText = await tokenRes.text();

        const tokenRefRes = await fetch(`${apiBase}/auth/token/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf },
          credentials: 'include',
          body: JSON.stringify({ refresh: 'dummy' }),
        });
        const tokenRefText = await tokenRefRes.text();

        const bodyRefRes = await fetch(`${apiBase}/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf },
          credentials: 'include',
          body: JSON.stringify({ refresh: 'dummy' }),
        });
        const bodyRefText = await bodyRefRes.text();

        return {
          tokenStatus: tokenRes.status,
          tokenHasJwt: tokenText.includes('eyJ'),
          tokenRefreshStatus: tokenRefRes.status,
          tokenRefreshHasJwt: tokenRefText.includes('eyJ'),
          bodyRefreshStatus: bodyRefRes.status,
          bodyRefreshHasJwt: bodyRefText.includes('eyJ'),
        };
      },
      { apiBase: API_BASE, email: testEmail, password: testPassword, csrf: csrfAfterReg },
    );

    expect(browserJwtProbe.tokenStatus).toBe(404);
    expect(browserJwtProbe.tokenHasJwt).toBe(false);
    expect(browserJwtProbe.tokenRefreshStatus).toBe(404);
    expect(browserJwtProbe.tokenRefreshHasJwt).toBe(false);
    expect(browserJwtProbe.bodyRefreshStatus).toBe(400);
    expect(browserJwtProbe.bodyRefreshHasJwt).toBe(false);

    // UI Login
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
    await authPage.waitForLoadState('networkidle');
    await authPage.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-post-login.png'), fullPage: false });

    // Verify HttpOnly cookies & NO JWT in localStorage or document.cookie
    const authStorage = await authPage.evaluate(() => ({
      hasAccess: localStorage.getItem('access_token') !== null,
      hasRefresh: localStorage.getItem('refresh_token') !== null,
      docCookieHasAccess: document.cookie.includes('abarenergy_access_token'),
      docCookieHasRefresh: document.cookie.includes('abarenergy_refresh_token'),
    }));
    expect(authStorage.hasAccess).toBe(false);
    expect(authStorage.hasRefresh).toBe(false);
    expect(authStorage.docCookieHasAccess).toBe(false);
    expect(authStorage.docCookieHasRefresh).toBe(false);

    // Verify Authorization: Bearer header is rejected (even when cookie is present)
    const bearerRejectRes = await authCtx.request.get(`${API_BASE}/users/me/`, {
      headers: { Authorization: 'Bearer fake-extracted-jwt' },
    });
    expect(bearerRejectRes.status()).toBe(401);

    // Verify CSRF failure without X-CSRFToken and with invalid X-CSRFToken
    const csrfMissingRes = await authCtx.request.patch(`${API_BASE}/users/me/`, {
      data: { full_name: 'Missing CSRF' },
    });
    expect(csrfMissingRes.status()).toBe(403);
    const csrfInvalidRes = await authCtx.request.patch(`${API_BASE}/users/me/`, {
      data: { full_name: 'Invalid CSRF' },
      headers: { 'X-CSRFToken': 'invalid-csrf-token' },
    });
    expect(csrfInvalidRes.status()).toBe(403);

    // Cookie Refresh with valid CSRF
    const csrf2 = (await (await authCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const refreshRes = await authCtx.request.post(`${API_BASE}/auth/refresh/`, {
      data: {},
      headers: { 'X-CSRFToken': csrf2 },
    });
    expect(refreshRes.status()).toBe(200);
    const refreshJson = await refreshRes.json();
    expect(refreshJson.access).toBeUndefined();
    expect(refreshJson.refresh).toBeUndefined();

    // Logout with valid CSRF -> /users/me/ returns 401
    const logoutRes = await authCtx.request.post(`${API_BASE}/auth/logout/`, {
      data: {},
      headers: { 'X-CSRFToken': csrf2 },
    });
    expect(logoutRes.status()).toBe(200);
    const afterLogoutMe = await authCtx.request.get(`${API_BASE}/users/me/`);
    expect(afterLogoutMe.status()).toBe(401);

    // Re-login and delete test user cleanly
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

    evidenceLog.checks = {
      anonStorage,
      anonCookieHttpOnly: anonCookieMeta?.httpOnly,
      anonIsolationCardStatus: anonBStolenCard.status(),
      browserJwtProbe,
      registerHasNoRawJwt: regJson.access === undefined && regJson.refresh === undefined,
      loginHasNoRawJwt: loginJson.access === undefined && loginJson.refresh === undefined,
      authStorage,
      bearerRejectStatus: bearerRejectRes.status(),
      csrfMissingStatus: csrfMissingRes.status(),
      csrfInvalidStatus: csrfInvalidRes.status(),
      refreshStatus: refreshRes.status(),
      refreshHasNoRawJwt: refreshJson.access === undefined && refreshJson.refresh === undefined,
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
