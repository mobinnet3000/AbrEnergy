import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';

const EVIDENCE_DIR = path.resolve(__dirname, '../../docs/reports/phase-18.4.2.2.2.2/evidence');
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001/api/v1';

test.describe('Phase 18.4.2.2.2.2: CSRF Rotation, Password Policy & Multi-User Auth E2E', () => {
  test('CSRF rotation on login/register, HttpOnly cookies, UI password change via authApi, and User A/B isolation', async ({
    browser,
  }) => {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    const evidenceLog: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      apiBase: API_BASE,
      checks: {},
    };

    const ts = Date.now();
    const userAEmail = `e2e_usera_${ts}@abarenergy.test`;
    const userBEmail = `e2e_userb_${ts}@abarenergy.test`;
    const initialPassword = 'StrongPassword123!';
    const updatedPassword = 'NewStrongPassword456!';

    // 1. Register CSRF Enforcement & Secret Rotation (User A)
    const regCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const regNoCsrf = await regCtx.request.post(`${API_BASE}/auth/register/`, {
      data: {
        email: `nocsrf_${userAEmail}`,
        password: initialPassword,
        password_confirm: initialPassword,
        full_name: 'No CSRF User',
      },
    });
    expect(regNoCsrf.status()).toBe(403);

    const csrfRes1 = await regCtx.request.get(`${API_BASE}/auth/csrf/`);
    expect(csrfRes1.status()).toBe(200);
    const csrfPreReg = (await csrfRes1.json()).csrfToken as string;
    const regPreCookie = (await regCtx.cookies()).find((c) => c.name === 'csrftoken')?.value;

    const regValid = await regCtx.request.post(`${API_BASE}/auth/register/`, {
      data: {
        email: userAEmail,
        password: initialPassword,
        password_confirm: initialPassword,
        full_name: 'E2E User A',
      },
      headers: { 'X-CSRFToken': csrfPreReg },
    });
    expect(regValid.status()).toBe(201);
    const regText = await regValid.text();
    expect(regText).not.toContain('eyJ');
    const regJson = JSON.parse(regText);
    expect(regJson.access).toBeUndefined();
    expect(regJson.refresh).toBeUndefined();

    // Verify CSRF secret rotated on registration & old CSRF token is rejected
    const regPostCookie = (await regCtx.cookies()).find((c) => c.name === 'csrftoken')?.value;
    expect(regPostCookie).toBeTruthy();
    expect(regPostCookie).not.toBe(regPreCookie);

    const logoutOldCsrfReg = await regCtx.request.post(`${API_BASE}/auth/logout/`, {
      data: {},
      headers: { 'X-CSRFToken': csrfPreReg },
    });
    expect(logoutOldCsrfReg.status()).toBe(403);

    const csrfAfterReg = (await (await regCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const logoutNewCsrfReg = await regCtx.request.post(`${API_BASE}/auth/logout/`, {
      data: {},
      headers: { 'X-CSRFToken': csrfAfterReg },
    });
    expect(logoutNewCsrfReg.status()).toBe(200);
    await regCtx.close();

    // 2. Login CSRF Enforcement & Rotation + UI Login (User A)
    const userACtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const loginNoCsrf = await userACtx.request.post(`${API_BASE}/auth/login/`, {
      data: { email: userAEmail, password: initialPassword },
    });
    expect(loginNoCsrf.status()).toBe(403);
    const loginNoCsrfCookies = await userACtx.cookies();
    expect(loginNoCsrfCookies.some((c) => c.name === 'abarenergy_access_token')).toBe(false);
    expect(loginNoCsrfCookies.some((c) => c.name === 'abarenergy_refresh_token')).toBe(false);

    // Verify forgot-password page honestly reports unavailable
    const pageA = await userACtx.newPage();
    await pageA.goto('/fa/forgot-password', { waitUntil: 'networkidle' });
    await expect(pageA.getByTestId('password-reset-unavailable')).toBeVisible();

    await pageA.goto('/fa/login', { waitUntil: 'networkidle' });
    await expect(pageA).toHaveURL(/\/fa\/login/);
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-login-page.png'), fullPage: false });

    await pageA.locator('input[type="email"]').fill(userAEmail);
    await pageA.locator('input[type="password"]').fill(initialPassword);
    const loginPromise = pageA.waitForResponse(
      (res) => res.url().includes('/api/v1/auth/login/') && res.request().method() === 'POST',
    );
    await pageA.locator('button[type="submit"]').click();
    const uiLoginRes = await loginPromise;
    expect(uiLoginRes.status()).toBe(200);
    const uiLoginJson = await uiLoginRes.json();
    expect(uiLoginJson.access).toBeUndefined();
    expect(uiLoginJson.refresh).toBeUndefined();

    // Wait for real client-side navigation to dashboard before capturing screenshot
    await expect(pageA).toHaveURL(/\/fa\/dashboard/);
    await pageA.waitForLoadState('networkidle');
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-login-dashboard.png'), fullPage: false });

    // Verify HttpOnly cookies & NO raw JWT in browser JS
    const cookiesPostLogin = await userACtx.cookies();
    const accessCookie = cookiesPostLogin.find((c) => c.name === 'abarenergy_access_token');
    const refreshCookie = cookiesPostLogin.find((c) => c.name === 'abarenergy_refresh_token');
    expect(accessCookie?.httpOnly).toBe(true);
    expect(refreshCookie?.httpOnly).toBe(true);

    const jsExposure = await pageA.evaluate(() => ({
      hasAccessLS: localStorage.getItem('access_token') !== null,
      hasRefreshLS: localStorage.getItem('refresh_token') !== null,
      hasAccessDocCookie: document.cookie.includes('abarenergy_access_token'),
      hasRefreshDocCookie: document.cookie.includes('abarenergy_refresh_token'),
    }));
    expect(jsExposure.hasAccessLS).toBe(false);
    expect(jsExposure.hasRefreshLS).toBe(false);
    expect(jsExposure.hasAccessDocCookie).toBe(false);
    expect(jsExposure.hasRefreshDocCookie).toBe(false);

    // 3. Create secondary "stolen" context for User A AND independent Context B for User B
    const stolenACtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const stolenCsrfPre = (await (await stolenACtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const stolenSecretPre = (await stolenACtx.cookies()).find((c) => c.name === 'csrftoken')?.value;
    const stolenLogin = await stolenACtx.request.post(`${API_BASE}/auth/login/`, {
      data: { email: userAEmail, password: initialPassword },
      headers: { 'X-CSRFToken': stolenCsrfPre },
    });
    expect(stolenLogin.status()).toBe(200);
    const stolenSecretPost = (await stolenACtx.cookies()).find((c) => c.name === 'csrftoken')?.value;
    expect(stolenSecretPost).not.toBe(stolenSecretPre);
    expect((await stolenACtx.request.get(`${API_BASE}/users/me/`)).status()).toBe(200);

    const userBCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    const userBCsrf = (await (await userBCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const userBReg = await userBCtx.request.post(`${API_BASE}/auth/register/`, {
      data: {
        email: userBEmail,
        password: initialPassword,
        password_confirm: initialPassword,
        full_name: 'E2E User B',
      },
      headers: { 'X-CSRFToken': userBCsrf },
    });
    expect(userBReg.status()).toBe(201);
    expect((await userBCtx.request.get(`${API_BASE}/users/me/`)).status()).toBe(200);

    // 4. User A changes password via REAL frontend UI (/fa/dashboard/profile -> authApi.changePassword)
    await pageA.goto('/fa/dashboard/profile', { waitUntil: 'networkidle' });
    await pageA.getByTestId('old-password-input').fill(initialPassword);
    await pageA.getByTestId('new-password-input').fill(updatedPassword);
    const cpPromise = pageA.waitForResponse(
      (res) => res.url().includes('/api/v1/auth/password-change/') && res.request().method() === 'POST',
    );
    await pageA.getByTestId('change-password-submit').click();
    const cpRes = await cpPromise;
    expect(cpRes.status()).toBe(200);

    // Frontend clearAuth() + router.push('/login') redirects User A to /fa/login
    await expect(pageA).toHaveURL(/\/fa\/login/);
    await pageA.waitForLoadState('networkidle');
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-post-password-change-unauthenticated.png'), fullPage: false });

    // Stolen/secondary User A session's access & refresh tokens MUST fail with 401
    const stolenMeAfter = await stolenACtx.request.get(`${API_BASE}/users/me/`);
    expect(stolenMeAfter.status()).toBe(401);
    const stolenCsrf2 = (await (await stolenACtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const stolenRefreshAfter = await stolenACtx.request.post(`${API_BASE}/auth/refresh/`, {
      data: {},
      headers: { 'X-CSRFToken': stolenCsrf2 },
    });
    expect(stolenRefreshAfter.status()).toBe(401);
    await stolenACtx.close();

    // User B remains completely unaffected: protected API and refresh both return 200
    const userBMeAfter = await userBCtx.request.get(`${API_BASE}/users/me/`);
    expect(userBMeAfter.status()).toBe(200);
    const userBCsrfAfter = (await (await userBCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const userBRefreshAfter = await userBCtx.request.post(`${API_BASE}/auth/refresh/`, {
      data: {},
      headers: { 'X-CSRFToken': userBCsrfAfter },
    });
    expect(userBRefreshAfter.status()).toBe(200);

    // Clean up User B
    const userBCsrfDel = (await (await userBCtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    expect(
      (
        await userBCtx.request.delete(`${API_BASE}/users/me/`, {
          data: { password: initialPassword },
          headers: { 'X-CSRFToken': userBCsrfDel },
        })
      ).status(),
    ).toBe(200);
    await userBCtx.close();

    // Old password login for User A must fail
    const oldPwLoginCsrf = (await (await userACtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const oldPwLogin = await userACtx.request.post(`${API_BASE}/auth/login/`, {
      data: { email: userAEmail, password: initialPassword },
      headers: { 'X-CSRFToken': oldPwLoginCsrf },
    });
    expect(oldPwLogin.status()).toBe(401);

    // 5. User A re-authenticates with new password via UI -> dashboard -> calculator & energy card
    await pageA.locator('input[type="email"]').fill(userAEmail);
    await pageA.locator('input[type="password"]').fill(updatedPassword);
    const reloginPromise = pageA.waitForResponse(
      (res) => res.url().includes('/api/v1/auth/login/') && res.request().method() === 'POST',
    );
    await pageA.locator('button[type="submit"]').click();
    expect((await reloginPromise).status()).toBe(200);
    await expect(pageA).toHaveURL(/\/fa\/dashboard/);
    await pageA.waitForLoadState('networkidle');
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-post-reauth-dashboard.png'), fullPage: false });

    await pageA.goto('/fa/calculator', { waitUntil: 'networkidle' });
    const calcPromise = pageA.waitForResponse(
      (res) => res.url().includes('/api/v1/calculator/calculate/') && res.request().method() === 'POST',
    );
    await pageA.getByRole('button', { name: /محاسبه|Calculate/i }).click();
    const calcRes = await calcPromise;
    expect(calcRes.status()).toBe(200);

    const openCardBtn = pageA.getByTestId('open-energy-card-btn');
    await expect(openCardBtn).toBeVisible();
    const cardPromise = pageA.waitForResponse(
      (res) => res.url().endsWith('/api/v1/calculator/cards/') && res.request().method() === 'POST',
    );
    await openCardBtn.click();
    expect([200, 201]).toContain((await cardPromise).status());
    await pageA.screenshot({ path: path.join(EVIDENCE_DIR, 'e2e-post-reauth-calculator-card.png'), fullPage: false });

    // Clean up User A
    const delCsrf = (await (await userACtx.request.get(`${API_BASE}/auth/csrf/`)).json()).csrfToken as string;
    const delRes = await userACtx.request.delete(`${API_BASE}/users/me/`, {
      data: { password: updatedPassword },
      headers: { 'X-CSRFToken': delCsrf },
    });
    expect(delRes.status()).toBe(200);

    evidenceLog.checks = {
      csrfBootstrapStatus: csrfRes1.status(),
      registerNoCsrfStatus: regNoCsrf.status(),
      registerValidCsrfStatus: regValid.status(),
      registerCsrfSecretRotated: regPostCookie !== regPreCookie,
      registerOldCsrfRejectedStatus: logoutOldCsrfReg.status(),
      loginNoCsrfStatus: loginNoCsrf.status(),
      uiLoginStatus: uiLoginRes.status(),
      loginCsrfSecretRotated: stolenSecretPost !== stolenSecretPre,
      accessCookieHttpOnly: accessCookie?.httpOnly,
      refreshCookieHttpOnly: refreshCookie?.httpOnly,
      jsExposure,
      passwordChangeUiStatus: cpRes.status(),
      stolenAccessAfterPwChangeStatus: stolenMeAfter.status(),
      stolenRefreshAfterPwChangeStatus: stolenRefreshAfter.status(),
      userBMeAfterUserAPwChangeStatus: userBMeAfter.status(),
      userBRefreshAfterUserAPwChangeStatus: userBRefreshAfter.status(),
      oldPasswordLoginStatus: oldPwLogin.status(),
      postReauthCalcStatus: calcRes.status(),
      accountDeletionStatus: delRes.status(),
    };
    fs.writeFileSync(
      path.join(EVIDENCE_DIR, 'e2e-sanitized-evidence.json'),
      JSON.stringify(evidenceLog, null, 2),
      'utf-8',
    );
    await userACtx.close();
  });
});
