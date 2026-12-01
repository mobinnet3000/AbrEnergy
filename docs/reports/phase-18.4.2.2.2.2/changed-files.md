# Changed Files — Phase 18.4.2.2.2.2

## Backend
- `AbrEnergy/apps/users/api/v1/views/auth.py` — Added `rotate_token(request)` on successful `RegisterView.create` and `CustomTokenObtainPairView.post`; updated `password_reset_request` stub to return `501 Not Implemented` (`code: "not_implemented"`).
- `AbrEnergy/apps/users/api/v1/serializers/auth.py` — Enforced Django `AUTH_PASSWORD_VALIDATORS` via `validate_password()` in `RegisterSerializer.validate()` and `ChangePasswordSerializer.validate_new_password()`.
- `AbrEnergy/apps/users/tests/test_phase18_4_2_2_2_auth_hardening.py` — Added CSRF secret rotation tests, failed-login CSRF invariance test, password validator negative tests for register and change-password, wrong old-password test, and 501 password-reset stub test; updated post-login CSRF fetches.
- `AbrEnergy/apps/users/tests/test_phase18_4_2_2_auth_security.py` — Updated 3 pre-existing tests to fetch the rotated post-login CSRF token.
- `AbrEnergy/apps/calculator/tests/test_phase18_3_security_privacy_env.py` — Updated 1 pre-existing test to fetch the rotated post-login CSRF token.
- `AbrEnergy/apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py` — Updated 1 pre-existing test to fetch the rotated post-login CSRF token.
- `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py` — Updated 1 pre-existing test to fetch the rotated post-login CSRF token.

## Frontend
- `abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx` — Replaced active `/forgot-password` link with non-interactive unavailable indicator.
- `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx` — Removed misleading email form and fake success state; replaced with honest unavailable notice (`data-testid="password-reset-unavailable"`).
- `abr-energy-frontend/src/app/[locale]/dashboard/profile/page.tsx` — Added Change Password card wired to `useChangePassword()` -> `authApi.changePassword()`.
- `abr-energy-frontend/locales/fa.json`, `en.json`, `ar.json` — Added `forgot_unavailable_*`, `back_to_login`, and `dashboard.change_password*` keys.
- `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts` — Completed E2E with real UI password change, User A/B independent contexts, CSRF secret rotation checks, HttpOnly checks, and navigation-awaited screenshots.
- `abr-energy-frontend/e2e/playwright.phase18.4.2.2.2.config.ts` — Updated HTML report output folder to `docs/reports/phase-18.4.2.2.2.2/evidence/playwright-report`.

## Reports & Evidence
- `docs/reports/phase-18.4.2.2.2.2/` (10 markdown reports + `evidence/` directory).
