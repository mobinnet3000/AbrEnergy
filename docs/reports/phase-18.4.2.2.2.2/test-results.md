# Test Results — Phase 18.4.2.2.2.2

All results and exit codes below were captured from actual command executions in `docs/reports/phase-18.4.2.2.2.2/evidence/`.

| Suite | Raw Evidence File | Result | Exit Code |
| --- | --- | --- | --- |
| Targeted Backend Security Tests | `evidence/targeted-security-tests.log` | `29 passed in 2.78s` | `0` |
| Full Backend Pytest (`config.settings.test`, PostgreSQL) | `evidence/backend-full-pytest.log` | `529 passed in 37.39s` | `0` |
| Frontend Vitest | `evidence/frontend-vitest.log` | `Test Files 117 passed (117)`, `Tests 839 passed (839)` | `0` |
| TypeScript (`tsc --noEmit`) | `evidence/frontend-tsc.log` | Clean (0 errors) | `0` |
| ESLint (`npm run lint`) | `evidence/frontend-lint.log` | `53 problems (0 errors, 53 warnings)` | `0` |
| Next.js Production Build (`npm run build`) | `evidence/frontend-next-build.log` | Compiled & built cleanly | `0` |
| Isolated Playwright E2E (`localhost:3001` / `127.0.0.1:8001` / `abrenv_e2e_test`) | `evidence/playwright-e2e.log` | `1 passed (10.0s)` | `0` |
