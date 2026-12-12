# Phase 28 — Test and Regression Results

## 1. Backend Verification
- `python manage.py check`: **0 issues**
- `python manage.py makemigrations --check --dry-run`: **No changes detected**
- `python -m pytest -q`: **686 passed, 1 warning** (all apps, including 26 new Phase 28 tests in `apps/calculator/tests/test_phase28_redesign.py`)
  - Covered: panel bucketing (`0, 2, 4, 8, 12`), PSH zone boundaries & raw-number hiding, multilingual PDF (`fa`, `en`, `ar`) without `0.76`/formulas/raw PSH, vector isometric ReportLab drawing, 2x-supersampled isometric PNG, local QR code generation, Energy Card PNG (`1280×720`), public cache invalidation on model save, and calculation history ownership isolation.

## 2. Frontend Verification
- `npm run typecheck` (`tsc --noEmit`): **0 errors**
- `npm run test` (`vitest run`): **127 test files, 892 tests passed** (including `src/components/calculator/phase28.test.tsx`)
- `npm run build` (`next build`): **Succeeded** (ESLint + typecheck + production bundle)

## 3. Playwright E2E & Visual Evidence
- `npx playwright test e2e/phase-28-redesign.spec.ts --project=desktop`: **2 passed**
  - Full flow: Calculation → Results page (`fa` Desktop & `390×844` Mobile) → PSH zone without raw PSH → Isometric building with 30°-tilted panels → Energy Card Modal + QR code → Multilingual PDF export (`fa`, `en`, `ar`) → Cross-session ownership isolation (`404`).
  - Panel bucketing screenshots captured for `2`, `4`, `8`, and `12` panels.
- **Evidence Artifacts (`docs/reports/phase-28/evidence/`)**:
  - `results-fa-desktop.png`, `results-fa-mobile.png`
  - `isometric-2-panels.png`, `isometric-4-panels.png`, `isometric-8-panels.png`, `isometric-12-panels.png`
  - `energy-card-desktop.png`, `energy-card-mobile.png`, `qr-code.png`
  - `sample-report-fa.pdf`, `sample-report-en.pdf`, `sample-report-ar.pdf`
