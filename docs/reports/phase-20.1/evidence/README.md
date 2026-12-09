# Phase 20.1 Evidence

## Captured Raw Logs (2026-12-02 Closure Review)
- `pytest-phase20.1.log`: Raw output of `python -m pytest apps/calculator/tests/test_phase19_9_pdf_fonts.py apps/calculator/tests/test_phase19_6_pdf_rtl.py -v` (**30 passed in 0.72s** on Windows host, Python 3.14.6).
- `pdf-smoke-local.log`: Raw output of the corrected local PDF smoke script (`battery_type='lithium'`, `nominal_voltage_v=48`, `battery_capacity_ah=26.04`) across `fa` (36,236 B), `ar` (35,964 B), and `en` (24,182 B), confirming `Vazirmatn-Regular.ttf` and `Vazirmatn-Bold.ttf` loading.

## Missing / Blocked Artifacts
- Linux/Docker build and container smoke-test logs: **BLOCKED / NOT VERIFIED** (`docker` and WSL are not installed on the Windows host).
- No PDF/PNG binary screenshots were committed to keep the repository clean; PDF byte generation is verified in `pytest-phase20.1.log` and `pdf-smoke-local.log`.
