# گزارش وضعیت دیتابیس و ایمنی Migrationهای `0011` و `0012` (Batch 01)

**تاریخ:** 2026-12-02

## ۱. شناسایی دیتابیس Local
- **نوع دیتابیس:** PostgreSQL (`django.db.backends.postgresql`)
- **نام دیتابیس Local (`config.settings.local`):** `abrenv_db`
- **تعداد رکوردهای فعلی در `abrenv_db`:**
  - `Province`: `31`
  - `City`: `1,123`
  - `SolarZone`: `4`

## ۲. وضعیت Migrationها (`showmigrations` و `makemigrations --check --dry-run`)
- `python manage.py makemigrations --check --dry-run` → **`No changes detected`** (Exit Code: `0`). مدل‌های فعلی با زنجیره Migrationها کاملاً هم‌خوان هستند و نیازی به ساخت Migration جدید نیست.
- وضعیت اپلیکیشن `calculator`:
  - `0001_initial` تا `0010_anonymoussession`: `[X]` (اعمال‌شده)
  - `0011_phase19_analytics_indexes`: `[ ]` (اعمال‌نشده در `abrenv_db`)
  - `0012_phase19_7_catalog_multilingual_names`: `[ ]` (اعمال‌نشده در `abrenv_db`)
- یادداشت: در `showmigrations --plan` همچنین `users.0003_user_token_version` در `abrenv_db` اعمال‌نشده است.

## ۳. تحلیل دقیق Migrationهای `0011` و `0012` (با `sqlmigrate`)

### `0011_phase19_analytics_indexes`
- **وابستگی:** `('calculator', '0010_anonymoussession')` و `settings.AUTH_USER_MODEL`.
- **عملیات:** ایجاد ۵ ایندکس روی `CalculationHistory` (`created_at DESC`, `city`, `system_type`, `battery_type`) و `EnergyCard` (`created_at DESC`).
- **تأثیر بر داده‌ها:** **هیچ تغییر، حذف یا بازنویسی داده‌ای ندارد** (`CREATE INDEX` صرفاً ساختار ایندکس می‌سازد).

### `0012_phase19_7_catalog_multilingual_names`
- **وابستگی:** `('calculator', '0011_phase19_analytics_indexes')`.
- **عملیات:** افزودن ۵ ستون اختیاری (`blank=True, default=''`):
  - `name_ar` روی `Appliance`, `ApplianceCategory`, `ApplianceVariant`, `SolarPanel`
  - `name_en` روی `SolarPanel`
- **SQL تولیدی (`sqlmigrate`):** `ALTER TABLE ... ADD COLUMN ... varchar(...) DEFAULT '' NOT NULL; ALTER TABLE ... ALTER COLUMN ... DROP DEFAULT;`
- **تأثیر بر داده‌ها:** **فقط افزایشی (Additive-only)** است. رکوردهای موجود مقدار `''` دریافت می‌کنند و هیچ ردیف، استان، شهر، PSH یا زونی حذف یا بازنویسی نمی‌شود.

## ۴. جمع‌بندی ریسک و ضرورت برای انتشار
- **آیا برای انتشار لازم هستند؟** **بله.** مدل‌های فعلی کد (`Appliance`, `ApplianceCategory`, `ApplianceVariant`, `SolarPanel`) فیلدهای `name_ar` و `name_en` را دارند؛ اگر کد جدید روی دیتابیسی اجرا شود که `0012` روی آن اعمال نشده، کوئری‌های ORM با خطای `ProgrammingError` مواجه خواهند شد.
- **پیش‌نیازهای انتشار:** تهیه بکاپ کامل از دیتابیس Staging/Production و سپس اجرای `python manage.py migrate` در پنجره نگهداری (ترتیب `0011` و سپس `0012`).
- **ایمنی رعایت‌شده در این مرحله:** هیچ Migration روی `abrenv_db`، Staging یا Production اجرا نشد و هیچ داده‌ای تغییر نکرد.
