# Phase 19.3 — Evidence Index

## 1. Safe Inspection & Test Logs Generated in Phase 19.3

- `git-branch.txt` — Output of `git branch --show-current` (`master`).
- `git-status-initial.txt` — Snapshot of `git status --short` before creating `docs/reports/phase-19.3/`.
- `git-status-final.txt` — Snapshot of `git status --short` after completing all Phase 19.3 deliverables, confirming no source/test/config files were altered.
- `pytest-calculator.txt` — Output of `cd AbrEnergy && python -m pytest apps/calculator/tests/ -v` (`163 passed in 6.03s`, isolated `abrenv_test` database, Exit Code `0`).
- `vitest-calculator.txt` — Output of `cd abr-energy-frontend && npx vitest run ...` across 11 calculator & admin calculator test files (`47 passed in 6.16s`, Exit Code `0`).
- `tsc-typecheck.txt` — Output of `cd abr-energy-frontend && npx tsc --noEmit` (`0 errors`, Exit Code `0`).

## 2. Historical Visual & Regression Evidence Referenced (Read-Only)

- `docs/reports/phase-14/evidence/admin-appliances-catalog.png` — Confirms Admin Appliance Catalog UI.
- `docs/reports/phase-14/evidence/admin-zones-cities.png` — Directly evidences the 20-city pagination truncation bug (`فهرست شهرهای ایران (20)` / `نمایش: 20 شهر` out of 1,123 cities).
- `docs/reports/phase-15/after/14-multilingual-en-ltr.png` — Directly evidences hardcoded Persian strings leaking on `/en/calculator`.
- `docs/reports/phase-16/evidence/10-admin-panels-desktop.png` — Confirms `/admin/panels` CRUD cards and 620W/550W panels.
- `docs/reports/phase-17/evidence/01-before-initial-state-desktop.png` — Confirms initial isometric schematic & room label overlap with refrigerator/pump.
- `docs/reports/phase-17/evidence/02-after-medium-load-calculated-desktop.png` — Directly evidences `P = P =` and `B = B =` double-prefix rendering in 10-point results.
- `docs/reports/phase-17/evidence/06-responsive-mobile-390.png` & `07-responsive-mobile-360.png` — Directly evidences vertical wrapping of the `4 فعال / 4 نوع` pill in `IsometricBuilding` on mobile.
- `docs/reports/phase-18/evidence/playwright-phase17-regression.log` — Documents the Phase 17 Playwright regression on Base UI portal / fixed header click interception.
- `docs/reports/phase-18.3/evidence/phase18-3-fa-desktop.png` — Directly evidences compact KPI tile truncation/crowding in `EnergyCardModal` and Phase 18.3 Zagros Oak `UNAVAILABLE` UI.
- `docs/reports/phase-18.3/evidence/phase18-3-en-desktop.png` & `phase18-3-fa-mobile.png` — Confirms public Energy Card RTL/LTR and mobile layout.

## 3. Unavailable Verification Disclosure

- **Live Browser Verification:** Listening dev servers were observed on ports `3000` and `8000`, but live interactive browser actions were skipped to strictly preserve database state (calculating on the live UI triggers `save_history: true` writes) and avoid disturbing running processes.
- **Non-Calculator Full Test Suites:** Full non-calculator pytest/vitest suites, ESLint, `next build`, and Playwright E2E were not re-executed in this read-only audit phase.
