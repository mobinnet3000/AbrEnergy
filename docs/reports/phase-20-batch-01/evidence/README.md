# Batch 01 Evidence (Phases 20.1, 20.2, 20.3)

## Captured Raw Logs (2026-12-02 Closure Review)
- `pytest-calculator.log`: `python -m pytest apps/calculator/tests/ -q --tb=short` (**241 passed in 20.10s**).
- `pytest-full.log`: `python -m pytest -q --tb=short` (**643 passed in 35.39s**).
- `tsc-check.log`: `npx tsc --noEmit` (**0 errors**).
- `vitest-calculator.log`: `npx vitest run src/__tests__/calculator/ src/app/[locale]/admin/zones/zones-crud.test.tsx` (**8 test files, 44 passed in 8.83s**).

## Phase-Specific Evidence
- Phase 20.1: `docs/reports/phase-20.1/evidence/` (`pytest-phase20.1.log`, `pdf-smoke-local.log`)
- Phase 20.2: `docs/reports/phase-20.2/evidence/` (`pytest-phase20.2.log`)
- Phase 20.3: `docs/reports/phase-20.3/evidence/` (`pytest-phase20.3.log`)
