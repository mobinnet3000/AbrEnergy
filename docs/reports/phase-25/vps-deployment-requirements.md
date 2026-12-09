# پیش‌نیازهای استقرار روی VPS (VPS Deployment Requirements) — Phase 25

**تاریخ:** 2026-12-08  
**مخاطب:** مالک پروژه (استقرار شخصی روی VPS بدون اجبار به استفاده از Docker)

> [!IMPORTANT]
> این سند صرفاً نیازمندی‌های فنی و عملیاتی استقرار روی VPS را مستند می‌کند و هیچ مقدار محرمانه (Secret، رمز عبور، توکن یا اطلاعات سرور واقعی) در آن قرار ندارد.

---

## ۱. نیازمندی‌های عمومی (مستقل از روش استقرار)

1. **پایگاه داده PostgreSQL:** نسخه پشتیبانی‌شده (PostgreSQL 15/16) با دسترسی کاربر برنامه و اجرای `python manage.py migrate` پیش از راه‌اندازی ترافیک.
2. **Redis:** مورد نیاز برای Cache مشترک بین Workerهای Gunicorn جهت همگام‌سازی Rate Limiting (`config/settings/production.py`) و همچنین صف Celery (`CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`).
3. **دامنه و HTTPS (TLS):**
   - دامنه اصلی سایت (مثلاً `https://<domain>`) و زیر‌دامنه یا مسیر API (مثلاً `https://<api-domain>/api/v1`).
   - فعال بودن `HTTPS` الزامی است؛ زیرا `config/settings/production.py` مقادیر `SECURE_SSL_REDIRECT = True`، `SESSION_COOKIE_SECURE = True`، `CSRF_COOKIE_SECURE = True` و `HSTS` را فعال می‌کند.
4. **متغیرهای محیطی Backend (`.env` بر پایه `AbrEnergy/.env.example`):**
   - `DJANGO_SETTINGS_MODULE=config.settings.production`
   - `DEBUG=False`
   - `SECRET_KEY` (مقدار تصادفی قوی؛ مقدار پیش‌فرض توسعه توسط `assert_production_secret` رد می‌شود)
   - `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `SITE_URL`, `NUM_PROXIES`
   - تنظیمات دیتابیس (`DB_ENGINE=postgresql`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`)
   - تنظیمات Redis (`REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`)
5. **متغیرهای محیطی Frontend (`.env.production` بر پایه `abr-energy-frontend/.env.example`):**
   - `NEXT_PUBLIC_API_URL=https://<api-domain>/api/v1`
   - `NEXT_PUBLIC_SITE_URL=https://<domain>`
6. **داده‌های اولیه (Seeding) و فایل‌های Media/Static:**
   - اجرای `python manage.py collectstatic --noinput`
   - واردسازی داده‌های شهرها/زون‌ها و کاتالوگ اولیه (در صورت خالی بودن دیتابیس هدف)
   - تنظیم دسترسی نوشتن روی پوشه `media/` برای آپلودهای CMS و فایل‌های خروجی.

---

## ۲. نیازمندی‌های مخصوص Linux VPS (استقرار مستقیم بدون Docker)

### ۲.۱. بسته‌های سیستمی Linux (Ubuntu/Debian)
بر اساس `AbrEnergy/docker/Dockerfile` و `requirements/production.txt`:
- **Python 3.12+** (یا 3.12 تا 3.14 مطابق تست محیط توسعه) به‌همراه `python3-venv` و `pip`
- **کتابخانه‌های سیستمی مورد نیاز پکیج‌های پایتون:**
  - `gcc`, `libpq-dev` (برای `psycopg2-binary`)
  - `libjpeg-dev`, `zlib1g-dev`, `libpng-dev` (برای `Pillow`)
  - `libmagic1` (برای `python-magic` جهت اعتبارسنجی فایل‌های آپلودی)
  - `fonts-dejavu-core` (پشتیبان فونت در کنار فونت‌های `Vazirmatn-Regular.ttf` و `Vazirmatn-Bold.ttf` که داخل `AbrEnergy/apps/calculator/fonts/` بسته‌بندی شده‌اند)
- **Node.js 20 LTS+** و `npm` برای بیلد و اجرای Next.js (`npm ci && npm run build && npm run start`).
- **Reverse Proxy:** Nginx (با تنظیم هدر `X-Forwarded-Proto: https` مطابق `SECURE_PROXY_SSL_HEADER`).

### ۲.۲. نکات مهم سازگاری وابستگی‌ها
- در `AbrEnergy/requirements/base.txt` و `production.txt` نسخه `django>=5.0,<5.1` قید شده است، در حالی که تست‌های محلی این فاز با Django `5.2.16` اجرا شده‌اند. پیش از استقرار نهایی، مالک باید هنگام نصب `requirements/production.txt` روی Linux VPS اطمینان حاصل کند که نسخه نصب‌شده بدون خطا مهاجرت‌ها و تست دود (Smoke Test) را عبور می‌دهد.

---

## ۳. مواردی که مالک باید شخصاً روی VPS انجام دهد

1. آماده‌سازی سرور Linux، نصب PostgreSQL، Redis، Nginx، Python و Node.js (یا Docker Engine در صورت تمایل).
2. تنظیم DNS، گواهی SSL (مانند Let's Encrypt) و پیکربندی Nginx برای هدایت `/api/` و `/media/` به Gunicorn و سایر مسیرها به Next.js.
3. ساخت فایل‌های `.env` و `.env.production` با مقادیر واقعی Production.
4. اجرای `migrate`، `collectstatic` و بررسی تولید یک فایل PDF نمونه در محیط Linux (`INF-03`).
5. تنظیم Cronjob یا اسکریپت بکاپ منظم (`pg_dump` برای دیتابیس و پشتیبان‌گیری از `media/`) و تست یک‌باره Restore.
6. اجرای یک Smoke Test پس از راه‌اندازی (ورود، محاسبه‌گر، ذخیره تاریخچه، دانلود PDF و Energy Card).
