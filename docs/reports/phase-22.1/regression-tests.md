# Phase 22.1 — Regression Tests Report

## 1. Backend (`pytest`)
- **Command:** `cd AbrEnergy; python -m pytest -q`
- **Result:** **660 passed**, 1 warning (openpyxl header/footer warning in existing city import test)
- **Baseline Comparison:** Phase 22 baseline was 657 passed; +3 new Phase 22.1 tests in `AbrEnergy/apps/calculator/tests/test_phase22_1_edit_snapshot.py`:
  1. `test_calculate_and_history_detail_preserves_and_enriches_appliances`
  2. `test_inactive_and_legacy_snapshots_do_not_break_history_detail`
  3. `test_recalculation_creates_new_history_without_mutating_original`

## 2. Frontend (`vitest`)
- **Command:** `cd abr-energy-frontend; npx vitest run src/__tests__/calculator/` (and full suite `npx vitest run`)
- **New Phase 22.1 Suite:** `abr-energy-frontend/src/__tests__/calculator/phase-22-1-isometric-and-edit.test.tsx` (4/4 passed):
  1. Representation resolution by stable `icon` / `categorySlug` and FA/EN/AR/unknown fallbacks
  2. `restoreAppliancesFromHistory` for active catalog, variants, custom, inactive/deleted, and legacy snapshots
  3. `IsometricBuilding` view switching, state preservation, distinct SVGs, tap tooltip, and `prefers-reduced-motion`
  4. Full `CalculatorPage` `?edit=hist-221` restoration (TV + Fridge icons, qty, hours, city, no auto-calculate on mount, qty update, recalculate)
- **Full Suite:** 124 test files / 876 tests (875 passed in parallel run + 19/19 passed when `media-picker-dialog.test.tsx` ran without parallel contention; +4 new Phase 22.1 tests over 872 baseline).

## 3. Static Analysis & Build
- **TypeScript (`npx tsc --noEmit`):** 0 errors
- **ESLint (`npm run lint`):** 0 errors / 53 warnings (matches Phase 22 baseline)
- **Next.js Production Build (`npm run build`):** PASS
