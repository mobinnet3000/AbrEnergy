# مستندات فنی و نگهداری سامانه ابر انرژی (Technical & Maintenance Documentation)

> [!IMPORTANT]
> این سند مرجع فنی توسعه‌دهندگان، مدیران سیستم و تیم نگهداری سامانه ابر انرژی است و بر اساس بازرسی مستقیم کد منبع و محیط اجرایی مخزن (`master` @ `161bec0`) تدوین شده است.

---

## ۱. معماری کلی سامانه

سامانه ابر انرژی از معماری **جداسازی‌شده (Decoupled Full-Stack)** بهره می‌برد:
- **بک‌اند (API Server):** Django 5.2.16 + Django REST Framework + SimpleJWT + drf-spectacular (`AbrEnergy/`)
- **فرانت‌اند (SSR / SPA):** Next.js 15.5.21 (App Router) + React 19.2.4 + TypeScript 5.6 + Tailwind CSS 4 + TanStack Query + Zustand (`abr-energy-frontend/`)
- **پایگاه داده:** PostgreSQL 16 (در تنظیمات پایه `config.settings.base`؛ SQLite فقط در صورت تنظیم صریح `DB_ENGINE=sqlite`)
- **کش و صف وظایف:** Redis 7 + Celery (`config/celery.py`، تعریف‌شده در `docker-compose.prod.yml`)
- **پروکسی معکوس:** Nginx 1.25 (`AbrEnergy/docker/nginx/nginx.conf`)

---

## ۲. ساختار اپلیکیشن‌های بک‌اند (`AbrEnergy/apps/`)

۱۲ اپلیکیشن جنگو در `INSTALLED_APPS` ثبت شده‌اند:
1. `apps.users`: مدل سفارشی `User` (با کلید `UUID`, `USERNAME_FIELD = "email"`, ۹ نقش `UserRole`), احراز هویت JWT و کلاس‌های مجوز (`permissions.py`).
2. `apps.core`: مدل‌های `SiteSettings` (Singleton `pk=1`), `ActivityLog`, `SeoKeyword`, میدل‌ویر `ActivityLogMiddleware`, پاکسازی `bleach` (`core/sanitizer.py`), داشبورد آمار و `/api/v1/health/`.
3. `apps.articles`: مدل‌های `Article`, `ArticleTranslation`, `ArticleImage`, `Category`, `Tag`.
4. `apps.services`: مدل‌های `Service`, `ServiceTranslation`, `ServiceCategory`.
5. `apps.projects`: مدل‌های `Project`, `ProjectTranslation`, `ProjectImage`.
6. `apps.products`: مدل‌های `ProductCategory`, `Product`, `ProductTranslation`, `ProductImage`, `ProductDocument`, `ProductAttributeDefinition`, `ProductAttributeValue`, `ProductSpecification`, `ProductPrice`, `SlugHistory`.
7. `apps.homepage`: مدل‌های `HomepageConfig` (Singleton `pk=1`), `HomepageSection`, جداول رابطه، `HomepageVisual`, و توکن‌های امضاشده پیش‌نمایش (`preview_tokens.py`).
8. `apps.media_manager`: مدل `MediaFile` و اعتبارسنجی فایل‌ها (پسوند مجاز، حجم، Pillow، هدر `%PDF-`, ذخیره با `{subfolder}/{uuid}.{ext}`).
9. `apps.gallery`: مدل‌های `GalleryCategory`, `GalleryImage`.
10. `apps.contacts`: مدل‌های `ContactRequest`, `ProjectInquiry`.
11. `apps.notifications`: مدل `Notification` (مقید به `recipient=request.user`).
12. `apps.calculator`: مدل `CalculationHistory` و منطق موقت `calculate_off_grid` (**موتور نهایی در انتظار ورودی کارفرما**).

---

## ۳. ساختار فرانت‌اند (`abr-energy-frontend/src/`)

- **مسیریابی App Router:** تمامی صفحات کاربری زیر `src/app/[locale]/` قرار دارند:
  - `(public)/`: صفحه اصلی، `/products`، `/products/category/[slug]`، `/products/[slug]`، `/services`، `/projects`، `/articles`، `/gallery`، `/downloads`، `/calculator`، `/contact`، `/about`.
  - `(auth)/`: `/login`، `/register`، `/forgot-password`.
  - `dashboard/`: پورتال کاربری (`/dashboard`, `/profile`, `/notifications`, `/calculations`).
  - `admin/`: پنل مدیریت (`/admin`, `/users`, `/settings`, `/activity-log`, `/seo`, `/products`, `/articles`, `/services`, `/projects`, `/gallery`, `/media`, `/categories`, `/tags`, `/contacts`, `/inquiries`, `/notifications`, `/content/homepage`).
  - `preview/`: پیش‌نمایش امضاشده (`/preview/homepage`, `/preview/products/[id]`, `/preview/products/category/[id]`).
- **مدیریت وضعیت و API:** `src/stores/auth-store.ts` (Zustand با ذخیره JWT در `localStorage`)، `src/api/axios.ts` (اینترسپتور رفرش خودکار توکن و ارسال `Accept-Language`)، `src/lib/sanitize.ts` (DOMPurify).

---

## ۴. احراز هویت، RBAC و امنیت

- **JWT (`SIMPLE_JWT`):**
  - `ACCESS_TOKEN_LIFETIME`: پیش‌فرض **۱۵ دقیقه** (`JWT_ACCESS_TOKEN_LIFETIME_MINUTES`)
  - `REFRESH_TOKEN_LIFETIME`: پیش‌فرض **۷ روز** (`JWT_REFRESH_TOKEN_LIFETIME_DAYS`)
  - `ROTATE_REFRESH_TOKENS = True` و `BLACKLIST_AFTER_ROTATION = True`
- **محدودیت نرخ درخواست (Throttling):**
  - `anon`: `100/hour` | `user`: `1000/hour` | `auth_anon`: `10/minute` | `auth_user`: `30/minute` | `inquiry_anon`: `5/minute` | `/health/`: بدون محدودیت.
- **کلاس‌های مجوز (`AbrEnergy/apps/users/api/v1/permissions.py`):** `IsSuperAdmin`، `IsAdminUser`، `IsContentManager`، `IsEngineer`، `IsProductManager`، `IsSupportManager`، `IsSEOManager`، `IsStaffOrAnalyst`، `IsActivityLogViewer`، `IsOwner` و `IsSeoAccess` (در `apps/core/api/v1/views/seo.py`).

---

## ۵. بومی‌سازی و رفتار RTL/LTR

- در `src/i18n/config.ts`:
  - `locales = ['fa', 'ar', 'en']` و `defaultLocale = 'fa'`.
  - `activeLocales = ['fa']` (زبان فعال عمومی و مدیریتی در نسخه فعلی به فارسی `fa` با جهت `rtl` محدود شده است؛ زیرساخت `en` و `ar` در فایل‌های ترجمه حفظ شده است).
- فایل `src/app/layout.tsx` اسکریپت آغازین جهت تنظیم `lang` و `dir` روی `<html>` را اجرا می‌کند.

---

## ۶. پیکربندی محیط، راه‌اندازی توسعه و دستورات تاییدشده

### ۶.۱ متغیرهای محیطی (الگوی `.env.example` — بدون مقادیر محرمانه)
متغیرهای اصلی: `SECRET_KEY`, `DEBUG`, `DJANGO_SETTINGS_MODULE`, `DB_ENGINE`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`, `SITE_URL`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `NUM_PROXIES`.

> [!WARNING]
> در تنظیمات تولید (`config/settings/production.py`)، تابع `assert_production_secret(SECRET_KEY)` در صورت استفاده از کلید پیش‌فرض توسعه مانع بالا آمدن سرور می‌شود (`ImproperlyConfigured`).

### ۶.۲ دستورات اجرایی تاییدشده در مخزن
```powershell
# اجرای بک‌اند (پوشه AbrEnergy/)
python manage.py migrate
python manage.py runserver 127.0.0.1:8000

# اجرای تست‌های بک‌اند (پوشه AbrEnergy/)
python -m pytest

# اجرای فرانت‌اند (پوشه abr-energy-frontend/)
npm run dev          # محیط توسعه
npm run typecheck    # بررسی TypeScript
npm run lint         # بررسی ESLint
npm test             # اجرای تست‌های Vitest
npm run build        # بیلد تولید Next.js
npm start            # اجرای سرور تولید
npx playwright test  # اجرای تست‌های E2E مرورگر
```

---

## ۷. وضعیت واقعی زیرساخت استقرار، مانیتورینگ و پشتیبان‌گیری

| قابلیت عملیاتی | وضعیت واقعی در مخزن | شواهد و توضیحات |
|---|---|---|
| **اجرای تست‌های واحد و E2E** | **پیاده‌سازی و تاییدشده (Verified)** | ۳۳۹ تست Pytest، ۷۶۳ تست Vitest، بیلد Next.js و ۱۸ تست Playwright با موفقیت اجرا شدند. |
| **تنظیمات امنیتی پروداکشن جنگو** | **پیاده‌سازی‌شده، نیازمند پیکربندی محیط** | `production.py` دارای `SECURE_SSL_REDIRECT`، HSTS و Redis cache است، اما در سرور واقعی اجرا و تست نشده است. |
| **معماری Docker Compose (`docker-compose.prod.yml`)** | **پیاده‌سازی‌شده، تاییدنشده (Not Verified)** | فایل تعریف سرویس‌های `db`, `redis`, `nginx`, `django`, `celery_worker`, `celery_beat` موجود است؛ نکته: در این فایل سرویس اختصاصی `frontend` (Next.js) تعریف نشده و `nginx.conf` فقط پورت ۸۰ را بدون TLS/HTTPS گوش می‌دهد. |
| **لاگ و پایش خطا (Sentry / ActivityLog)** | **نیمه‌پیاده‌سازی‌شده / نیازمند کلید خارجی** | `ActivityLog` در دیتابیس فعال و تاییدشده است؛ Sentry در `production.py` اختیاری است و نیازمند `SENTRY_DSN` است. |
| **ارسال ایمیل بازیابی رمز عبور** | **پیاده‌سازی‌نشده (Not Implemented)** | `password_reset_request` فقط در `ActivityLog` لاگ می‌اندازد و ایمیل/توکن ارسال نمی‌کند. |
| **پشتیبان‌گیری و بازیابی (Backup & Recovery)** | **پیاده‌سازی‌نشده / تاییدنشده (Not Implemented / Not Verified)** | در `docker-compose.prod.yml` فقط مانت جلد `db_backups:/backups` تعریف شده، اما هیچ اسکریپت پشتیبان‌گیری خودکار، کران‌جاب یا آزمون بازیابی (`restore`) در مخزن وجود ندارد. |

---

## ۸. محدودیت‌های شناخته‌شده سیستم
1. نگهداری JWT در `localStorage` به جای `HttpOnly` cookie (ریسک دسترسی اسکریپت در صورت بروز XSS).
2. اندپوینت‌های `GET` مقالات، خدمات و پروژه‌ها برای کاربران احرازهویت‌شده عادی (`customer`) فیلتر وضعیت منتشرشده را اعمال نمی‌کنند.
3. ماشین‌حساب خورشیدی هنوز فاقد فرمول‌های رسمی کارفرما است (**PENDING CLIENT INPUT**).
4. در `docker-compose.prod.yml` کانتینر فرانت‌اند Next.js و گواهی SSL/TLS در Nginx تعریف نشده است و نیازمند پیکربندی استقرار خارجی است.
