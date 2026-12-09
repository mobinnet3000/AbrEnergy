# اقدامات اصلاحی فاز 20.3 (ایمن‌سازی `import_iran_cities` و ممیزی Dataset شهرهای ایران)

**تاریخ:** 2026-12-02  
**وضعیت:** ایمن‌سازی فرمان `import_iran_cities` کامل شد و با تست‌های خودکار تأیید گردید.

## ۱. مشکلات شناسایی‌شده در ممیزی قبلی
1. دستور مدیریتی `import_iran_cities` فاقد رفتار پیش‌فرض Dry-Run بود و بدون پرچم صریح `--apply` روی دیتابیس می‌نوشت.
2. شمارش جداگانه `cities_unchanged` و تفکیک رکوردهای تکراری داخل اکسل وجود نداشت.
3. تست اختصاصی برای Dry-Run پیش‌فرض، `--dry-run`، `--apply`، Idempotency و Rollback در خطای میانه عملیات نوشته نشده بود.

## ۲. اصلاحات اجراشده
1. **`AbrEnergy/apps/calculator/city_import_service.py`:**
   - افزودن پارامتر `dry_run: bool = False` و کلیدهای گزارشی `dry_run`, `applied`, `cities_unchanged`, `duplicate_rows`, `duplicate_count`, `conflict_count`.
   - در حالت `dry_run=True` هیچ نوشتنی در دیتابیس انجام نمی‌شود (`ensure_official_solar_zones`، `Province.objects.get_or_create`، `City.objects.create/save` فراخوانی نمی‌شوند).
   - بررسی تغییر واقعی فیلدها پیش از ذخیره (`_city_needs_update`)؛ رکوردهای بدون تغییر دست‌نخورده باقی مانده و در `cities_unchanged` شمارش می‌شوند.
   - حفظ `name_en` و حفظ زون متعارض موجود (`zone_conflicts`) بدون بازنویسی خودسرانه.
   - شناسایی ردیف‌های تکراری `(province, city)` داخل فایل اکسل (`duplicate_rows`) و ردیف‌های نامعتبر (`rejected_rows`).
   - اجرای حالت نوشتن (`dry_run=False`) به‌صورت کامل درون `transaction.atomic()`.
2. **`AbrEnergy/apps/calculator/management/commands/import_iran_cities.py`:**
   - رفتار پیش‌فرض فرمان به **Dry-Run** تغییر یافت (`dry_run = not options["apply"]`).
   - افزودن پرچم‌های `--apply`، `--dry-run` (در صورت هم‌زمانی خطای `CommandError` می‌دهد) و `--json`.
   - گزارش کامل `cities_created`، `cities_updated`، `cities_unchanged`، `zones_assigned`، `conflict_count` و `rejected_count`.
3. **تست‌های جدید (`test_phase20_psh_zones_and_cities.py`):**
   - تست `test_import_iran_cities_command_dry_run_default_apply_idempotency_and_rollback` اضافه و پاس شد (پوشش کامل Dry-Run پیش‌فرض، `--dry-run`، `--apply`، Idempotency، `cities_unchanged`، تعارض و ردیف نامعتبر، و Rollback در خطای میانه تراکنش).

## ۳. ممیزی Dataset واقعی (`E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx`)
- شیت: `DB`
- تعداد استان‌ها: **31**
- تعداد شهرها: **1,123**
- ردیف تکراری: **0** | ردیف نامعتبر: **0**
- بازه PSH: **3.78** تا **6.94**
- توزیع زون‌ها: `zone_1: 164`، `zone_2: 183`، `zone_3: 511`، `zone_4: 265` (مجموع **1,123**).
