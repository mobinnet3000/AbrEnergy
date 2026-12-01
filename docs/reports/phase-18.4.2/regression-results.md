# Phase 18.4.2 — Regression Gates & Engineering Constants Verification

## 1. Gate Execution Summary

| Gate | Command | Scope / Result | Exit Code | Log |
|---|---|---|---|---|
| **Targeted Security, Auth, Deletion & Isolation** | `pytest apps/calculator/tests/test_phase18_4_2_hardening_and_isolation.py apps/calculator/tests/test_phase18_4_security_auth_audit.py apps/users/tests/test_auth_phase1.py apps/users/tests/test_phase12_35_functional_security_audit.py -v --tb=short` | **36 passed** | `0` | [targeted-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/targeted-security-tests.log) |
| **Full Backend Pytest** | `pytest -v --tb=short` | **500 passed** | `0` | [backend-full-pytest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/backend-full-pytest.log) |
| **Frontend Vitest** | `npx vitest run` | **117 test files, 837 passed** | `0` | [frontend-vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/frontend-vitest.log) |
| **TypeScript Check** | `npx tsc --noEmit` | **0 errors** | `0` | [frontend-tsc.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/frontend-tsc.log) |
| **ESLint** | `npm run lint` | **0 errors** (53 pre-existing warnings) | `0` | [frontend-lint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/frontend-lint.log) |
| **Next.js Production Build** | `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1 npm run build` | **Succeeded** | `0` | [frontend-next-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/frontend-next-build.log) |
| **Isolated Playwright E2E** | `npx playwright test -c e2e/playwright.phase18.4.2.config.ts` | **1 passed (all 12 scenarios)** | `0` | [playwright-e2e.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2/evidence/playwright-e2e.log) |

## 2. Preserved Regression Coverage
All prior functional and engineering suites passed inside the 500-test full backend run and 837-test frontend Vitest run:
- Catalog appliances, custom appliances, and mixed appliances (`test_phase17_1_server_authoritative.py`, `test_phase17_catalog_builder.py`, `test_phase15_load_builder.py`).
- Server-authoritative calculation, Calculation History, and PDF export (`test_phase17_1_server_authoritative.py`, `test_engineering_calculator.py`).
- 620W and 550W solar panels (`test_phase16_solar_sizing.py`).
- Energy Card, Gamification, PSH dataset, and Environmental `UNAVAILABLE` state (`test_phase18_energy_card_gamification.py`, `test_phase18_3_security_privacy_env.py`).
- Engineering constants `0.76` (system efficiency / derating) and `1.25` (safety factor) remain unchanged in `AbrEnergy/apps/calculator/calculator.py` and verified by `TestEngineeringCalculator`.
