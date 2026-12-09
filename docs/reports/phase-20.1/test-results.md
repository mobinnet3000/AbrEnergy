# نتایج تست فاز 20.1 (PDF، فونت و وابستگی‌ها)

**تاریخ اجرا:** 2026-12-02

| تست / بررسی | دستور | نتیجه واقعی | Exit Code | فایل شواهد |
|---|---|---|---|---|
| تست‌های PDF و فونت | `python -m pytest apps/calculator/tests/test_phase19_9_pdf_fonts.py -v` | **16 passed** | `0` | `docs/reports/phase-20.1/evidence/pytest-phase20.1.log` |
| تست Import `openpyxl` | `python -c "import openpyxl; print(openpyxl.__version__)"` | `3.1.5` | `0` | `docs/reports/phase-20.1/evidence/pip-check.log` |
| بررسی سازگاری بسته‌ها | `pip check` | `django-versatileimagefield 3.1 requires python-magic, which is not installed.` | `1` | `docs/reports/phase-20.1/evidence/pip-check.log` |
| ساخت Docker و تست دود Linux | `docker --version` | `docker not available` (WSL نیز موجود نیست) | N/A | `BLOCKED / NOT VERIFIED` |
