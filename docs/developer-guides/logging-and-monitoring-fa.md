# راهنمای لاگ‌گیری و پایش سامانه (Logging & Monitoring)

## ۱. پایش سلامت سرویس (`Health Check`)
- **نقطه پایانی:** `GET /api/v1/health/` (`apps/core/api/v1/views/site.py`)
- **ویژگی‌ها:** `AllowAny`، بدون Throttling (`[]`)، بدون افشای اطلاعات حساس داخلی؛ صرفاً سلامت اتصال به پایگاه داده را بررسی می‌کند.
- **کاربرد در Docker (`docker-compose.prod.yml`):** برای Healthcheck کانتینرهای `django` و `nginx` استفاده می‌شود.

---

## ۲. ثبت رخدادهای ممیزی (`ActivityLog`)
مدل `ActivityLog` در `apps/core/models.py` رخدادهای کلیدی زیر را همراه با `user`, `action`, `model_name`, `object_id`, `object_repr`, `changes`, `ip_address`, `user_agent` و `timestamp` ثبت می‌کند:
- تغییر نقش کاربر (`update_role` در `/admin/users/<id>/change-role/`).
- دریافت خروجی اکسل از داشبورد آنالیتیکس BI (`/admin/analytics/export/`).
- ثبت درخواست بازیابی رمز عبور (`/auth/password-reset/`).
- سایر عملیات مدیریتی متصل به ثبت لاگ.
- **مشاهده در UI:** `/[locale]/admin/activity-log` (فقط‌خواندنی برای `super_admin`, `website_admin`, `analyst`).

---

## ۳. پایش خطا در Production (`Sentry`)
در `AbrEnergy/config/settings/production.py` پشتیبانی اختیاری از Sentry وجود دارد:
- `SENTRY_DSN` (در صورت تنظیم، SDK فعال می‌شود)
- `SENTRY_TRACES_SAMPLE_RATE` (پیش‌فرض `0.1`)
- `SENTRY_ENVIRONMENT` (پیش‌فرض `"production"`)

---

## ۴. محدودیت‌های شناخته‌شده پایش
- تلاش‌های ناموفق یا ناتمام کاربران در ماشین‌حساب در پایگاه داده لاگ نمی‌شوند (به همین دلیل شاخص‌های `failed_calculations` و `completion_rate` در `/admin/analytics` وضعیت `UNAVAILABLE` دارند).
- پایش واقعی Sentry و لاگ‌های Nginx/Gunicorn/Celery در محیط Production هنوز اجرا و راستی‌آزمایی نشده است (`NOT VERIFIED`).

---

## مستندات مرتبط
- [مرجع مدل‌های داده](../reference/data-model-reference-fa.md)
- [مرجع متغیرهای محیطی](../reference/environment-variables-reference-fa.md)
