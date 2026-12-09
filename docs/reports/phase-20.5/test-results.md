# Phase 20.5 — Test Results

| Suite | Command | Result | Exit Code | Evidence |
|---|---|---|---|---|
| Backend Engineering & PSH/Cities | `python -m pytest apps/calculator/tests/test_engineering_calculator.py apps/calculator/tests/test_phase16_solar_sizing.py apps/calculator/tests/test_phase17_1_server_authoritative.py apps/calculator/tests/test_phase20_psh_zones_and_cities.py -v` | **91 passed** | `0` | `evidence/pytest-phase20-5.log` |
| Frontend Calculator & Flow | `npx vitest run "src/app/[locale]/(public)/calculator/" "src/__tests__/calculator/"` | **51 passed** (10 files) | `0` | `evidence/vitest-phase20-5.log` |
