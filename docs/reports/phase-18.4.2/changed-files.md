# Phase 18.4.2 — Changed Files & Legacy Cleanup Inventory

## 1. Modified Source & Test Files
- `AbrEnergy/apps/users/api/v1/views/auth.py` — Removed raw `access`/`refresh`/`tokens` from browser `RegisterView`, `CustomTokenObtainPairView`, and cookie-mode `CookieTokenRefreshView` JSON responses; added explicit non-browser `BearerTokenObtainPairView` and `BearerTokenRefreshView`.
- `AbrEnergy/apps/users/api/v1/urls/auth_urls.py` — Added `token/` and `token/refresh/` routes for non-browser Bearer clients.
- `AbrEnergy/config/settings/base.py` — Removed legacy `"x-session-id"` from `CORS_ALLOW_HEADERS` (AUD-03).
- `AbrEnergy/apps/calculator/gamification.py` — Updated stale docstring from `X-Session-ID` to `server-issued HttpOnly AnonymousSession` (AUD-04).
- `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py` — Updated `test_account_deletion_post_checks_and_last_super_admin_guard` to obtain Bearer tokens from `users-auth:token-obtain`.
- `AbrEnergy/apps/users/tests/test_auth_phase1.py` — Updated `test_login` to assert browser `/auth/login/` omits raw JWTs and issues cookies while `/auth/token/` returns Bearer tokens.
- `AbrEnergy/apps/users/tests/test_phase12_35_functional_security_audit.py` — Updated Bearer token-issuance test calls to `/api/v1/auth/token/`.
- `abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx` — Updated `onSubmit` to call `setAuth(user)` without reading `access`/`refresh` from JSON.
- `abr-energy-frontend/src/app/[locale]/(auth)/register/page.tsx` — Updated `onSubmit` to call `setAuth(res.data.user)` without reading `tokens` from JSON.
- `abr-energy-frontend/src/api/index.ts` — Made `refresh` parameter optional in `authApi.logout`.

## 2. New Test & E2E Files
- `AbrEnergy/apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py` — Tests for AUD-05 (browser no-JWT, cookies, CSRF, Bearer compatibility, no raw tokens in logs), AUD-01 (ContactRequest/ProjectInquiry preservation + ActivityLog anonymization), and AUD-02 (full 4-way ownership isolation matrix + admin achievement RBAC + public card).
- `abr-energy-frontend/e2e/playwright.phase18.4.2.config.ts` — Isolated Playwright config targeting `http://localhost:3001` and `docs/reports/phase-18.4.2/evidence/playwright-report`.
- `abr-energy-frontend/e2e/phase-18-4-2-security-e2e.spec.ts` — 12-scenario isolated E2E suite.

## 3. Legacy `X-Session-ID` Reference Audit (AUD-03 / AUD-04)
- Active CORS header `"x-session-id"` removed from `base.py`.
- Stale docstring updated in `gamification.py`.
- Remaining references in `AbrEnergy/apps/calculator/session.py`, `test_phase18_3_security_privacy_env.py`, `test_phase18_4_security_auth_audit.py`, `test_phase18_energy_card_gamification.py`, and historical `docs/reports/` are legitimate negative-security-test assertions and historical records, preserved intentionally.
