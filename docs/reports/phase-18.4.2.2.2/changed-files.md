# Phase 18.4.2.2.2 — Changed Files

## Backend Files Modified / Added
- `AbrEnergy/apps/users/models.py` — Added `User.token_version` (`PositiveIntegerField(default=1)`).
- `AbrEnergy/apps/users/migrations/0003_user_token_version.py` — Migration adding `token_version` to `users_user`.
- `AbrEnergy/apps/users/authentication.py` — Added `is_token_version_valid()`, `revoke_all_user_tokens()`, and `token_version` validation in `CookieJWTAuthentication.authenticate()`.
- `AbrEnergy/apps/users/api/v1/serializers/auth.py` — Embedded `token_version` claim in `CustomTokenObtainPairSerializer.get_token()`.
- `AbrEnergy/apps/users/api/v1/views/auth.py` — Added `enforce_csrf(request)` and `_cleanup_pre_auth_sessions()` to `CustomTokenObtainPairView.post()` and `RegisterView.create()`; used `CustomTokenObtainPairSerializer.get_token()` in `RegisterView`; added `@authentication_classes([])` to `csrf_token_view`; added `select_for_update()` + `is_token_version_valid()` concurrency guard to `CookieTokenRefreshView.post()`; updated `ChangePasswordView` (`POST` support, atomic `token_version` increment, `revoke_all_user_tokens(user)`, `ActivityLog`, `_clear_auth_cookies(response)`).
- `AbrEnergy/apps/users/privacy.py` — Reused `revoke_all_user_tokens(user)` helper.
- `AbrEnergy/apps/users/tests/test_phase18_4_2_2_2_auth_hardening.py` — Added 11 HTTP-level & concurrency security tests.

## Frontend Files Modified / Added
- `abr-energy-frontend/src/stores/auth-store.ts` — Added `clearAuth()` action.
- `abr-energy-frontend/src/api/index.ts` — Updated `authApi.changePassword` to call `useAuthStore.getState().clearAuth()` after password change.
- `abr-energy-frontend/src/stores/auth-store.test.ts` — Added 2 unit tests for `clearAuth()` and `authApi.changePassword`.
- `abr-energy-frontend/e2e/playwright.phase18.4.2.2.2.config.ts` — Isolated Playwright config (port 3001).
- `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts` — Isolated browser E2E security suite.

## Reports & Evidence
- `docs/reports/phase-18.4.2.2.2/` (12 mandatory markdown reports + `evidence/` directory).
