# گزارش نهایی فاز ۳۰ — آماده‌سازی دامنه `abarenergy.com` و استقرار روی VPS

**Verdict نهایی:** `PASS WITH LIMITATIONS`
*(تمام تنظیمات کد، قالب‌های استقرار، تست‌های بک‌اند و فرانت‌اند و Build پروداکشن در محیط محلی با موفقیت پاس شدند؛ اما راه‌اندازی واقعی روی VPS اوبونتو، `nginx -t`، صدور گواهی SSL و تست زنده دامنه `abarenergy.com` به دلیل محدودیت «عدم Deploy و عدم اتصال به VPS در این فاز» پس از تنظیم DNS توسط مالک روی سرور واقعی انجام خواهد شد.)*

---

## الان دقیقاً چه چیزهایی آماده است و من چه کارهایی باید انجام بدهم؟

پروژه از نظر کد، تنظیمات دامنه `https://abarenergy.com`، امنیت کوکی‌ها/JWT، مسیریابی same-origin (`/api/` به جنگو و بقیه مسیرها به Next.js)، فایل‌های Nginx و systemd و اسکریپت‌های چک و تست آماده است و بدون هیچ تغییری در منطق محاسبات خورشیدی یا داده‌های واقعی، تمام تست‌های محلی را پاس کرده است.

### ۱. آماده و تست‌شده (در مخزن کد و محیط محلی)
- **تنظیمات دامنه و یکپارچه‌سازی URLها:**
  - مقدار پیش‌فرض `SiteSettings.site_url` در `AbrEnergy/apps/core/models.py` و fallback در `AbrEnergy/apps/calculator/output_presenter.py` به `https://abarenergy.com` به‌روزرسانی شد و migration آن (`0004_alter_sitesettings_site_url.py`) ساخته شد (بدون اجرا روی دیتابیس پروداکشن).
  - fallback کامپوننت QR Code در فرانت‌اند (`QrCodeSvg.tsx`) و لینک‌های `abr-energy-frontend/public/llms.txt` به `https://abarenergy.com` اصلاح شد.
- **پیکربندی Production بک‌اند و فرانت‌اند:**
  - افزودن `LOGGING` استاندارد به `AbrEnergy/config/settings/production.py` برای ثبت لاگ‌ها در `journald`.
  - به‌روزرسانی `.env.example` بک‌اند و فرانت‌اند و قالب‌های `deploy/.env.backend.production.example` و `deploy/.env.frontend.production.example` برای دامنه `abarenergy.com`.
- **زیرساخت Nginx، systemd، Logrotate و اسکریپت‌ها:**
  - `deploy/nginx/abarenergy.conf`: ریدایرکت HTTP->HTTPS و `www.abarenergy.com`->`https://abarenergy.com`، مسیریابی `/api/` و `/admin/` به Gunicorn، `/static/` و `/media/` مستقیم از دیسک، جلوگیری از کش شدن پاسخ‌های خصوصی/احراز هویت، و هدایت بقیه مسیرها به Next.js.
  - `deploy/systemd/abarenergy-backend.service` (تیون‌شده با `--workers 2 --threads 2 --timeout 120` برای VPS کم‌مصرف) و `deploy/systemd/abarenergy-frontend.service`.
  - `deploy/logrotate/abarenergy` برای چرخش خودکار لاگ‌ها.
  - `deploy/scripts/preflight.sh` (بررسی پیش‌نیازهای VPS قبل از اجرا) و `deploy/scripts/smoke-test.sh` (تست زنده پس از استقرار).
- **تست‌های پاس‌شده (محلی):**
  - بک‌اند: `manage.py check`، `makemigrations --check`، `check --deploy --settings=config.settings.production` (بدون اخطار امنیتی)، و **693 تست pytest پاس‌شده**.
  - فرانت‌اند: `tsc --noEmit`، `eslint` (۰ خطا)، **896 تست Vitest پاس‌شده** (در ۱۲۸ فایل)، و `next build` پروداکشن با متغیرهای `https://abarenergy.com`.

### ۲. نیازمند انجام توسط مالک
1. بررسی رکوردهای فعلی DNS دامنه `abarenergy.com` (به‌خصوص `MX` و `TXT`) و ثبت دو رکورد `A` برای `@` و `www` به IP `2.188.205.135` طبق `docs/reports/phase-30/dns-owner-handoff-fa.md`.
2. کامیت و پوش کردن تغییرات توسط خودتان در Git (طبق محدودیت فاز، هیچ عملیات Git انجام نشده است).
3. ساخت `.env` بک‌اند و `.env.production` فرانت‌اند روی VPS و قرار دادن `SECRET_KEY` و `DB_PASSWORD` واقعی.
4. ورود به پنل ادمین (`https://abarenergy.com/fa/admin/settings`) پس از استقرار و ثبت دقیق `https://abarenergy.com` در فیلد `site_url` (و تأیید لوگو).

### ۳. نیازمند بررسی روی VPS واقعی (Ubuntu 24.04 — `2.188.205.135`)
1. نصب بسته‌های سیستم، ساخت Swap 2GB، PostgreSQL 16، Redis، Nginx و Certbot.
2. اجرای `manage.py migrate` (فقط پس از Backup و تأیید شما) و `collectstatic`.
3. اجرای `nginx -t`، دریافت گواهی SSL با `certbot` و تست `certbot renew --dry-run`.
4. اجرای `bash /opt/abarenergy/deploy/scripts/preflight.sh` و `bash /opt/abarenergy/deploy/scripts/smoke-test.sh`.
5. تست عملی دانلود PDF، Energy Card PNG، اسکن QR Code و ورود/خروج ادمین روی دامنه واقعی.

---

## ترتیب اجرایی پیشنهادی پس از تأیید DNS

1. **تنظیم DNS:** ثبت رکوردهای `A` برای `abarenergy.com` و `www.abarenergy.com` روی `2.188.205.135` و بررسی با `nslookup abarenergy.com 8.8.8.8`.
2. **آماده‌سازی VPS (مراحل ۱ تا ۱۰ راهنمای `deployment-guide-fa.md`):** اتصال SSH، ساخت Swap 2GB، نصب Python 3.12، Node.js 20، PostgreSQL 16، Redis، Nginx و کلون کردن پروژه در `/opt/abarenergy`.
3. **تنظیم دیتابیس و `.env` (مراحل ۷ و ۱۱):** ساخت دیتابیس `abrenv_prod` و کاربر `abrenv_user`، پر کردن `SECRET_KEY` و `DB_PASSWORD` در `.env` و `.env.production`.
4. **آماده‌سازی بک‌اند و فرانت‌اند (مراحل ۱۲ تا ۱۶):** اجرای `migrate`، `collectstatic`، `npm ci && npm run build`، و فعال‌سازی سرویس‌های `systemd`.
5. **فعال‌سازی Nginx و دریافت SSL (مراحل ۱۷ تا ۱۹):** دریافت گواهی Let's Encrypt با `certbot` و فعال‌سازی `deploy/nginx/abarenergy.conf`.
6. **تنظیم نهایی و تست (مراحل ۲۰ تا ۲۲):** ثبت `https://abarenergy.com` در `SiteSettings` پنل مدیریت، اجرای `preflight.sh` و `smoke-test.sh`، و فعال‌سازی کرون Backup روزانه.

---

## فهرست مستندات تولیدشده در `docs/reports/phase-30/`
- `domain-configuration-audit.md`
- `backend-production-config.md`
- `frontend-production-config.md`
- `postgresql-production-readiness.md`
- `vps-requirements.md`
- `nginx-systemd-configuration.md`
- `deployment-guide-fa.md`
- `dns-owner-handoff-fa.md`
- `security-preflight.md`
- `test-results.md`
- `phase-30-final-report-fa.md`
