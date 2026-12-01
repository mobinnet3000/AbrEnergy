# Regression & Test Evidence Audit (Phase 18.4.2.2.2.1)

All numbers and exit codes below were read directly from the raw log files in `docs/reports/phase-18.4.2.2.2.1/evidence/` (copied from `docs/reports/phase-18.4.2.2.2/evidence/`).

## 1. Raw Log Verification

| Suite | Raw Evidence File | Observed Result | Exit Code |
| --- | --- | --- | --- |
| Targeted Backend Security Tests | `evidence/targeted-security-tests.log` | `21 passed in 2.39s` (`config.settings.test`, pytest 8.4.2, Django 5.2.16) | `0` |
| Full Backend Pytest | `evidence/backend-full-pytest.log` | `521 passed in 19.01s` (`testpaths: apps/`, `config.settings.test`) | `0` |
| Frontend Vitest | `evidence/frontend-vitest.log` | `Test Files 117 passed (117)`, `Tests 839 passed (839)`, Duration `50.93s` | `0` |
| TypeScript (`tsc --noEmit`) | `evidence/frontend-tsc.log` | Clean | `0` |
| ESLint | `evidence/frontend-lint.log` | `53 problems (0 errors, 53 warnings)` | `0` |
| Next.js Production Build | `evidence/frontend-next-build.log` | Compiled in `9.0s`, production build succeeded | `0` |
| Isolated Playwright E2E | `evidence/playwright-e2e.log` | `1 passed (8.7s)` on `localhost:3001` against `abrenv_e2e_test` | `0` |

## 2. Qualitative Test & Coverage Audit

| Question | Assessment | Details |
| --- | --- | --- |
| Do new tests reproduce security failures? | **Partial** | CSRF rejection (403), session fixation revocation, token version invalidation, and concurrent refresh vs password-change are tested. However, **CSRF token rotation** on login/register and **password policy validation** on password-change/register are NOT tested (and both fail in code). |
| Real HTTP vs Mock? | **Both** | Backend `APIClient(enforce_csrf_checks=True)` exercises full Django/DRF middleware & views; Playwright exercises real Chromium + Next.js + Django ASGI/WSGI on `localhost:3001`/`8001`. Vitest `auth-store.test.ts` mocks `@/api/axios`. |
| Negative tests present? | **Yes** | Missing/invalid CSRF (403), old access/refresh after password change (401), old password login (401), anonymous session isolation (403/404). |
| Tests isolated from main DB? | **Yes** | `pytest.ini` uses `config.settings.test` (`abrenv_test`); Playwright used `abrenv_e2e_test` (`postgres-isolation-proof.txt`). |
| Concurrency tests truly concurrent? | **Yes** | `test_22_concurrent_refresh_and_password_change_cannot_survive` uses `ThreadPoolExecutor(max_workers=2)` with `close_old_connections()` against PostgreSQL (`abrenv_test`), exercising `select_for_update()`. |
| Prior tests still valid? | **Yes** | `backend-full-pytest.log` (521 passed) and `frontend-vitest.log` (839 passed) pass with exit code 0. |
