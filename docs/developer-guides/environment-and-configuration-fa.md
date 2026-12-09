# راهنمای متغیرهای محیطی و پیکربندی (Environment & Configuration)

> [!CAUTION]
> هرگز مقادیر واقعی فایل `.env`، کلیدهای امضا، گذرواژه‌های دیتابیس یا توکن‌ها را در مستندات یا مخزن کد قرار ندهید. تمام مقادیر زیر صرفاً الگوهای نمایشی هستند.

فهرست کامل و جدول‌محور تمام متغیرها در [مرجع متغیرهای محیطی](../reference/environment-variables-reference-fa.md) درج شده است.

---

## ۱. فایل‌های تنظیمات Django (`AbrEnergy/config/settings/`)
- `base.py`: تنظیمات پایه و خواندن متغیرهای محیطی از طریق `python-decouple`.
- `local.py` و `dev.py`: حالت توسعه (`DEBUG=True`).
- `test.py`: تنظیمات تست (`TESTING=True`, `MD5PasswordHasher`, `locmem` ایمیل، Celery eager، غیرفعال کردن Throttling).
- `production.py`: تنظیمات عملیاتی؛ **اجباری بودن `SECRET_KEY`** را با `assert_production_secret(SECRET_KEY)` بررسی می‌کند و در صورت خالی بودن یا برابر بودن با کلید ناامن پیش‌فرض، `ImproperlyConfigured` صادر می‌نماید.

---

## ۲. نمونه الگوی امن پیکربندی Backend (Placeholder)
```ini
DJANGO_SETTINGS_MODULE=config.settings.production
SECRET_KEY=YOUR_STRONG_RANDOM_SECRET_KEY
DEBUG=False
ALLOWED_HOSTS=example.com,www.example.com
DB_ENGINE=postgresql
DB_NAME=YOUR_DB_NAME
DB_USER=YOUR_DB_USER
DB_PASSWORD=YOUR_DB_PASSWORD
DB_HOST=db
DB_PORT=5432
REDIS_URL=redis://redis:6379/0
CELERY_BROKER_URL=redis://redis:6379/1
CELERY_RESULT_BACKEND=redis://redis:6379/2
CORS_ALLOWED_ORIGINS=https://example.com
CSRF_TRUSTED_ORIGINS=https://example.com
SITE_URL=https://api.example.com
```

---

## ۳. نمونه الگوی امن پیکربندی Frontend (Placeholder)
```ini
NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
NEXT_PUBLIC_SITE_URL=https://example.com
```
*(نکته: متغیر `NEXT_PUBLIC_HOMEPAGE_PREVIEW=1` فقط در `NODE_ENV !== 'production'` اثر دارد.)*
