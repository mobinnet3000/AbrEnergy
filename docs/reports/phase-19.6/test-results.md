# Phase 19.6 — Test Results

## 1. Targeted PDF & Calculator Regression Suite (Post-Final Edit)
Command:
```powershell
cd AbrEnergy; python -m pytest apps/calculator/tests/test_phase19_6_pdf_rtl.py apps/calculator/tests/test_phase19_4_remediation.py apps/calculator/tests/test_engineering_calculator.py apps/calculator/tests/test_phase16_solar_sizing.py -q
```
- **Exit Code**: `0`
- **Result**: `59 passed in 1.38s`
- **Included Suites**:
  - `apps/calculator/tests/test_phase19_6_pdf_rtl.py` (14 tests: empty/single-line, Persian/Arabic multiline notices, long line top-to-bottom wrapping, mixed Persian/English and Arabic/numeric, multiple `<br/>`, HTML escaping, `المجموع`/`جمع`/`Total` single-line fit, narrow/normal wrapping, `fa`/`en`/`ar` single-page PDF generation)
  - `apps/calculator/tests/test_phase19_4_remediation.py` (9 tests)
  - `apps/calculator/tests/test_engineering_calculator.py` (21 tests)
  - `apps/calculator/tests/test_phase16_solar_sizing.py` (15 tests)

## 2. Full Backend Pytest Suite
Command:
```powershell
cd AbrEnergy; python -m pytest -q
```
- **Exit Code**: `0`
- **Result**: `588 passed in 19.89s`
- **Scope Note**: Executed after implementing the multiline RTL fix, Arabic table layout fix, and adding `test_phase19_6_pdf_rtl.py`. Following the subsequent 3-line `base_dir` refinement for `en` reports containing RTL city names, the targeted 59-test PDF/calculator suite was re-run and passed (`59 passed in 1.38s`, exit code `0`).
