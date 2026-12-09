# نتایج تست فاز 20.3 (ایمن‌سازی Import شهرها و Dataset)

**تاریخ اجرا:** 2026-12-02

| تست / بررسی | دستور | نتیجه واقعی | Exit Code | فایل شواهد |
|---|---|---|---|---|
| تست‌های فاز 20.3 (شامل Dry-Run پیش‌فرض، `--dry-run`، `--apply`، Idempotency، Unchanged، تعارض/نامعتبر، Rollback) | `python -m pytest apps/calculator/tests/test_phase20_psh_zones_and_cities.py -v` | **32 passed** | `0` | `docs/reports/phase-20.3/evidence/pytest-phase20.3.log` |
| کل تست‌های اپلیکیشن Calculator | `python -m pytest apps/calculator/tests/ -v` | **242 passed** | `0` | `docs/reports/phase-20-batch-01/evidence/pytest-calculator.log` |
| ممیزی مستقیم اکسل مرجع (`Iran-Cities - PSH.xlsx`) | اسکریپت مستقیم روی شیت `DB` | **31 استان**، **1,123 شهر**، **0 تکراری**، **0 نامعتبر**، بازه `3.78–6.94`، توزیع `164/183/511/265` | `0` | ثبت‌شده در `corrective-actions.md` |
