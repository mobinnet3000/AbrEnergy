# ممیزی آماده‌سازی استقرار روی VPS (VPS Readiness Audit) — Phase 26

**تاریخ:** 2026-12-08 | **مالکیت استقرار:** شخص مالک پروژه (Docker اجباری نیست)

> [!IMPORTANT]
> هیچ اتصال به VPS، دستور SSH، تغییر DNS، تنظیم گواهی TLS یا تغییر دیتابیس واقعی انجام نشده است. این سند صرفاً نیازمندی‌های فنی تاییدشده از کد فعلی را برای استقرار مستقیم (یا Docker به انتخاب مالک) مستند می‌کند.

---

## ۱. پیش‌نیازهای Backend (Django + Gunicorn + PostgreSQL + Redis)

بر اساس [production.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/production.py)، [base.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/base.py) و [production.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/requirements/production.txt):

1. **نسخه Python و Django:**
   - محیط توسعه با **Python 3.14.6** و **Django 5.2.16** تست شده است.
   - در `requirements/production.txt` قید `django>=5.0,<5.1` ثبت شده است؛ روی VPS لینوکس باید پیش از Go-Live تطابق نسخه نصب‌شده و عبور تست دود بررسی شود.
2. **دیتابیس PostgreSQL و Redis:**
   - PostgreSQL 15/16 با اجرای `python manage.py migrate` پیش از ترافیک.
   - Redis الزامی برای Cache مشترک بین Workerهای Gunicorn (`django.core.cache.backends.redis.RedisCache`) جهت همگام‌سازی Rate Limiting و صف Celery.
3. **تنظیمات اجباری امنیتی در `.env` (بدون ثبت مقدار واقعی):**
   - `DJANGO_SETTINGS_MODULE=config.settings.production`
   - `DEBUG=False`
   - `SECRET_KEY` (مقدار قوی و غیرپیش‌فرض؛ توسط `assert_production_secret` بررسی می‌شود)
   - `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `SITE_URL`, `NUM_PROXIES`
   - `SECURE_SSL_REDIRECT = True`, `SESSION_COOKIE_SECURE = True`, `CSRF_COOKIE_SECURE = True`, `SECURE_HSTS_SECONDS = 31536000`
4. **اجرا با Gunicorn (استقرار مستقیم بدون Docker):**
   - `gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 4` (تحت `systemd`)
   - اجرای `python manage.py collectstatic --noinput`
   - دسترسی نوشتن روی `AbrEnergy/media/` برای کاربر سرویس Gunicorn
   - **Health Check Endpoint:** مسیر `/api/v1/health/` (ثبت‌شده در [api_v1.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/api_v1.py#L6))

---

## ۲. پیش‌نیازهای Frontend (Next.js 15 + Node.js)

بر اساس [package.json](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/package.json) و [next.config.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/next.config.ts):

1. **نسخه Node.js:** Node.js 20 LTS یا 24 LTS (تست‌شده با `v24.18.0` و `npm 12.0.2`).
2. **متغیرهای محیطی زمان بیلد (`.env.production`):**
   - `NEXT_PUBLIC_API_URL=https://<domain>/api/v1` (یا زیردامنه API)
   - `NEXT_PUBLIC_SITE_URL=https://<domain>`
   - **نکته مهم:** تابع `mediaRemotePatterns()` در `next.config.ts` دامنه `NEXT_PUBLIC_API_URL` را در زمان بیلد برای `next/image` پیکربندی می‌کند؛ بنابراین `.env.production` باید **پیش از** `npm run build` آماده باشد.
3. **فرمان ساخت و اجرا (مستقیم یا با PM2 / systemd):**
   - `npm ci && npm run build`
   - `npm run start` (اجرای `next start` روی پورت محلی مثلاً `3000` پشت Nginx)
   - استفاده از PM2 اختیاری است و در صورت تمایل با `pm2 start npm --name "abarenergy-web" -- start` کاملاً سازگار است.

---

## ۳. نیازمندی‌های Nginx و HTTPS

- **HTTPS و هدایت خودکار:** ریدایرکت پورت `80` به `443` با گواهی TLS (مانند Let's Encrypt)؛ ارسال هدر `X-Forwarded-Proto $scheme` مطابق `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`.
- **Reverse Proxy:**
  - مسیر `/api/` و `/admin/` (در صورت نیاز) به `http://127.0.0.1:8000` (Gunicorn)
  - مسیر `/static/` و `/media/` سرو مستقیم فایل‌های استاتیک و مدیا توسط Nginx با `alias`
  - سایر مسیرها به `http://127.0.0.1:3000` (Next.js)
- **محدودیت حجم درخواست و Timeout:** تنظیم `client_max_body_size` متناسب با آپلود فایل‌های CMS/کاتالوگ (مثلاً `20M`) و `proxy_read_timeout` حداقل `60s` برای تولید PDF و خروجی اکسل.
- **هدرهای امنیتی:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (یا `SAMEORIGIN` در صورت نیاز)، `Referrer-Policy: strict-origin-when-cross-origin`.
- **WebSocket:** نیاز فعلی برای WebSocket در نسخه اول وجود ندارد.

---

## ۴. بررسی PDF و فونت‌ها در Linux

بر اساس [pdf_service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/pdf_service.py#L57-L125) و پوشه `AbrEnergy/apps/calculator/fonts/`:

- فونت‌های `Vazirmatn-Regular.ttf` (122,752 بایت)، `Vazirmatn-Bold.ttf` (123,036 بایت) و فایل مجوز `OFL.txt` همراه پروژه بسته‌بندی شده‌اند.
- منطق `get_font_family_candidates()` ابتدا مسیر داخلی `app_dir / "fonts"` را بارگذاری و در PDF **Embed** می‌کند و از `arabic_reshaper` + `python-bidi` برای شکل‌دهی RTL استفاده می‌نماید؛ بنابراین **وابستگی پنهان به فونت‌های Windows وجود ندارد**.
- با این حال، به‌دلیل در دسترس نبودن سرور Linux در فاز ۲۶، **تست رندر واقعی PDF (`fa`/`ar`/`en`) روی محیط Linux (`INF-03`) اجرا نشده است** و باید پیش از Go-Live روی VPS مقصد انجام و بازبینی بصری شود.

---

## ۵. روش Backup و Restore (مستندسازی بدون اجرا روی دیتابیس واقعی)

1. **پیش از هر Migration:** تهیه بکاپ کامل PostgreSQL با `pg_dump -Fc` و کپی پوشه `AbrEnergy/media/`.
2. **زمان‌بندی پیشنهادی (Cron):** بکاپ روزانه دیتابیس و همگام‌سازی دوره‌ای `media/` همراه با نگهداری چرخه‌ای (مثلاً ۷ روز روزانه + ۴ هفته هفتگی).
3. **راستی‌آزمایی بکاپ:** تست دوره‌ای `pg_restore` روی دیتابیس آزمایشی مجزا و بررسی غیرصفر بودن حجم فایل بکاپ.
