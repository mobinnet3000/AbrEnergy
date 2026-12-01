# Phase 19.2 — Regression & Data Integrity Report

## 1. Engineering Formulas & Calculator Integrity
- `AbrEnergy/apps/calculator/calculator.py` and `AbrEnergy/apps/calculator/services.py` were **not modified** in Phase 19.2 (`git diff --stat` confirms zero Phase 19.2 changes; only pre-existing uncommitted work from prior phases remains intact).
- All existing calculator tests (`test_calculator.py`, `test_engineering_calculator.py`, `test_phase14_foundation.py`, `test_phase15_load_builder.py`, `test_phase16_solar_sizing.py`, `test_phase17_1_server_authoritative.py`, `test_phase17_catalog_builder.py`) passed: **163/163** calculator-app tests passed (`pytest-calculator-full.txt`).

## 2. Phase 17, 18 & 19 Regression Verification
- Phase 17 server-authoritative & catalog builder tests: **PASSED**
- Phase 18 security, privacy, environmental, and EnergyCard gamification tests: **PASSED**
- Phase 19 analytics suite (`test_phase19_analytics.py`): **30/30 PASSED** (including `test_analytics_does_not_mutate_calculations` confirming read-only analytics behavior and `test_no_n_plus_1_on_overview_and_geography`).
- Full backend suite (`python -m pytest -q`): **565/565 PASSED in 17.33s** (`pytest-full-backend.txt`).

## 3. Database & Migration Check
- `python manage.py makemigrations --check --dry-run` -> `No changes detected` (`migration-check.txt`).
- Production database (`abrenv_db`) was not touched; no historical records were deleted or rewritten.

## 4. API–Excel Parity
- `build_analytics_excel` calls the exact same `get_overview_analytics`, `get_appliances_analytics`, `get_geography_analytics`, `get_capacity_analytics`, and `get_calculations_queryset` service functions.
- Both backend Pytest (`test_f02_system_type_category_appliance_and_excel_parity`) and Playwright E2E (`phase-19-analytics.spec.ts`) verified exact numeric parity between `/overview/` and the exported `.xlsx` `Executive Summary` & `Calculations` sheets, including filtered exports (`system_type=hybrid`).
