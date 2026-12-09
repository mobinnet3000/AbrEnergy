# معماری سامانه ابر انرژی (System Architecture)

## ۱. معماری کلان
ابر انرژی از معماری جداشده (Decoupled) تشکیل شده است:
1. **لایه ارائه (Frontend):** اپلیکیشن Next.js App Router با مسیرهای پیشونددار زبان (`/[locale]/...` برای `fa`، `ar`، `en`) و ارتباط با API از طریق `axios` (`NEXT_PUBLIC_API_URL`) همراه با ارسال خودکار کوکی‌ها (`withCredentials`).
2. **لایه منطق و API (Backend):** سرویس Django + DRF در مسیر `/api/v1/` با احراز هویت `CookieJWTAuthentication` (کوکی `HttpOnly` + `CSRF`)، محدودیت نرخ (Throttling) و کنترل دسترسی ۹ نقشه (`UserRole`).
3. **لایه داده و پردازش پس‌زمینه:** PostgreSQL 16 (پایگاه داده اصلی)، Redis 7 (کش و Broker)، Celery Worker و Celery Beat (وظایف زمان‌بندی‌شده).
4. **پروکسی معکوس (در پیکربندی Production Docker):** Nginx (`nginx:1.25-alpine`) برای سرویس‌دهی ترافیک HTTP/HTTPS، فایل‌های استاتیک و مدیا و هدایت به `django:8000`.

---

## ۲. ماژول‌های ۱۲گانه Backend (`AbrEnergy/apps/`)
1. `users`: مدل کاربر سفارشی (`UUID`, `role`, `token_version`), احراز هویت JWT کوکی‌محور، مدیریت کاربران توسط `super_admin`.
2. `core`: `SiteSettings` (تنظیمات کلان Singleton)، `ActivityLog` (ممیزی)، `SeoKeyword`، `health` و آمار داشبورد.
3. `calculator`: موتور مهندسی Off-Grid (`services.py`), مدل‌های کاتالوگ (`Appliance`, `ApplianceVariant`, `SolarPanel`, `Province`, `City`, `SolarZone`), `CalculationHistory`, `EnergyCard`, `EnergyCardShareToken`, `Gamification` (`Achievement`, `UserProgress`), `EnvironmentalFactor`, تولید PDF (`pdf_service.py`), کارت PNG (`card_image.py`) و آنالیتیکس BI (`analytics_service.py`, `analytics_excel.py`).
4. `products`: کاتالوگ محصولات تجاری، دسته‌بندی، `SlugHistory`، اسناد PDF عمومی، ویژگی‌ها، مشخصات فنی و قیمت‌گذاری.
5. `articles`: مقالات، دسته‌بندی‌ها، تگ‌ها و ترجمه‌های سه‌زبانه.
6. `services`: خدمات شرکت و دسته‌بندی خدمات با ترجمه سه‌زبانه.
7. `projects`: پروژه‌های اجرایی و گالری تصاویر پروژه.
8. `homepage`: `HomepageConfig` (Singleton)، سکشن‌ها، محصولات/خدمات/پروژه‌ها/مقالات برگزیده و پیش‌نمایش با توکن امضاشده.
9. `contacts`: `ContactRequest` و `ProjectInquiry` با ارجاع و وضعیت پیگیری.
10. `gallery`: گالری تصاویر و دسته‌بندی‌های گالری.
11. `media_manager`: آپلود، تامبنیل و پاک‌سازی رسانه (`MediaFile`).
12. `notifications`: اعلان‌های کاربری و خواندن تکی/جمعی.

---

## ۳. ساختار App Router در Frontend (`abr-energy-frontend/src/app/[locale]/`)
- `(public)/`: صفحات عمومی، ماشین‌حساب، نتایج (`/calculator/results/[id]`) و کارت انرژی عمومی (`/energy-card/[token]`).
- `(auth)/`: ورود، ثبت‌نام و صفحه فراموشی رمز عبور.
- `dashboard/`: پورتال مشتری (`/dashboard`, `/calculations`, `/notifications`, `/profile`).
- `admin/`: پنل مدیریت ۸ نقش پرسنلی (`/admin/**`).
- `preview/`: پیش‌نمایش محتوا و محصولات با توکن امضاشده.
- `creator/ilia-jamali/`: صفحه مخفی کلاینت‌ساید (Easter Egg).

---

## ۴. محدودیت معماری استقرار (فاز ۲۳.۵)
در فایل `AbrEnergy/docker-compose.prod.yml` سرویس‌های `db`, `redis`, `nginx`, `django`, `celery_worker` و `celery_beat` تعریف شده‌اند، اما **`abr-energy-frontend/` فاقد `Dockerfile` است و در `docker-compose.prod.yml` تعریف نشده است**.

---

## مستندات مرتبط
- [مرجع مسیرهای رابط کاربری (`Routes`)](../reference/routes-reference-fa.md)
- [مرجع نقاط پایانی API](../reference/api-endpoints-reference-fa.md)
- [مرجع مدل‌های داده](../reference/data-model-reference-fa.md)
