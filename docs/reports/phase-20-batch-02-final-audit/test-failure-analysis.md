# Test Failure Analysis & Independent Re-Verification — Batch 02

**Audit Date:** 2026-12-02  
**Mode:** Strict Read-Only Audit

## ۱. محدودیت شفاف درباره Logهای اولیه
در بررسی پوشه‌های شواهد (`docs/reports/phase-20.4/evidence/`, `docs/reports/phase-20.5/evidence/`, `docs/reports/phase-20.6/evidence/`, `docs/reports/phase-20-batch-02/evidence/`) مشخص شد که **فقط خروجی اجراهای موفق نهایی (Retry) روی دیسک ذخیره شده‌اند** و فایل Log مربوط به اجراهای اولیه که با `Exit Code 1` متوقف شده بودند در مخزن نگهداری نشده است.  
مطابق قواعد ممیزی، علت شکست‌های اولیه که Log آن‌ها روی دیسک موجود نیست به‌صورت صریح **`UNRESOLVED`** ثبت می‌شوند.

## ۲. جدول تحلیل شکست‌های اولیه و اجرای مجدد

| Test Command | Initial Failure | Root Cause | Retry Result | Final Status |
|---|---|---|---|---|
| Initial Phase 20.4 Backend Tests (`python -m pytest apps/calculator/tests/test_phase20_4_catalog_admin.py ...`) | Exit Code 1 در Trace اجرای Batch 02؛ Log اولیه روی دیسک موجود نیست. | **UNRESOLVED** (عدم وجود Log اولیه روی دیسک؛ احتمالاً پیش از تکمیل پیاده‌سازی یا خطای موقت اجرا، اما قابل اثبات از روی دیسک نیست). | **22 passed** (`Exit Code: 0`) در `phase-20.4/evidence/pytest-phase20-4.log`؛ همچنین در اجرای مجدد مستقل ممیزی (`pytest` کامل) هر ۴ فایل تست با موفقیت پاس شدند. | **PASS (Initial Root Cause UNRESOLVED)** |
| Initial Phase 20.5 Frontend Tests (`npx vitest run "src/app/[locale]/(public)/calculator/" "src/__tests__/calculator/"`) | Exit Code 1 در Trace اجرای Batch 02؛ Log اولیه روی دیسک موجود نیست. | **UNRESOLVED** (عدم وجود Log اولیه روی دیسک). | **51 passed** در ۱۰ فایل تست (`Exit Code: 0`) در `phase-20.5/evidence/vitest-phase20-5.log`؛ در اجرای مجدد مستقل ممیزی نیز هر ۱۰ فایل و ۵۱ تست با موفقیت پاس شدند. | **PASS (Initial Root Cause UNRESOLVED)** |
| Initial Full Calculator Frontend Tests (`npx vitest run`) | Exit Code 1 در Trace اجرای Batch 02؛ Log اولیه روی دیسک موجود نیست. | **UNRESOLVED** (عدم وجود Log اولیه روی دیسک). | **874 passed** در ۱۲۳ فایل تست (`Exit Code: 0`) در `phase-20-batch-02/evidence/vitest-full.log`. همچنین در ممیزی فعلی ۱۶ فایل تست هدفمند Batch 02 (`84 passed`) و `npx tsc --noEmit` (`0 errors`) مجدداً پاس شدند. | **PASS (Initial Root Cause UNRESOLVED)** |
| Initial Full Backend Suite (`python -m pytest`) | Exit Code 1 در Trace اجرای Batch 02؛ Log اولیه روی دیسک موجود نیست. | **UNRESOLVED** (عدم وجود Log اولیه روی دیسک). | **649 passed, 1 warning** (`Exit Code: 0`) در `phase-20-batch-02/evidence/pytest-full.log`؛ در اجرای مجدد مستقل ممیزی (`python -m pytest -q` در `AbrEnergy/`) نیز **649 passed, 1 warning** در `31.46s` (`Exit Code: 0`) تأیید شد. | **PASS (Initial Root Cause UNRESOLVED)** |

## ۳. بررسی پوشش اجرای مجدد (Retry Coverage)
- اجرای مجدد Backend (`python -m pytest`) تمام **649 تست** در `apps/` را بدون Skip یا Disable پوشش داده است (با تنظیمات `config.settings.test` و دیتابیس ایزوله `abrenv_test`).
- تک‌هشدار (`UserWarning` کتابخانه `openpyxl` درباره header/footer فایل اکسل در `test_official_excel_import_and_zone_classification`) بی‌خطر و مربوط به ساختار فایل اکسل مرجع است.
- اجرای مجدد هدفمند Frontend در این ممیزی (`npx tsc --noEmit` و ۱۶ فایل تست Vitest شامل فازهای 20.4، 20.5 و 20.6) با **0 خطای TypeScript** و **84/84 تست موفق** بدون هیچ تغییر یا Skip به پایان رسید.
