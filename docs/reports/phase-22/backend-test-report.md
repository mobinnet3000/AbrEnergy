# Phase 22 — Backend Test Report

## 1. Django System & Migration Checks
- `python manage.py check` -> **Exit Code 0** (`System check identified no issues (0 silenced).`)
- `python manage.py makemigrations --check --dry-run` -> **Exit Code 0** (`No changes detected`)

## 2. Full Pytest Suite
- **Command:** `python -m pytest -q` (from `AbrEnergy/`)
- **Exit Code:** `0`
- **Result:** `657 passed, 1 warning in 57.46s` (Baseline was 653; +4 new Phase 22 tests in `apps/calculator/tests/test_phase22_ux_and_env.py`).
- **Scope Verified:**
  - Engineering calculation formulas (`P = E / (PSH × 0.76)`, `B = (1.25 × E × D) / V`) unchanged.
  - `CalculationHistoryDetailView` ownership isolation (`404` for cross-user/unauthenticated, `200` for owner).
  - Documented environmental impact (`0.65953 kg CO2e/kWh`, `0.060 metric ton CO2/urban tree/year`).
  - Deduplicated level-up `Notification` creation.
  - PDF (`fa`/`en`/`ar`) and Energy Card PNG generation suites.
