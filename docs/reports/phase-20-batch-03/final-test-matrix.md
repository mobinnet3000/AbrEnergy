# Final Test Matrix — Batch 03 (Phases 20.7 – 20.9)

| Layer | Suite / Command | Scope | Result | Counts | Exit Code | Evidence Log |
|---|---|---|---|---|---|---|
| Backend | `python -m pytest -q` | All Django apps (`articles`, `calculator`, `core`, `homepage`, `media_manager`, `products`, `projects`, `services`, `users`) | **PASS** | 652 passed, 0 failed, 0 skipped | `0` | `docs/reports/phase-20.9/evidence/pytest-full.log` |
| Frontend | `npx tsc --noEmit` | Full TypeScript type check | **PASS** | 0 errors | `0` | `docs/reports/phase-20.9/evidence/frontend-tsc.log` |
| Frontend | `npx vitest run` | All unit & component tests | **PASS** | 123 files, 875 passed, 0 failed, 0 skipped | `0` | `docs/reports/phase-20.9/evidence/frontend-vitest.log` |
| Frontend | `npm run lint` | ESLint across `abr-energy-frontend` | **PASS** | 0 errors, 53 warnings | `0` | `docs/reports/phase-20.9/evidence/frontend-eslint.log` |
| Frontend | `npm run build` | Next.js 15 production build | **PASS** | Compiled & built | `0` | `docs/reports/phase-20.9/evidence/frontend-build.log` |
| E2E Browser | Playwright | Live calculator/admin E2E | **NOT RUN** | Environmental blocker (no live test-DB server; RG-02 pending migrations) | N/A | — |
| Docker/Linux | `Get-Command docker` | `RG-01` Linux container smoke test | **BLOCKED** | `docker` not installed on Windows host | `1` | — |
