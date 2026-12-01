# Phase 18.4 — Test Results

| Suite | Exact Command | Pass | Fail | Skip | Exit Code | Raw Log |
|---|---|---:|---:|---:|---:|---|
| Phase 18.4 Security & PostgreSQL Concurrency | `cd AbrEnergy; python -m pytest apps/calculator/tests/test_phase18_4_security_auth_audit.py -v` | 8 | 0 | 0 | `0` | [postgres-concurrency-and-security.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/postgres-concurrency-and-security.log) |
| Full Backend Pytest Suite (PostgreSQL `abrenv_test`) | `cd AbrEnergy; python -m pytest -q` | 491 | 0 | 0 | `0` | [backend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/backend-tests.log) |
| Frontend TypeScript | `cd abr-energy-frontend; npm run typecheck` | 0 errors | 0 | 0 | `0` | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/typecheck.log) |
| Frontend Vitest | `cd abr-energy-frontend; npm run test` | 117 files / 837 tests | 0 | 0 | `0` | [frontend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/frontend-tests.log) |
| Frontend ESLint | `cd abr-energy-frontend; npm run lint` | 0 errors (54 warnings) | 0 | 0 | `0` | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/eslint.log) |
| Next.js Production Build | `cd abr-energy-frontend; npm run build` | Build succeeded | 0 | 0 | `0` | [next-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/next-build.log) |
| Playwright E2E Phase 18.4 | `cd abr-energy-frontend; npx playwright test -c e2e/playwright.phase18.4.config.ts` | 1 (full E2E flow) | 0 | 0 | `0` | [playwright-phase18.4.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4/evidence/playwright-phase18.4.log) |

## Failure & Fix Summary During Phase 18.4
1. **Vitest `login-flow.test.tsx`:** Top-level import of `resetCsrfTokenCache` in `auth-store.ts` broke tests mocking `@/api/axios` with only `{ default }`. Fixed by using a lazy dynamic import `clearCsrfCache()`.
2. **Live `POST /api/v1/auth/register/` 500 in Playwright:** `RegisterView.create` passed `phone_number=""` when omitted, colliding on `User.phone_number` (`unique=True, null=True`). Fixed by normalizing blank `phone_number` to `None`.
