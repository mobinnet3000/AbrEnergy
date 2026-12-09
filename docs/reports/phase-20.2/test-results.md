# نتایج تست فاز 20.2 (مرزبندی ۴ زون PSH، رنگ و i18n ادمین زون‌ها)

**تاریخ اجرا:** 2026-12-02

| تست / بررسی | دستور | نتیجه واقعی | Exit Code | فایل شواهد |
|---|---|---|---|---|
| تست‌های مرزبندی PSH و شهرها (Backend) | `python -m pytest apps/calculator/tests/test_phase20_psh_zones_and_cities.py -v` | **32 passed** (شامل ۲۷ تست مرزی و ورودی نامعتبر زون‌ها) | `0` | `docs/reports/phase-20.2/evidence/pytest-phase20.2.log` |
| تست پنل ادمین زون‌ها (`fa`/`en`/`ar`, RTL/LTR, رنگ) | `npx vitest run src/app/[locale]/admin/zones/zones-crud.test.tsx` | **5 passed** (در اجرای کل Vitest) | `0` | `docs/reports/phase-20-batch-01/evidence/vitest-full.log` |
| تست مرزبندی و ترجمه Frontend PSH | `npx vitest run src/__tests__/calculator/phase-20-psh-zones-and-cities.test.tsx` | **10 passed** (در اجرای کل Vitest) | `0` | `docs/reports/phase-20-batch-01/evidence/vitest-full.log` |
| بررسی TypeScript | `npx tsc --noEmit` | **0 errors** | `0` | `docs/reports/phase-20-batch-01/evidence/tsc-check.log` |
