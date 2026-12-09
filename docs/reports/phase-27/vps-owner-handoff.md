# راهنمای تحویل و استقرار مستقیم روی Linux VPS (VPS Owner Handoff) — Phase 27

**تاریخ:** 2026-12-09 | **مدل استقرار:** استقرار مستقیم روی Linux VPS توسط شخص مالک (Docker اختیاری است)

> [!IMPORTANT]
> هیچ اتصال به VPS واقعی، تست روی سیستم‌عامل Linux یا اجرای Migration روی دیتابیس واقعی انجام **نشده** است. سازگاری محیط Linux روی VPS واقعی باید توسط مالک پیش از Go-Live راستی‌آزمایی شود.

---

## ۱. تفکیک مقادیر تاییدشده از مقادیر جایگزین (Placeholders)

- **مقادیر تاییدشده از کد پروژه:** نام ماژول‌ها، مسیرها، اندپوینت‌ها، پکیج‌ها و تنظیمات Django/Next.js که مستقیماً در مخزن بررسی شده‌اند.
- **مقادیر `<OWNER_...>`:** دامنه، IP، نام کاربری، رمز عبور دیتابیس و `SECRET_KEY` که **صرفاً باید توسط مالک** روی سرور واقعی تنظیم شوند.

---

## ۲. پیش‌نیازهای Backend (Python + Gunicorn + PostgreSQL + Redis)

1. **نسخه Python و وابستگی‌های سیستم‌عامل:**
   - محیط توسعه و تست روی Windows با **Python `3.14.6`** و **Django `5.2.16`** اجرا شده است.
   - **تذکر مهم تطابق نسخه:** در [requirements/production.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/requirements/production.txt) قید `django>=5.0,<5.1` ثبت شده است. روی Linux، یا محیط را دقیقاً طبق `requirements/production.txt` نصب و تست دود کنید، یا در صورت استفاده از Django `5.2.x` نسخه نصب‌شده را قبل از Go-Live تست نمایید.
   - برای `python-magic` در Linux نصب پکیج سیستم‌عامل `libmagic1` الزامی است.
2. **محیط مجازی و نصب وابستگی‌ها (داخل `AbrEnergy/`):**
   ```bash
   python3 -m venv /opt/abarenergy/venv
   source /opt/abarenergy/venv/bin/activate
   pip install -r requirements/production.txt
   ```
3. **PostgreSQL و Redis:**
   - ایجاد دیتابیس و کاربر با کمترین دسترسی لازم در PostgreSQL (مقادیر `<OWNER_DB_NAME>`، `<OWNER_DB_USER>`، `<OWNER_DB_PASSWORD>`).
   - راه‌اندازی سرویس Redis محلی (`127.0.0.1:6379`) برای `CACHES["default"]` (`django.core.cache.backends.redis.RedisCache`) در [production.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/production.py#L21-L26) و هماهنگی Rate Limiting بین Workerهای Gunicorn.
4. **فایل `.env` سرور (بدون ثبت در Git):**
   - `DJANGO_SETTINGS_MODULE=config.settings.production`
   - `DEBUG=False`
   - `SECRET_KEY=<OWNER_STRONG_RANDOM_SECRET>` (توسط `assert_production_secret` بررسی می‌شود)
   - `DB_ENGINE=postgresql`، `DB_NAME=<OWNER_DB_NAME>`، `DB_USER=<OWNER_DB_USER>`، `DB_PASSWORD=<OWNER_DB_PASSWORD>`، `DB_HOST=127.0.0.1`، `DB_PORT=5432`
   - `REDIS_URL=redis://127.0.0.1:6379/1`
   - `ALLOWED_HOSTS=<OWNER_DOMAIN>,<OWNER_API_DOMAIN>`
   - `CORS_ALLOWED_ORIGINS=https://<OWNER_DOMAIN>`
   - `CSRF_TRUSTED_ORIGINS=https://<OWNER_DOMAIN>`
   - `SITE_URL=https://<OWNER_DOMAIN>`
   - `AUTH_COOKIE_DOMAIN=<OWNER_COOKIE_DOMAIN_IF_SUBDOMAINS>`
   - `NUM_PROXIES=1` (تنظیم پیش‌فرض در `base.py` پشت Nginx)
5. **Migration، Static و Media:**
   ```bash
   python manage.py check --deploy
   python manage.py migrate --noinput
   python manage.py collectstatic --noinput
   ```
   - پوشه `AbrEnergy/media/` باید متعلق به کاربر سرویس کم‌دسترس (مثلاً `abarenergy:www-data`) با مجوز نوشتن برای Gunicorn و خواندن برای Nginx باشد.
   - فایل‌های استاتیک در `STATIC_ROOT` (`AbrEnergy/staticfiles/`) توسط Nginx سرو می‌شوند.
6. **سرویس `systemd` برای Gunicorn (با کاربر غیرریشه `<OWNER_SERVICE_USER>`):**
   - دستور اجرا تاییدشده از کد:
     `gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 4`
   - مسیر Health Check تاییدشده: `GET /api/v1/health/` (ثبت‌شده در [api_v1.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/api_v1.py#L6)).

---

## ۳. پیش‌نیازهای Frontend (Next.js 15 + Node.js)

1. **نسخه Node.js:** Node.js 20 LTS یا 24 LTS (تست‌شده با `v24.18.0` و `npm 12.0.2`).
2. **فایل `.env.production` پیش از بیلد (در `abr-energy-frontend/`):**
   - `NEXT_PUBLIC_API_URL=https://<OWNER_DOMAIN>/api/v1`
   - `NEXT_PUBLIC_SITE_URL=https://<OWNER_DOMAIN>`
   - توجه: `mediaRemotePatterns()` در [next.config.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/next.config.ts#L7-L28) دامنه مدیا را هنگام `npm run build` از `NEXT_PUBLIC_API_URL` استخراج می‌کند.
3. **بیلد و اجرا تحت `systemd` یا `pm2`:**
   ```bash
   npm ci
   npm run build
   npm run start -- -p 3000 -H 127.0.0.1
   ```

---

## ۴. Nginx، HTTPS/TLS و امنیت کوکی‌ها

- ریدایرکت پورت `80` به `443` با گواهی TLS معتبر (مثلاً Let's Encrypt / Certbot).
- ارسال هدر `X-Forwarded-Proto https` مطابق `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` در `production.py`.
- هدایت `/api/` و `/admin/` به `http://127.0.0.1:8000`، سرو مستقیم `/static/` و `/media/` با `alias`، و هدایت سایر مسیرها به `http://127.0.0.1:3000`.
- تنظیم `client_max_body_size 20M;` و `proxy_read_timeout 60s;` (برای تولید PDF و خروجی اکسل).
- تنظیم `SECURE_SSL_REDIRECT=True`، `SESSION_COOKIE_SECURE=True`، `CSRF_COOKIE_SECURE=True` و `SECURE_HSTS_SECONDS=31536000` در `production.py` فعال است؛ بنابراین سایت روی HTTPS با دامنه واقعی به‌درستی با کوکی‌های `HttpOnly` و `SameSite=Lax` کار خواهد کرد.

---

## ۵. Backup، Restore، Migration Rollback و مانیتورینگ پایه

1. **پیش از هر Migration:**
   ```bash
   pg_dump -Fc -U <OWNER_DB_USER> <OWNER_DB_NAME> > /var/backups/abarenergy/pre_migrate_$(date +%F_%H%M).dump
   ```
   و همگام‌سازی پوشه `AbrEnergy/media/`.
2. **بازگشت (Rollback) در صورت خطای Migration:** توقف Gunicorn، اجرای `python manage.py migrate <app> <previous_migration>` یا بازیابی کامل با `pg_restore --clean --if-exists`.
3. **لاگ و پایش:** بررسی لاگ‌های `journalctl -u abarenergy-api`، `journalctl -u abarenergy-web` (یا `pm2 logs`)، لاگ‌های Nginx و پایش دوره‌ای `GET https://<OWNER_DOMAIN>/api/v1/health/`.
4. **چک اجباری روی Linux پیش از Go-Live:** تولید و بازبینی بصری یک PDF فارسی/عربی/انگلیسی برای اطمینان از رندر صحیح فونت‌های `Vazirmatn` (`INF-03`).
