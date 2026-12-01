# Playwright E2E Remediation (`FIND-AUDIT-04`) — Phase 18.4.2.2.2.2

## 1. Remediation Implemented
- **Frontend Profile Password Change UI (`abr-energy-frontend/src/app/[locale]/dashboard/profile/page.tsx`):** Added a Change Password form wired to `useChangePassword()` -> `authApi.changePassword()` -> `useAuthStore.getState().clearAuth()` -> `router.push('/login')`.
- **Playwright Spec (`abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts`):**
  - Replaced raw `fetch()` password change with real UI interaction on `/fa/dashboard/profile` (`[data-testid="old-password-input"]`, `[data-testid="new-password-input"]`, `[data-testid="change-password-submit"]`).
  - Added independent `userBCtx` BrowserContext alongside `userACtx` and `stolenACtx` to verify User B's `/users/me/` (`200`) and `/auth/refresh/` (`200`) remain unaffected after User A changes password.
  - Added browser-level assertions for CSRF secret rotation (`csrftoken` cookie value changes on register and login; old CSRF token rejected with `403` on `/auth/logout/`).
  - Verified `abarenergy_access_token` and `abarenergy_refresh_token` have `httpOnly: true` in BrowserContext cookies, no JWTs in `localStorage`/`document.cookie`, and no raw JWTs in JSON responses.
  - Added explicit `await expect(pageA).toHaveURL(...)` waits before capturing screenshots (`e2e-login-page.png`, `e2e-login-dashboard.png`, `e2e-post-password-change-unauthenticated.png`, `e2e-post-reauth-dashboard.png`, `e2e-post-reauth-calculator-card.png`).
  - Verified `/fa/forgot-password` renders `[data-testid="password-reset-unavailable"]`.

## 2. Isolated Execution Proof
- PostgreSQL DB: `abrenv_e2e_test` on port `5432` (`evidence/postgres-isolation-proof.txt`).
- Isolated Next.js (`localhost:3001`) and isolated Django (`127.0.0.1:8001`).
- Result: `1 passed (10.0s)`, `EXIT_CODE=0` (`evidence/playwright-e2e.log`).
