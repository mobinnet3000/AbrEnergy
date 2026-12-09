# برنامه انتشار و ممیزی Migrationهای دیتابیس — Phase 23.4

## ۱. بررسی تطابق مدل‌ها و Migrationها
- فرمان اجراشده: `python manage.py makemigrations --check --dry-run`
- نتیجه: `No changes detected` (Exit Code `0`). تمام مدل‌های فعلی با فایل‌های Migration همگام هستند.
- Migrationهای کلیدی بررسی‌شده:
  - `calculator.0011_phase19_analytics_indexes` (افزودن Indexهای تحلیلی بدون خطر Data Loss)
  - `calculator.0012_phase19_7_catalog_multilingual_names` (فیلدهای چندزبانه کاتالوگ)
  - `users.0003_user_token_version` (فیلد `token_version` برای ابطال توکن)

## ۲. برنامه استقرار Migration روی Production (بدون اجرا در این فاز)
1. **پشتیبان‌گیری پیش از Migration:** اجرای `scripts/backup_db.sh` (ایجاد dump کامل PostgreSQL در حجم `db_backups`) و تایید سلامت فایل بکاپ.
2. **بررسی وضعیت فعلی:** `python manage.py showmigrations --list --settings=config.settings.production`
3. **اجرای ترتیبی:** `python manage.py migrate --noinput --settings=config.settings.production`
4. **راستی‌آزمایی پس از اجرا:** بررسی `GET /api/v1/health/` (وضعیت `200 OK`) و چک لاگ‌های startup.
5. **روش Rollback:**
   - برای Migrationهای ساختاری/Index جدید می‌توان با `python manage.py migrate <app> <previous_migration>` بازگشت.
   - برای تغییرات داده‌ای یا حذف ستون، بازگردانی کامل از فایل بکاپ PostgreSQL مرحله ۱ انجام می‌شود.
