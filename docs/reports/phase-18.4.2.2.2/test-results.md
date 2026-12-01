# Phase 18.4.2.2.2 — Test Results Summary

| Suite | Passed | Failed | Skipped | Exit Code | Log File |
|---|---|---|---|---|---|
| Targeted Security Tests (`test_phase18_4_2_2_2_auth_hardening.py` + `test_phase18_4_2_2_auth_security.py`) | 21 | 0 | 0 | `0` | [targeted-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/targeted-security-tests.log) |
| Full Backend Suite (`pytest`) | 521 | 0 | 0 | `0` | [backend-full-pytest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/backend-full-pytest.log) |
| Frontend Unit & Component Suite (`vitest`) | 839 (117 files) | 0 | 0 | `0` | [frontend-vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/frontend-vitest.log) |
| TypeScript (`tsc --noEmit`) | Pass | 0 errors | — | `0` | [frontend-tsc.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/frontend-tsc.log) |
| ESLint (`npm run lint`) | Pass | 0 errors | — | `0` | [frontend-lint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/frontend-lint.log) |
| Next.js Production Build (`npm run build`) | Pass | 0 | — | `0` | [frontend-next-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/frontend-next-build.log) |
| Isolated Playwright Security E2E (`playwright`) | 1 (full suite) | 0 | 0 | `0` | [playwright-e2e.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/playwright-e2e.log) |

## Evidence Artifacts
- [e2e-sanitized-evidence.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/e2e-sanitized-evidence.json)
- [postgres-isolation-proof.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/postgres-isolation-proof.txt)
- [playwright-report/index.html](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.2.2/evidence/playwright-report/index.html)
- Screenshots: `e2e-login-dashboard.png`, `e2e-post-password-change-unauthenticated.png`, `e2e-post-reauth-calculator-card.png`
