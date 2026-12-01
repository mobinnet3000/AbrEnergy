# Phase 18.4.2.2 — Changed Files

All changes were made strictly within the Phase 18.4.2.2 authentication security remediation scope without discarding or modifying prior phase changes.

## Modified Backend Files
- `AbrEnergy/apps/users/authentication.py` — Hardened `CookieJWTAuthentication` to reject `Authorization: Bearer` headers (`401`), eliminate Cookie-vs-Bearer conflicts, and prevent silent fallback.
- `AbrEnergy/apps/users/api/v1/urls/auth_urls.py` — Removed `token/` (`BearerTokenObtainPairView`) and `token/refresh/` (`BearerTokenRefreshView`) routes.
- `AbrEnergy/apps/users/api/v1/views/auth.py` — Removed `BearerTokenObtainPairView` and `BearerTokenRefreshView`; hardened `CookieTokenRefreshView` and `LogoutView` to always enforce CSRF and reject JSON `refresh` tokens (`400`); added `AuthUserRateThrottle` to `ChangePasswordView` and `ProfileView`.
- `AbrEnergy/config/settings/base.py` — Removed `"Authorization"` from `CORS_EXPOSE_HEADERS`.
- `AbrEnergy/apps/users/tests/test_auth_phase1.py` — Updated legacy Bearer tests to verify cookie+CSRF flows and `/auth/token/` `404` / Bearer `401`.
- `AbrEnergy/apps/users/tests/test_phase12_35_functional_security_audit.py` — Updated legacy Bearer tests to verify cookie+CSRF lifecycle and `/auth/token/` `404`.
- `AbrEnergy/apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py` — Replaced Bearer compatibility test with negative test for removed endpoints and rejected `Authorization: Bearer` header.
- `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py` — Updated conflict matrix and account deletion post-checks to reflect disabled Bearer auth.

## New Backend Files
- `AbrEnergy/apps/users/tests/test_phase18_4_2_2_auth_security.py` — 10 comprehensive security tests covering all 14 negative requirements in Section 2.4, account deletion cookie clearing/token blacklisting, and contact/inquiry access controls.

## Modified Frontend Files
- `abr-energy-frontend/src/api/index.ts` — Removed dead `authApi.refresh` helper and `refresh` parameter from `authApi.logout`.
- `abr-energy-frontend/src/stores/auth-store.ts` — Removed dead `tokens` state and `setTokens` action.
- `abr-energy-frontend/src/types/index.ts` — Removed unused `AuthTokens` interface and `tokens` field from `LoginResponse`.
- `abr-energy-frontend/src/stores/auth-store.test.ts` — Updated store tests to match cleaned `AuthState` without `tokens`.

## New Frontend E2E Files
- `abr-energy-frontend/e2e/phase-18-4-2-2-security-e2e.spec.ts` — Isolated Playwright security E2E spec (negative browser JS JWT extraction checks + cookie/CSRF/calculator/Energy Card flows).
- `abr-energy-frontend/e2e/playwright.phase18.4.2.2.config.ts` — Playwright config for isolated port `3001` and HTML report output under `docs/reports/phase-18.4.2.2/evidence/playwright-report`.

## Reports & Evidence
- `docs/reports/phase-18.4.2.2/*` (pre-implementation findings, 12 mandatory reports, and `evidence/` directory).
