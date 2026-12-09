# Phase 20.5 — Implementation Details

## Modified Files
1. `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`
   - Added `invalidateResult()` callback that clears `result` and `energyCard`.
   - Invoked `invalidateResult()` on all user-initiated input changes: province selection, city selection, manual PSH input, battery chemistry selection, autonomy days input, scenario preset application, and appliance load builder actions (add, update, remove, clear all, reset defaults, quick add).

## New Tests
- `abr-energy-frontend/src/__tests__/calculator/phase-20-5-stale-invalidation.test.tsx`
  - Verifies that changing an engineering input (`PSH`) after a completed calculation immediately invalidates and clears the displayed calculation result and PDF action.
