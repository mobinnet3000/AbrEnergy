# Phase 19.1 — Regression & Migration Audit

## 1. Migration Audit (`0011_phase19_analytics_indexes.py`)
- **File**: `AbrEnergy/apps/calculator/migrations/0011_phase19_analytics_indexes.py`
- **Operations**: Adds 5 B-tree indexes only (no table drops, no column alters, no data migrations):
  1. `calchist_created_at_idx` on `CalculationHistory(-created_at)`
  2. `calchist_city_idx` on `CalculationHistory(city)`
  3. `calchist_sys_type_idx` on `CalculationHistory(system_type)`
  4. `calchist_bat_type_idx` on `CalculationHistory(battery_type)`
  5. `energycard_created_at_idx` on `EnergyCard(-created_at)`
- **Consistency check**: `python manage.py makemigrations --check --dry-run` returned `No changes detected`.
- **Verdict**: **PASS**

## 2. Calculator & Formula Integrity
- **Diff check**: `git diff AbrEnergy/apps/calculator/calculator.py` shows only exports of `DEFAULT_PANEL_RATED_POWER_W` and `calculate_panel_sizing` (from earlier phases), zero analytics changes in `calculator.py` or `services.py`.
- **Test suite**: `python -m pytest apps/calculator/tests/ -q` ran **157 tests** across all calculator phases (`test_calculator.py`, `test_engineering_calculator.py`, `test_phase14_foundation.py` through `test_phase19_analytics.py`): **157 passed in 6.10s** (`docs/reports/phase-19.1/evidence/pytest-calculator-output.txt`).
- **Mutation isolation**: `test_analytics_does_not_mutate_calculations` confirms analytics endpoints never mutate `CalculationHistory`.
- **Verdict**: **PASS**

## 3. Frontend & Navigation Regression
- **Unit tests**: `npx vitest run src/app/[locale]/admin/analytics/page.test.tsx` — **6/6 passed** (`docs/reports/phase-19.1/evidence/vitest-analytics-output.txt`).
- **Navigation / Sidebar**: `phase19-01-analytics-desktop-rtl.png` confirms admin sidebar, breadcrumbs, and existing menu items render cleanly alongside the new `تحلیل و گزارش‌گیری` item.
- **Verdict**: **PASS**

## 4. Query Performance Audit
- `test_no_n_plus_1_on_overview_and_geography` verifies bounded query counts (`<= 10` on `overview/`, `<= 5` on `geography/`).
- `analytics_service.py` uses `select_related`, `only()`, `values_list(...).iterator(chunk_size=1000)`, and single-query `build_city_lookup()`.
- **Note**: In `get_trends_analytics` (`analytics_service.py:541-562`), `first_calc_per_user` iterates all users' `Min("created_at")` in Python; acceptable at current scale, and uses a single query.
- **Verdict**: **PASS**
