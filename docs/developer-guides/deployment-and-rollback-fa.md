# راهنمای استقرار و بازگشت به نسخه قبل (Deployment & Rollback)

> [!WARNING]
> بر اساس تصمیم نهایی Release Gate در **فاز ۲۳.۵** (`docs/reports/phase-23.5/release-gate.md`)، وضعیت استقرار Production در حال حاضر **`BLOCKED ON INFRASTRUCTURE VERIFICATION`** است. صرفاً عبور تست‌های محلی Windows به معنای آمادگی استقرار Production نیست.

---

## ۱. ماتریس وضعیت تایید محیط‌ها (اجباری)

| محیط / بخش | وضعیت تایید | شواهد و توضیحات دقیق |
|---|---|---|
| **توسعه محلی Windows** | **VERIFIED (PASS)** | `manage.py check`, `makemigrations --check`, `pytest` (`660 passed`), `tsc`, `lint`, `vitest` (`883 passed`), `next build`, و E2E زنده Playwright همگی در Windows تایید شده‌اند. |
| **Linux Host / Runner** | **NOT VERIFIED** | به دلیل نبود Docker و توزیع Linux/WSL در میزبان توسعه فعلی، هیچ تست یا بیلدی روی Linux اجرا نشده است. |
| **Docker Backend (`Dockerfile` و `docker-compose.prod.yml`)** | **NOT VERIFIED** | بررسی استاتیک و اصلاح `bleach` در `requirements/production.txt` انجام شده، اما بیلد واقعی ایمیج و اجرای Compose انجام نشده است. |
| **کانتینر Frontend (`abr-energy-frontend/`)** | **BLOCKED (فاقد Dockerfile)** | پوشه `abr-energy-frontend/` فاقد `Dockerfile` است و در `AbrEnergy/docker-compose.prod.yml` تعریف نشده است. |
| **رندر PDF در Linux با فونت `Vazirmatn`** | **NOT VERIFIED** | فایل‌های نمونه `fa`/`ar`/`en` در Windows تایید شده‌اند، اما رندر در کانتینر Linux و بازبینی بصری آن انجام نشده است. |
| **محیط Staging** | **NOT VERIFIED** | دسترسی به سرور Staging وجود نداشته است. |
| **محیط Production** | **NOT VERIFIED** | تنظیم `.env` واقعی، HTTPS، کوکی‌های امن، CORS/CSRF دامنه واقعی، `migrate` و Backup/Restore تایید نشده‌اند. |

---

## ۲. گام‌های پیش‌نیاز روی سرور/رانر Linux پیش از Go-Live
*(این دستورات نیازمند زیرساخت Linux/Docker هستند و در این فاز اجرا نشده‌اند)*:

1. **اعتبارسنجی Compose و بیلد ایمیج Backend:**
   ```bash
   docker compose -f AbrEnergy/docker-compose.prod.yml config
   docker build -f AbrEnergy/docker/Dockerfile -t abarenergy-backend:rc AbrEnergy/
   ```
2. **تایید سرویس‌های پشته (`db`, `redis`, `django`, `celery_worker`, `celery_beat`, `nginx`):**
   - بررسی پاسخ `200 OK` از `GET /api/v1/health/`.
   - بررسی ایمپورت ماژول‌های `bleach, reportlab, arabic_reshaper, bidi` داخل کانتینر `django`.
   - تولید و بازبینی بصری PDFهای `fa`, `ar`, `en` با فونت `Vazirmatn-Regular.ttf` و `Vazirmatn-Bold.ttf` داخل کانتینر Linux.
3. **تکمیل استقرار Frontend:**
   - افزودن `Dockerfile` برای `abr-energy-frontend/` یا تعریف سرویس Node.js/PM2 پشت Nginx با `NEXT_PUBLIC_API_URL` و `NEXT_PUBLIC_SITE_URL` دامنه واقعی.
4. **امنیت، HTTPS، CORS و CSRF:**
   - تنظیم `SECRET_KEY` قوی، `ALLOWED_HOSTS` دامنه واقعی، گواهی HTTPS، `CORS_ALLOWED_ORIGINS` و `CSRF_TRUSTED_ORIGINS`.
   - تنظیم دقیق `NUM_PROXIES` متناسب با لایه‌های پروکسی واقعی (پیش‌فرض `1`) برای صحت `Throttling` در محیط چندکارگری Redis.
5. **فایل‌های Static و Media:**
   - اجرای `collectstatic --noinput` (تعریف‌شده در `docker-compose.prod.yml`) و اطمینان از مانت شدن حجم‌های `static_volume` و `media_volume` توسط Nginx.
6. **پایگاه داده و بکاپ:**
   - گرفتن بکاپ کامل (`pg_dump`) پیش از اجرای `python manage.py migrate --noinput`.
   - تست عملی بازیابی (Restore) بکاپ روی دیتابیس آزمایشی (`db_backups` در Compose تعریف شده اما تست نشده است).

---

## ۳. رویه بازگشت به نسخه قبل (Rollback Procedure)
1. توقف پذیرش ترافیک یا تغییر تگ ایمیج به نسخه پایدار قبلی.
2. در صورت انجام Migration جدید که با نسخه قبلی ناسازگار است، بازگردانی بکاپ PostgreSQL تهیه‌شده پیش از استقرار (یا اجرای `migrate <app> <previous_migration>` فقط در صورت نبود تغییر مخرب اسکیما).
3. راه‌اندازی مجدد سرویس‌های `django`, `celery_worker`, `celery_beat` و تایید `/api/v1/health/`.

---

## مستندات مرتبط
- [گزارش نهایی Release Gate (فاز ۲۳.۵)](../reports/phase-23.5/release-gate.md)
- [فهرست تکمیل محصول (Phase 24.4)](../reports/phase-24.4/product-completion-backlog-final.md)
- [مرجع متغیرهای محیطی](../reference/environment-variables-reference-fa.md)
- [مرجع محدودیت‌های شناخته‌شده و موارد معوق](../reference/known-limitations-and-deferred-items-fa.md)
