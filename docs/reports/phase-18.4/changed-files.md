# Phase 18.4 — Changed Files

## Backend (`AbrEnergy/`)
- `AbrEnergy/apps/calculator/models.py` — Added `AnonymousSession` model (`token_hash`, `expires_at`, `is_revoked`, `revoked_at`, `rotated_at`).
- `AbrEnergy/apps/calculator/migrations/0010_anonymoussession.py` — Schema migration for `AnonymousSession`.
- `AbrEnergy/apps/calculator/session.py` — Replaced client-trusted `X-Session-ID` with server-side `AnonymousSession` + Django-signed `HttpOnly` cookie (`abarenergy_anon_session`), CSRF enforcement on unsafe anonymous cookie requests, rotation/revocation helpers, and strict authenticated/anonymous ownership separation.
- `AbrEnergy/apps/calculator/api/v1/views/calculator.py` — Updated `solar_calculate` and `off_grid_calculate` to issue/use `AnonymousSession` + signed `HttpOnly` cookie for anonymous users and `session_id=None` for authenticated users.
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py` — Removed `SESSION_ID_REGEX` usage and ensured authenticated users never inherit or mutate anonymous `session_id` gamification.
- `AbrEnergy/apps/users/api/v1/views/auth.py` — Added `AUTH_COOKIE_DOMAIN` support in `_set_auth_cookies` / `_clear_auth_cookies`, cleared `abarenergy_anon_session` on `DELETE /api/v1/users/me/`, and normalized blank `phone_number` to `None` in `RegisterView.create`.
- `AbrEnergy/apps/users/privacy.py` — Explicitly blacklisted user `OutstandingToken` records in `delete_user_account_and_anonymize`.
- `AbrEnergy/config/settings/base.py` — Added `CSRF_COOKIE_DOMAIN`, `SESSION_COOKIE_DOMAIN`, `AUTH_COOKIE_DOMAIN`, and `ANON_SESSION_TTL_DAYS`.

## Backend Tests (`AbrEnergy/apps/calculator/tests/`)
- `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py` — New Phase 18.4 security, cookie auth/CSRF matrix, ownership isolation, account deletion rollback, rate limit, and PostgreSQL concurrency suite.
- `AbrEnergy/apps/calculator/tests/test_phase17_1_server_authoritative.py` — Updated PDF ownership test to use signed `HttpOnly` cookie instead of `X-Session-ID`.
- `AbrEnergy/apps/calculator/tests/test_phase18_energy_card_gamification.py` — Updated anonymous session tests to use signed `HttpOnly` cookie and verify `X-Session-ID` is rejected.
- `AbrEnergy/apps/calculator/tests/test_phase18_3_security_privacy_env.py` — Updated anonymous PDF/PNG tests to use signed `HttpOnly` cookie.

## Frontend (`abr-energy-frontend/`)
- `abr-energy-frontend/src/api/axios.ts` — Removed `abarenergy_session_id` generation and `X-Session-ID` header; cleans up legacy `abarenergy_session_id` from `localStorage`; added `/auth/logout` to `isAuthEndpoint`; guarded login redirect loop.
- `abr-energy-frontend/src/stores/auth-store.ts` — Added lazy `clearCsrfCache()` on `setAuth`, `setTokens`, and `logout`.
- `abr-energy-frontend/e2e/playwright.phase18.4.config.ts` — Playwright E2E configuration with HTML report output.
- `abr-energy-frontend/e2e/phase-18-4-security-e2e.spec.ts` — Phase 18.4 E2E security, isolation, cookie auth, account deletion, and `fa/en/ar/mobile` regression test.

## Documentation & Evidence (`docs/reports/phase-18.4/`)
- `final-report-fa.md`, `security-architecture.md`, `anonymous-session-migration.md`, `authentication-verification.md`, `account-deletion-audit.md`, `rate-limit-audit.md`, `regression-results.md`, `changed-files.md`, `test-results.md`, and `evidence/` artifacts.
