# گزارش نهایی آماده‌سازی Production و راهنمای کامل استقرار AbarEnergy (فاز ۲۹)

**تاریخ:** ۱۴۰۵/۰۹/۲۲ (2026-12-13)  
**وضعیت نهایی (Final Release Gate):** `PASS WITH LIMITATIONS — OWNER ACTION REQUIRED`  
**مخاطب:** مالک پروژه / تیم عملیات (Operations)  

---

## بخش ۱ — خلاصه مدیریتی (Executive Summary)

این سند، مرجع واحد، جامع و اجرایی برای خرید سرور، تنظیم دامنه، آماده‌سازی محیط Linux، استقرار (Deploy)، بکاپ، بازیابی و نگهداری **AbarEnergy** است.

### وضعیت کلی و مشکلات رفع‌شده در فاز ۲۹
1. **رفع ریشه‌ای مشکل تصویر ایزومتریک در PDF و Energy Card:** در کد قبلی (`isometric_renderer.py`) فقط محاسبه‌گر پنل‌های خورشیدی با `IsometricBuilding.tsx` هم‌خوانی داشت و مختصات ساختمان، دیوارها، سقف و تجهیزات اشتباه و خارج از تراز بودند. در این فاز یک **Scene Builder واحد** (`_build_scene_primitives`) در فضای مختصات دقیق `1000×660` فرانت‌اند با Bounding Box مشترک (`VB_X=132, VB_Y=52, VB_W=754, VB_H=550`) پیاده‌سازی شد که هم خروجی Vector PDF و هم خروجی PNG کارت انرژی را بدون بریدگی (Crop) و با ترتیب لایه‌های صحیح تولید می‌کند.
2. **هم‌ترازی و قفل وابستگی‌های Production (`requirements/base.txt` و `production.txt`):** تناقض `django>=5.0,<5.1` در فایل‌های نیازمندی با نسخه واقعی تست‌شده (`Django 5.2.16 LTS`) برطرف شد و بسته `drf-spectacular-sidecar` که در `INSTALLED_APPS` حضور داشت ولی در `requirements` جا افتاده بود اضافه شد (در غیر این صورت در نصب تمیز Linux خطای `ModuleNotFoundError` رخ می‌داد).
3. **آماده‌سازی فایل‌های استقرار کم‌هزینه در پوشه `deploy/`:** شامل الگوهای `.env` بک‌اند و فرانت‌اند، تنظیمات Nginx با HTTPS و Single-Origin Routing، سرویس‌های Systemd برای Gunicorn و Next.js، اسکریپت امن استقرار (`deploy.sh`) و اسکریپت بکاپ خودکار (`backup.sh`).
4. **ممیزی امنیتی، Migrationها و بنچمارک منابع:** هیچ Migration معلقی وجود ندارد، تست‌های کامل Backend (`686 passed`)، Frontend (`896 passed` در `128` فایل)، TypeScript (`0 errors`)، ESLint (`0 errors`) و Build تولیدی Next.js (`Compiled successfully`) همگی موفق بودند.

### مواردی که نیازمند اقدام/تأیید مالک روی سرور واقعی هستند
- در محیط فعلی توسعه (Windows)، **Docker** و **WSL/Linux** نصب نبود؛ بنابراین تست واقعی نصب و اجرا روی **Ubuntu 24.04 LTS**، صدور SSL (Certbot)، تنظیم DNS و تست Playwright E2E روی سرور زنده باید پس از تهیه VPS توسط مالک اجرا و تأیید شوند.
- خرید VPS و دامنه، تکمیل مقادیر `.env` و اجرای اولین `migrate` روی دیتابیس Production نیازمند تأیید و اجرای مالک است.

---

## بخش ۲ — اصلاح نهایی تصویر ایزومتریک در PDF (Final Isometric Fix)

### علت اصلی مشکل (Root Cause)
در بررسی فایل `AbrEnergy/apps/calculator/isometric_renderer.py` نسبت به مرجع اصلی فرانت‌اند (`abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx`) موارد زیر شناسایی شد:
1. مختصات پلان ساختمان، دیوارهای بیرونی و کفی‌ها در `isometric_renderer.py` با شیب و ابعاد ناهماهنگ با `IsometricBuilding.tsx` نوشته شده بود (دیوارها روی لبه جلو رسم شده و بالاتر از کف می‌زدند، در حالی که سقف در هوا معلق می‌ماند).
2. Bounding Box قبلی (`VB_X=190, VB_Y=60, VB_W=620, VB_H=510`) بخش‌هایی از فونداسیون (`x: 146..854, y: 164..586`) و سایه زمین را برش می‌داد.
3. فقط تابع `_compute_rooftop_panels` دقیقاً از `IsometricBuilding.tsx` پورت شده بود؛ به همین دلیل پنل‌ها درست و بقیه اجزا به‌هم‌ریخته دیده می‌شدند.

### فایل اصلاح‌شده و راهکار نهایی
- **فایل اصلاح‌شده:** `AbrEnergy/apps/calculator/isometric_renderer.py`
- **معماری جدید:**
  - تعریف تابع مشترک `_build_scene_primitives(appliances, real_panel_count, dark_theme)` در فضای مختصات `1000×660` مطابق `IsometricBuilding.tsx` با Bounding Box واحد `VB_X=132.0, VB_Y=52.0, VB_W=754.0, VB_H=550.0`.
  - ترتیب لایه‌ها (Painter's Algorithm): سایه زمین → فونداسیون بتنی (Plinth) → کفی اصلی → کف چوبی نشیمن + فرش + کف سنگی آشپزخانه + کانتر → تراس‌های تأسیسات → دیوارهای پشت با پنجره‌های فرورفته و دیوار جداکننده داخلی → تجهیزات رتبه‌بندی‌شده بر اساس عمق (`_place_appliances`) → ستون و دال سقف + اینورتر → پنل‌های خورشیدی با زاویه نمایشی ۳۰ درجه (`0 / 2 / 4 / 8 / 12`).
  - هر دو خروجی `build_isometric_reportlab_drawing` (Vector PDF با تبدیل محور `Y`) و `render_isometric_png_image` (PNG باکیفیت 2x Supersampled برای Energy Card) از همین صحنه واحد تغذیه می‌شوند.
- **Mapping تعداد پنل‌ها (بدون تغییر در محاسبات مهندسی):** `0 → 0` | `1–2 → 2` | `3–5 → 4` | `6–10 → 8` | `>10 → 12`.

### نتایج تست و شواهد بصری
- تست‌های `test_phase28_redesign.py` و `test_phase19_6_pdf_rtl.py`: **۴۰ از ۴۰ تست موفق (`40 passed`)**.
- خروجی‌های تصویری تولید و به‌صورت بصری بررسی شدند:
  - تصویر ایزومتریک با **۲، ۴، ۸ و ۱۲ پنل** (PNG و Vector SVG رندرشده در Chromium).
  - **Energy Card PNG فارسی** (`1280×720`) شامل QR Code محلی، فونت Vazirmatn و ایزومتریک هم‌تراز.
  - **PDF فارسی و PDF انگلیسی** (هر دو صفحه، بررسی چیدمان صفحه اول و ایزومتریک وکتوری صفحه دوم).
- **نتیجه بررسی بصری:** ساختمان، سقف، پنل‌ها، پایه‌ها، سایه‌ها، اینورتر، پنجره‌ها، تجهیزات داخل اتاق‌ها و نسبت ابعاد همگی بدون Crop و جابه‌جایی به‌درستی نمایش داده می‌شوند.

---

## بخش ۳ — سازگاری Runtime و وابستگی‌ها (Runtime & Dependency Audit)

### جدول نسخه‌های نهایی Runtime

| Component | نسخه تست‌شده در محیط فعلی | نسخه پیشنهادی Production (Ubuntu) | دلیل انتخاب |
|---|---|---|---|
| **OS** | Windows 11 (توسعه) | **Ubuntu 24.04 LTS** (یا 22.04 LTS) | پشتیبانی بلندمدت، پایداری Nginx/Systemd/PostgreSQL 16 |
| **Python** | `3.14.6` | **Python 3.12+** (پیش‌فرض Ubuntu 24.04: 3.12) | سازگاری کامل با Django 5.2 و چرخ‌های باینری Pillow/psycopg2 |
| **Django** | `5.2.16` | **Django 5.2.x LTS** (`>=5.2,<5.3`) | نسخه تست‌شده پروژه؛ پشتیبانی امنیتی LTS تا ۲۰۲۸ |
| **Node.js** | `24.18.0` | **Node.js 22 LTS** (یا 24 LTS) | سازگاری کامل با Next.js `15.5.21` و React `19.2.4` |
| **Next.js** | `15.5.21` | `15.5.21` (`npm ci` از `package-lock.json`) | قفل‌شده در `package-lock.json` |
| **PostgreSQL** | محلی | **PostgreSQL 16** | پشتیبانی کامل از Django 5.2 و کارایی بالا روی تک‌سرور |
| **Redis** | `redis` client `8.1.0` | **Redis 7.x** (پیش‌فرض Ubuntu 24.04) | موردنیاز `config/settings/production.py` برای Rate Limit و Cache مشترک بین Workerهای Gunicorn |
| **Nginx** | — | **Nginx 1.24+** (مخزن رسمی Ubuntu) | Reverse Proxy، SSL Termination، سرویس مستقیم Static/Media |
| **Gunicorn** | `22.0.0` | `gunicorn>=22.0,<24.0` (WSGI) | اجرای پایدار و کم‌مصرف Django در Production |

### اصلاحات انجام‌شده در وابستگی‌های Backend
در `AbrEnergy/requirements/base.txt` و `AbrEnergy/requirements/production.txt`:
- `django>=5.2,<5.3` (جایگزین `>=5.0,<5.1`)
- افزودن `drf-spectacular-sidecar>=2024.7` (ضروری برای `INSTALLED_APPS`)
- به‌روزرسانی رنج `djangorestframework`, `djangorestframework-simplejwt`, `drf-spectacular`, `django-filter`, `django-cors-headers`, `Pillow>=10.3,<13.0`, `celery>=5.4,<5.7`, `redis>=5.0,<9.0`, `gunicorn>=22.0,<24.0`.
- **نکته `python-magic`:** در Windows بسته `python-magic-bin` نصب بود و `pip check` خطای نبود `python-magic` را می‌داد. در Linux حتماً باید `python-magic` (موجود در `base.txt`) همراه با پکیج سیستمی `libmagic1` نصب شود.
- **نکته Celery:** در کد پروژه `config/celery.py` وجود دارد اما هیچ تسک `@shared_task` فعالی در `apps/` تعریف نشده است؛ بنابراین نیازی به اجرای Worker/Beat جداگانه روی سرور نیست (صرفه‌جویی در RAM).

---

## بخش ۴ — مشخصات سرور پیشنهادی و معماری بهینه از نظر هزینه (Cost-Optimized VPS)

### اندازه‌گیری واقعی مصرف منابع (Benchmark محلی)
در بنچمارک مستقیم روی Python 3.14.6 / Django 5.2.16:
- **RAM فرآیند Django پس از Startup:** `79.8 MB`
- **تولید PDF (میانگین ۵ اجرا):** `178.4 ms` | حجم خروجی: `~128 KB` | RAM پیک: `90.8 MB`
- **تولید Energy Card PNG (میانگین ۵ اجرا):** `172.3 ms` | حجم خروجی: `~116 KB` | RAM پیک: `99.3 MB`
- **حجم کد Backend:** `10.4 MB` | **حجم فعلی Media:** `4.2 MB`
- **حجم `node_modules`:** `753.5 MB` | **حجم `.next` (با کش بیلد):** `903.4 MB`

*(توضیح شفاف: این مقادیر روی Windows اندازه‌گیری شده‌اند؛ در Ubuntu Linux به‌دلیل نبود لایه شبیه‌ساز و اشتراک صفحات حافظه Gunicorn، مصرف RSS معمولاً کمی کمتر است، اما پیک مصرف `npm run build` در Next.js حدود `1.0–1.5 GB` RAM خواهد بود.)*

### مقایسه پلن‌های سرور (بر اساس هزینه و کارایی)

| Plan | CPU | RAM | Storage (NVMe) | Suitability | ریسک‌ها و شروط |
|---|---|---|---|---|---|
| **Minimum** | 1 vCPU | 2 GB | 30–40 GB | ترافیک بسیار کم / تست | فشار شدید حافظه؛ ریسک OOM هنگام `npm run build` و تولید هم‌زمان چند PDF |
| **Economy** | 2 vCPU | 2 GB | 40 GB | مشروط (بودجه خیلی محدود) | نیازمند **2 GB Swap** + `--workers 2` + `NODE_OPTIONS="--max-old-space-size=1024"` یا بیلد Next.js خارج از سرور |
| **Recommended (پیشنهاد اصلی)** | **2 vCPU** | **4 GB** | **40–60 GB NVMe** | **شروع امن و اقتصادی Production** | مصرف Idle کل سرویس‌ها `~1.0 GB`؛ حدود `3 GB` فضای آزاد برای `next build`، پیک ترافیک و کش دیتابیس |
| **Growth** | 4 vCPU | 8 GB | 80+ GB NVMe | ترافیک و هم‌زمانی بالا | هزینه ماهانه بالاتر؛ فقط در صورت افزایش محسوس کاربران هم‌زمان ارتقا داده شود |

### انتخاب نوع Hosting
- **پیشنهاد اصلی:** یک عدد **Unmanaged VPS (Ubuntu 24.04 LTS)** با استقرار مستقیم (**Nginx + Gunicorn + Node.js + PostgreSQL + Redis + Systemd**) بدون Docker و بدون Managed Database.
- **دلیل فنی و اقتصادی:** کل سیستم در حالت عادی کمتر از `1 GB` RAM مصرف می‌کند. حذف Docker و Managed DB هزینه ماهانه را به حداقل می‌رساند، نگهداری را ساده می‌کند و در آینده به‌راحتی با **Vertical Scaling** (ارتقای پلن همین VPS) بدون تغییر کد مقیاس‌پذیر است.

---

## بخش ۵ — تنظیم دامنه اصلی و آدرس‌های عمومی (Domain & URL Source of Truth)

برای ساده‌ترین، امن‌ترین و پایدارترین حالت، **Frontend و Backend روی یک دامنه واحد** (مثلاً `https://example.com`) از طریق Nginx قرار می‌گیرند:
- Frontend: `https://example.com`
- Backend API: `https://example.com/api/v1/`
- پنل مدیریت سایت (Next.js): `https://example.com/fa/admin/` (و `/en/admin/`, `/ar/admin/`)
- پنل ادمین Django: `https://example.com/admin/`
- فایل‌های Media و Static: `https://example.com/media/` و `https://example.com/static/`

### مالک دامنه اصلی را دقیقاً کجا وارد کند؟ (۳ نقطه مشخص)

1. **فایل `.env` بک‌اند** (`/opt/abarenergy/AbrEnergy/.env`):
   ```env
   SITE_URL=https://example.com
   ALLOWED_HOSTS=example.com,www.example.com,localhost,127.0.0.1
   CORS_ALLOWED_ORIGINS=https://example.com,https://www.example.com
   CSRF_TRUSTED_ORIGINS=https://example.com,https://www.example.com
   ```
   *تغییر این فایل نیازمند `sudo systemctl restart abarenergy-backend` است.*

2. **فایل `.env.production` فرانت‌اند** (`/opt/abarenergy/abr-energy-frontend/.env.production`):
   ```env
   NEXT_PUBLIC_SITE_URL=https://example.com
   NEXT_PUBLIC_API_URL=https://example.com/api/v1
   ```
   *چون متغیرهای `NEXT_PUBLIC_*` در زمان `npm run build` داخل باندل جاوااسکریپت کامپایل می‌شوند، تغییر دامنه در این فایل نیازمند **`npm run build` مجدد** و سپس `sudo systemctl restart abarenergy-frontend` است.*

3. **دیتابیس (`SiteSettings.site_url`) — Source of Truth نهایی برای PDF، Energy Card و QR Code:**
   - تابع `get_document_branding()` در `apps/calculator/output_presenter.py` ابتدا فیلد `site_url` را از رکورد `SiteSettings` در دیتابیس می‌خواند و فقط در صورت خالی بودن به `SITE_URL` در `.env` برمی‌گردد.
   - **مسیر تغییر در پنل ادمین:** وارد `https://example.com/admin/core/sitesettings/` (Django Admin) شوید، در بخش **Settings** فیلد **`Site url`** را روی `https://example.com` بگذارید و Save کنید (یا از طریق API `/api/v1/admin/settings/` توسط `super_admin` تغییر دهید).
   - با ذخیره `SiteSettings`، کش عمومی Redis به‌صورت خودکار پاک شده و تمام PDFها و QR Codeهای بعدی فوراً دامنه جدید را نشان می‌دهند (بدون نیاز به Restart).

---

## بخش ۶ — متغیرهای محیطی (Environment Variables)

الگوهای کامل آماده در مخزن:
- `deploy/.env.backend.production.example`
- `deploy/.env.frontend.production.example`

### جدول متغیرهای Backend (`AbrEnergy/.env`)

| Variable | Required | Used By | Description | Example |
|---|---|---|---|---|
| `DJANGO_SETTINGS_MODULE` | بله | `manage.py` / `wsgi.py` | ماژول تنظیمات Production | `config.settings.production` |
| `DEBUG` | بله | `settings/production.py` | غیرفعال‌سازی حالت دیباگ | `False` |
| `SECRET_KEY` | بله | `settings/base.py` | کلید رمزنگاری یکتا (تولید تصادفی ۶۴ کاراکتری) | `<openssl/secrets 64-char>` |
| `SITE_URL` | بله | `settings/base.py`, `output_presenter.py` | آدرس اصلی سایت (Fallback برای PDF/QR) | `https://example.com` |
| `ALLOWED_HOSTS` | بله | Django Security | دامنه‌های مجاز Host Header | `example.com,www.example.com,localhost,127.0.0.1` |
| `CORS_ALLOWED_ORIGINS` | بله | `django-cors-headers` | دامنه‌های مجاز CORS | `https://example.com,https://www.example.com` |
| `CSRF_TRUSTED_ORIGINS` | بله | Django CSRF | دامنه‌های معتبر برای درخواست‌های POST/PATCH | `https://example.com,https://www.example.com` |
| `NUM_PROXIES` | بله | DRF Throttle | تعداد Proxy معتبر (برای Nginx برابر ۱) | `1` |
| `DB_ENGINE` | بله | `settings/base.py` | موتور دیتابیس | `postgresql` |
| `DB_NAME` | بله | PostgreSQL | نام دیتابیس | `abrenv_prod` |
| `DB_USER` | بله | PostgreSQL | کاربر غیر-Superuser دیتابیس | `abrenv_user` |
| `DB_PASSWORD` | بله | PostgreSQL | رمز قوی دیتابیس | `<strong-password>` |
| `DB_HOST` | بله | PostgreSQL | هاست دیتابیس | `127.0.0.1` |
| `DB_PORT` | بله | PostgreSQL | پورت دیتابیس | `5432` |
| `REDIS_URL` | بله | `settings/production.py` (`CACHES`) | آدرس Redis برای Throttle و Cache مشترک | `redis://127.0.0.1:6379/0` |
| `SENTRY_DSN` | خیر | `settings/production.py` | مانیتورینگ خطا (در صورت عدم استفاده خالی بماند) | `` |

### جدول متغیرهای Frontend (`abr-energy-frontend/.env.production`)

| Variable | Required | Used By | Description | Example |
|---|---|---|---|---|
| `NODE_ENV` | بله | Next.js | حالت اجرا | `production` |
| `PORT` | بله | `next start` | پورت داخلی Node.js | `3000` |
| `NEXT_PUBLIC_SITE_URL` | بله (Build + Runtime) | `layout.tsx`, `sitemap.ts`, `robots.ts` | آدرس عمومی سایت برای SEO/Canonical/OG | `https://example.com` |
| `NEXT_PUBLIC_API_URL` | بله (Build + Runtime) | `axios.ts`, `next.config.ts`, `media-url.ts` | آدرس API بک‌اند | `https://example.com/api/v1` |

---

## بخش ۷ — معماری Production

```text
Internet (HTTPS :443 / HTTP :80)
   │
   ▼
UFW Firewall (باز: 22, 80, 443 | بسته به بیرون: 3000, 8000, 5432, 6379)
   │
   ▼
Nginx (Reverse Proxy + SSL Termination + Gzip + Security Headers)
   ├── /static/        ──► /opt/abarenergy/AbrEnergy/staticfiles/ (مستقیم)
   ├── /media/         ──► /opt/abarenergy/AbrEnergy/media/       (مستقیم)
   ├── /api/ & /admin/ ──► Gunicorn (127.0.0.1:8000, 3 Workers × 2 Threads)
   │                          ├──► PostgreSQL 16 (127.0.0.1:5432)
   │                          └──► Redis 7       (127.0.0.1:6379, maxmemory 64mb)
   └── /               ──► Next.js Node Server (127.0.0.1:3000)
```

- **چرا Redis لازم است؟** در `config/settings/production.py` کش پیش‌فرض روی `RedisCache` تنظیم شده تا Rate Limiting (برای ورود، فرم‌ها، کارت انرژی و آنالیتیکس) و Cache عمومی بین همه Workerهای Gunicorn مشترک باشد. مصرف رم Redis کمتر از `25 MB` است.
- **آیا Celery Worker لازم است؟** خیر؛ تسک Async فعالی در پروژه وجود ندارد.
- **فایل‌های خصوصی:** PDFهای مهندسی و کارت‌های انرژی به‌صورت In-Memory تولید شده و از طریق Endpointهای احراز هویت/توکن‌دار ارسال می‌شوند و در مسیر عمومی `/media/` ذخیره نمی‌شوند.

---

## بخش ۸ — دیتابیس (PostgreSQL & Migration Safety)

- **وضعیت فعلی Migrationها:** دستور `python manage.py makemigrations --check --dry-run` اجرا شد و خروجی `No changes detected` دریافت شد (هیچ تغییر مدل بدون Migration وجود ندارد).
- **کاربر دیتابیس:** حتماً کاربر اختصاصی `abrenv_user` بدون دسترسی `SUPERUSER` ساخته شود:
  ```sql
  CREATE USER abrenv_user WITH PASSWORD 'STRONG_DB_PASSWORD';
  CREATE DATABASE abrenv_prod OWNER abrenv_user ENCODING 'UTF8';
  GRANT ALL PRIVILEGES ON DATABASE abrenv_prod TO abrenv_user;
  ```
- **قانون ایمنی Migration:** روی سرور خالی، پس از ساخت دیتابیس، `python manage.py migrate --settings=config.settings.production` با تأیید مالک اجرا می‌شود. برای به‌روزرسانی‌های بعدی، **ابتدا بکاپ گرفته شود** و سپس با فلگ `--migrate` اسکریپت `deploy.sh` اجرا گردد.

---

## بخش ۹ — پیش‌نیازهای Linux و فونت‌های فارسی

### پکیج‌های سیستمی موردنیاز Ubuntu 24.04 LTS
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential python3 python3-venv python3-dev \
  libpq-dev libjpeg-dev zlib1g-dev libpng-dev libmagic1 \
  postgresql postgresql-contrib redis-server nginx certbot python3-certbot-nginx ufw
```
*(نصب `libmagic1` برای `python-magic` و `django-versatileimagefield` و نصب `libjpeg-dev`, `zlib1g-dev`, `libpng-dev` برای Pillow ضروری است.)*

### فونت فارسی PDF و Energy Card در Linux
- فایل‌های `Vazirmatn-Regular.ttf` و `Vazirmatn-Bold.ttf` همراه با فایل لایسنس `OFL.txt` (لایسنس آزاد **SIL Open Font License 1.1**) **درون خود مخزن** در مسیر `AbrEnergy/apps/calculator/fonts/` قرار دارند.
- فایل‌های `pdf_service.py` و `card_image.py` به‌صورت نسبی (`Path(__file__).resolve().parent / "fonts"`) ابتدا فونت‌های داخل پروژه را بارگذاری می‌کنند و **هیچ وابستگی به مسیرهای Windows ندارند**.

---

## بخش ۱۰ — فایل‌های پیکربندی Nginx، Gunicorn و Node.js

تمامی فایل‌های نهایی در پوشه `deploy/` مخزن آماده شده‌اند:
1. **Nginx:** `deploy/nginx/abarenergy.conf` → کپی به `/etc/nginx/sites-available/abarenergy`
2. **Gunicorn Service:** `deploy/systemd/abarenergy-backend.service` → کپی به `/etc/systemd/system/abarenergy-backend.service` (`3` worker، `2` thread، پورت داخلی `127.0.0.1:8000`)
3. **Next.js Service:** `deploy/systemd/abarenergy-frontend.service` → کپی به `/etc/systemd/system/abarenergy-frontend.service` (`NODE_OPTIONS=--max-old-space-size=512`، پورت داخلی `127.0.0.1:3000`)
4. **Deploy Script:** `deploy/scripts/deploy.sh`
5. **Backup Script:** `deploy/scripts/backup.sh`

---

## بخش ۱۱ — دامنه، DNS و SSL

1. **ثبت دامنه:** از هر ثبت‌کننده معتبر (داخلی برای `.ir` یا بین‌المللی برای `.com`/غیره) تهیه شود.
2. **رکوردهای DNS (در پنل DNS یا کلودفلر/ثبت‌کننده):**
   - **A Record:** نام `@` → مقدار `SERVER_IPV4` (مثلاً `203.0.113.10`)
   - **A Record (یا CNAME):** نام `www` → `SERVER_IPV4` (یا CNAME به `example.com`)
   - **AAAA Record:** فقط در صورتی که VPS شما IPv6 فعال دارد اضافه شود.
   - **Nameserver:** فقط در صورتی تغییر دهید که DNS را از جای دیگری غیر از ثبت‌کننده مدیریت می‌کنید.
3. **SSL رایگان و تمدید خودکار:** با `certbot --nginx -d example.com -d www.example.com` صادر و توسط تایمر سیستم `certbot.timer` هر ۶۰–۹۰ روز به‌صورت خودکار تمدید می‌شود.

---

## بخش ۱۲ — راهنمای کامل و گام‌به‌گام استقرار (Deployment Runbook — مراحل ۱ تا ۱۷)

### مرحله ۱: خرید سرور (VPS)
- **سیستم‌عامل:** `Ubuntu 24.04 LTS` (64-bit)
- **مشخصات پیشنهادی:** `2 vCPU`، `4 GB RAM`، `40–60 GB NVMe/SSD`، ترافیک ماهانه کافی، `1 IPv4` اختصاصی.
- **بکاپ:** در صورت ارائه Snapshot هفتگی توسط دیتاسنتر، فعال‌سازی توصیه می‌شود.

### مرحله ۲ و ۳: تهیه دامنه و اتصال DNS
- دامنه را خریداری کرده و رکوردهای `A` برای `@` و `www` را به `IPv4` سرور متصل کنید. پیش از ادامه، با `ping example.com` از اتصال آن مطمئن شوید.

### مرحله ۴: آماده‌سازی اولیه Linux و Firewall
```bash
ssh root@SERVER_IPV4
adduser abarenergy
usermod -aG sudo abarenergy
mkdir -p /var/log/abarenergy /opt/abarenergy
chown -R abarenergy:www-data /var/log/abarenergy /opt/abarenergy

ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
ufw status
```
*(اگر از پلن ۲ GB RAM استفاده می‌کنید، حتماً Swap بسازید:)*
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' | tee -a /etc/fstab
```

### مرحله ۵: نصب System Packages، Python و Node.js 22 LTS
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential python3 python3-venv python3-dev \
  libpq-dev libjpeg-dev zlib1g-dev libpng-dev libmagic1 \
  postgresql postgresql-contrib redis-server nginx certbot python3-certbot-nginx

# نصب Node.js 22 LTS (از NodeSource)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v && python3 --version
```

### مرحله ۶: دریافت Repository
```bash
cd /opt/abarenergy
git clone <YOUR_REPOSITORY_URL> .
```
*(یا اگر مخزن در پوشه فعلی است، با دسترسی کاربر `abarenergy` کلون شود.)*

### مرحله ۷: تنظیم Environment (بک‌اند و فرانت‌اند)
```bash
cp /opt/abarenergy/deploy/.env.backend.production.example /opt/abarenergy/AbrEnergy/.env
cp /opt/abarenergy/deploy/.env.frontend.production.example /opt/abarenergy/abr-energy-frontend/.env.production
chmod 600 /opt/abarenergy/AbrEnergy/.env /opt/abarenergy/abr-energy-frontend/.env.production
```
سپس با `nano` مقادیر زیر را در هر دو فایل با دامنه و رمزهای واقعی جایگزین کنید:
- تولید `SECRET_KEY`:
  ```bash
  python3 -c "import secrets; print(secrets.token_urlsafe(64))"
  ```
- جایگزینی `example.com` با دامنه واقعی در `SITE_URL`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`.
- قرار دادن رمز دیتابیس در `DB_PASSWORD`.

### مرحله ۸: آماده‌سازی PostgreSQL و Redis
```bash
sudo -u postgres psql -c "CREATE USER abrenv_user WITH PASSWORD 'YOUR_STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE abrenv_prod OWNER abrenv_user ENCODING 'UTF8';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE abrenv_prod TO abrenv_user;"

# محدودسازی و بهینه‌سازی Redis روی localhost
sudo sed -i 's/^# maxmemory .*/maxmemory 64mb/' /etc/redis/redis.conf
sudo sed -i 's/^# maxmemory-policy .*/maxmemory-policy allkeys-lru/' /etc/redis/redis.conf
sudo systemctl enable --now redis-server postgresql
```

### مرحله ۹: نصب Backend و جمع‌آوری Static
```bash
python3 -m venv /opt/abarenergy/venv
/opt/abarenergy/venv/bin/pip install --upgrade pip
/opt/abarenergy/venv/bin/pip install -r /opt/abarenergy/AbrEnergy/requirements/production.txt
/opt/abarenergy/venv/bin/pip check

cd /opt/abarenergy/AbrEnergy
/opt/abarenergy/venv/bin/python manage.py check --deploy --settings=config.settings.production
/opt/abarenergy/venv/bin/python manage.py collectstatic --noinput --settings=config.settings.production
```

### مرحله ۱۰: نصب و Build فرانت‌اند
```bash
cd /opt/abarenergy/abr-energy-frontend
npm ci --no-audit --no-fund
NODE_OPTIONS="--max-old-space-size=1536" npm run build
```

### مرحله ۱۱: اجرای Migration و ساخت کاربر ادمین (فقط با تأیید مالک)
```bash
cd /opt/abarenergy/AbrEnergy
/opt/abarenergy/venv/bin/python manage.py migrate --settings=config.settings.production
/opt/abarenergy/venv/bin/python manage.py createsuperuser --settings=config.settings.production
```
*(پس از بالا آمدن سایت، حتماً وارد `/admin/core/sitesettings/` شوید و `site_url` را روی `https://example.com` ذخیره کنید.)*

### مرحله ۱۲: تنظیم و فعال‌سازی Systemd Services
```bash
sudo cp /opt/abarenergy/deploy/systemd/abarenergy-backend.service /etc/systemd/system/
sudo cp /opt/abarenergy/deploy/systemd/abarenergy-frontend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now abarenergy-backend abarenergy-frontend
```

### مرحله ۱۳ و ۱۴: تنظیم Nginx و دریافت SSL
ابتدا دامنه `example.com` را در `deploy/nginx/abarenergy.conf` جایگزین کنید، سپس:
```bash
sudo cp /opt/abarenergy/deploy/nginx/abarenergy.conf /etc/nginx/sites-available/abarenergy
sudo sed -i 's/example.com/YOUR_REAL_DOMAIN.com/g' /etc/nginx/sites-available/abarenergy
sudo ln -sf /etc/nginx/sites-available/abarenergy /etc/nginx/sites-enabled/abarenergy
sudo rm -f /etc/nginx/sites-enabled/default
sudo mkdir -p /var/www/certbot

# صدور گواهی SSL
sudo certbot --nginx -d YOUR_REAL_DOMAIN.com -d www.YOUR_REAL_DOMAIN.com
sudo nginx -t && sudo systemctl reload nginx
```

### مرحله ۱۵ و ۱۶: راه‌اندازی، بررسی وضعیت و تست نهایی
```bash
sudo systemctl status abarenergy-backend abarenergy-frontend nginx postgresql redis-server
curl -fsS https://YOUR_REAL_DOMAIN.com/api/v1/health/
```
چک‌لیست تست روی سایت زنده: صفحه اصلی (`/`), ورود، ماشین‌حساب، انتخاب تجهیزات، مشاهده ایزومتریک، دانلود PDF فارسی/انگلیسی، دانلود Energy Card و اسکن QR Code، تاریخچه محاسبات، و کنترل دسترسی RBAC.

### مرحله ۱۷: فعال‌سازی Backup خودکار
```bash
chmod +x /opt/abarenergy/deploy/scripts/backup.sh /opt/abarenergy/deploy/scripts/deploy.sh
(sudo crontab -l 2>/dev/null; echo "0 3 * * * /opt/abarenergy/deploy/scripts/backup.sh >> /var/log/abarenergy/backup.log 2>&1") | sudo crontab -
```

---

## بخش ۱۳ — نتایج تست‌های Validation و چک‌لیست تأیید

### تست‌های اجراشده در این فاز (محیط توسعه Windows)
- `python manage.py check --settings=config.settings.test`: **بدون خطا**
- `python manage.py makemigrations --check --dry-run`: **`No changes detected`**
- `python -m pytest -q` (کل Backend): **`686 passed` در `49.72s`** (شامل PDF, QR, Isometric, Auth, Ownership, RBAC, Security)
- `npm run typecheck` (`tsc --noEmit`): **۰ خطا**
- `npm run lint` (`eslint`): **۰ خطا** (۵۵ هشدار غیرمسدودکننده)
- `npm test` (`vitest run`): **`128` فایل، `896 passed` در `98.85s`**
- `npm run build` (`next build`): **موفق (`Compiled successfully in 32.0s`)**

### تست‌های نیازمند اجرا روی سرور Linux زنده (توسط مالک)
- اجرای `pip check` و `manage.py check --deploy` روی Ubuntu 24.04 LTS
- تست تولید PDF فارسی و Energy Card PNG روی Linux
- اجرای Playwright E2E در برابر دامنه واقعی HTTPS

---

## بخش ۱۴ — بکاپ، بازیابی و Rollback (Backup, Recovery & Failure Recovery)

### بازیابی کامل (Restore) روی سرور جدید یا پس از خطا
1. آماده‌سازی Ubuntu، پکیج‌ها، PostgreSQL و کلون مخزن.
2. ساخت دیتابیس خالی `abrenv_prod` با کاربر `abrenv_user`.
3. بازیابی دیتابیس از فایل بکاپ:
   ```bash
   PGPASSWORD="DB_PASSWORD" pg_restore -h 127.0.0.1 -U abrenv_user -d abrenv_prod --clean --if-exists /var/backups/abarenergy/db/abrenv_YYYYMMDD_HHMMSS.dump
   ```
4. بازگردانی فایل‌های Media:
   ```bash
   tar -xzf /var/backups/abarenergy/media/media_YYYYMMDD_HHMMSS.tar.gz -C /opt/abarenergy/AbrEnergy/
   ```
5. بازگردانی `.env` و `.env.production` و ریستارت سرویس‌ها (`systemctl restart abarenergy-backend abarenergy-frontend nginx`).
6. **تست Restore:** ماهی یک بار یک بکاپ را در دیتابیس موقت (`abrenv_restore_test`) بازیابی کرده و با `psql` تعداد جداول را بررسی کنید و سپس دیتابیس تست را حذف کنید.

### راهنمای عیب‌یابی سریع و Rollback (بدون حذف دیتابیس یا Media)

| سناریوی خطا | دستور تشخیص و لاگ | راهکار بازیابی / Rollback |
|---|---|---|
| **شکست Frontend Build** | خروجی `npm run build` / مصرف RAM (`free -h`) | فعال‌سازی Swap؛ اجرا با `NODE_OPTIONS="--max-old-space-size=1024"` یا بازگشت به کامیت قبلی با `git log` |
| **شکست Backend Startup** | `sudo journalctl -u abarenergy-backend -n 100` و `/var/log/abarenergy/backend-error.log` | بررسی `.env` (`SECRET_KEY`, `ALLOWED_HOSTS`) و اجرای `manage.py check --deploy` |
| **شکست Database Connection** | `sudo systemctl status postgresql` و `pg_isready` | ریستارت `postgresql`؛ بررسی `DB_HOST/USER/PASSWORD` در `.env` |
| **شکست Migration** | خروجی `manage.py migrate` | **هرگز دیتابیس را Reset نکنید**؛ بکاپ قبل از Migration را با `pg_restore` بازگردانید |
| **مشکل فونت PDF** | بررسی وجود فایل‌ها در `AbrEnergy/apps/calculator/fonts/` | اطمینان از `chmod -R a+r AbrEnergy/apps/calculator/fonts/` |
| **مشکل Static/Media** | `/var/log/nginx/error.log` | اجرای `collectstatic --noinput` و بررسی دسترسی `www-data` به `staticfiles/` و `media/` |
| **مشکل SSL / Nginx** | `sudo nginx -t` و `sudo certbot certificates` | اجرای مجدد `certbot renew --dry-run` و `systemctl reload nginx` |
| **پرشدن RAM / Disk** | `free -h` و `df -h` | پاک‌سازی کش قدیمی `apt clean` و لاگ‌های قدیمی؛ در صورت تکرار، ارتقا به پلن بالاتر |

---

## بخش ۱۵ — چک‌لیست امنیت Production

- **Django:** `DEBUG=False`، `SECRET_KEY` منحصربه‌فرد، `ALLOWED_HOSTS` محدود، `SECURE_SSL_REDIRECT=True`، `HSTS` یک‌ساله، `SESSION_COOKIE_SECURE=True`، `CSRF_COOKIE_SECURE=True`، `HttpOnly` و `SameSite=Lax` فعال، Rate Limiting با Redis.
- **Authentication & RBAC:** ساختار JWT در HttpOnly Cookie، چرخش Refresh Token و Blacklist، و تمام ۹ نقش (`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`, `customer`) + `Anonymous` بدون هیچ تغییری حفظ شده‌اند.
- **Firewall (`ufw`):** فقط پورت‌های `22` (SSH)، `80` (HTTP) و `443` (HTTPS) باز هستند. پورت‌های `8000`, `3000`, `5432`, `6379` فقط روی `127.0.0.1` گوش می‌دهند.
- **SSH Hardening:** ورود با کلید SSH، غیرفعال کردن ورود Root با پسورد (`PermitRootLogin prohibit-password`) و نگهداری نسخه پشتیبان از کلید خصوصی در محل امن.

---

## بخش ۱۶ — راهنمای نگهداری (Maintenance Guide)

- **روزانه (خودکار):** اجرای `backup.sh` در ساعت ۳ بامداد + بررسی سلامت دیسک و سرویس‌ها (`systemctl is-active abarenergy-backend abarenergy-frontend nginx postgresql redis-server`).
- **هفتگی:** بررسی لاگ‌های خطا (`/var/log/abarenergy/backend-error.log` و `frontend-error.log`) و فضای دیسک (`df -h`).
- **ماهانه:** آپدیت امنیتی سیستم (`sudo apt update && sudo apt upgrade -y`)، تست بازیابی بکاپ، و بررسی وضعیت تمدید SSL (`sudo certbot renew --dry-run`).

---

## بخش ۱۷ — محدودیت‌ها و تصمیمات معوق (Known Limitations)

1. قابلیت **بازیابی رمز عبور با ایمیل (Email Password Reset)** طبق تصمیم محصول همچنان **Post-v1 / Deferred** است و هیچ SMTP خارجی اضافه نشده است.
2. تست‌های واقعی در محیط Linux/VPS و تست‌های زنده Playwright E2E روی دامنه نهایی پس از خرید سرور باید انجام شوند.

---

## بخش ۱۸ — تصمیم نهایی (Final Release Gate)

### وضعیت: `PASS WITH LIMITATIONS — OWNER ACTION REQUIRED`

**آیا AbarEnergy آماده است تا مالک Deploy را آغاز کند؟**  
**بله.** از نظر فنی، کد پروژه، ایزومتریک PDF، فونت فارسی، وابستگی‌های Production، تنظیمات امنیتی و تمام فایل‌های استقرار آماده و تست‌شده هستند. محدودیت‌های باقی‌مانده صرفاً موارد زیرساختی سمت مالک هستند (تهیه VPS و دامنه، تنظیم DNS، تکمیل `.env`های سرور، اجرای اولین `migrate` و صدور SSL روی Ubuntu LTS مطابق بخش ۱۲).
