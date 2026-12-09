# Phase 21 — Evidence Index

All raw logs, audit JSONs, generated PDFs/PNGs, and Playwright screenshots are stored under `docs/reports/phase-21/evidence/`:

## 1. Logs & Audit Data
- [pytest-full.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/pytest-full.log) — Full backend `pytest` run (`653 passed, 1 warning`, exit `0`)
- [frontend-tsc.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/frontend-tsc.log) — `npx tsc --noEmit` (`0 errors`, exit `0`)
- [frontend-vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/frontend-vitest.log) — `npx vitest run` (`123 files, 875 passed`, exit `0`)
- [frontend-eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/frontend-eslint.log) — `npm run lint` (`0 errors, 53 warnings`, exit `0`)
- [frontend-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/frontend-build.log) — `npm run build` (`next build`, exit `0`)
- [playwright-phase21-e2e.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/playwright-phase21-e2e.log) — Phase 21 E2E & responsive Playwright run (`scenarios_failed=0, responsive_failed=0`, exit `0`)
- [playwright-calc-e2e.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/playwright-calc-e2e.log) — Legacy `phase-19-4-calculator-e2e.spec.ts` run (timed out at Reset Defaults -> PDF due to Phase 20.5 stale invalidation)
- [phase21-audit-results.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/phase21-audit-results.json) — Calculation vectors, PSH boundaries, Excel audit, PDF/PNG metadata, i18n JSON parity
- [phase21-e2e-results.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/phase21-e2e-results.json) — Structured Playwright E2E & responsive metrics
- [git-state.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/git-state.log) — `git status -s` snapshot

## 2. Generated PDFs & Energy Card PNGs
- [sample-calc-fa.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-calc-fa.pdf)
- [sample-calc-en.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-calc-en.pdf)
- [sample-calc-ar.pdf](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-calc-ar.pdf)
- [sample-energy-card-fa.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-energy-card-fa.png)
- [sample-energy-card-en.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-energy-card-en.png)
- [sample-energy-card-ar.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-21/evidence/sample-energy-card-ar.png)

## 3. Playwright Screenshots (`evidence/screenshots/`)
- `calc-fa-1440.png`, `calc-en-1440.png`, `calc-ar-1440.png`
- `dashboard-calculations-en-1440.png`, `admin-zones-en-1440.png`
- `responsive-fa-1440.png`, `responsive-en-1440.png`
- `responsive-fa-768.png`, `responsive-en-768.png`
- `responsive-fa-390.png`, `responsive-en-390.png`
