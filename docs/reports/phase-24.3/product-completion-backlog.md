# فهرست تکمیل محصول و موانع انتشار (Product Completion Backlog) — Phase 24.3

**تاریخ:** 2026-12-08  
**هدف:** ثبت فهرست محدود، مستند و مبتنی بر شواهد از تمام موارد باز برای بستن محصول در **فاز ۲۵** و **فاز ۲۶** (بدون اختراع مورد جدید و بدون دستکاری کد در فاز ۲۴.۳).

---

## ۱. موانع زیرساختی و استقرار (`INFRASTRUCTURE BLOCKER`)

### `INF-01`: عدم تایید بیلد Docker و اجرای پشته Backend روی Linux
- **شرح:** فایل‌های `AbrEnergy/docker/Dockerfile` و `AbrEnergy/docker-compose.prod.yml` در محیط توسعه Windows قابل اجرا نبوده‌اند و هنوز روی میزبان/رانر Linux بیلد و تست نشده‌اند.
- **شواهد:** `docs/reports/phase-23.5/docker-linux-verification.md`، `release-gate.md`.
- **بخش متاثر:** `AbrEnergy/docker/`, `AbrEnergy/docker-compose.prod.yml`.
- **شدت:** بحرانی (`Critical`) | **تاثیر کاربر:** عدم امکان استقرار مطمئن در Production.
- **روش بررسی:** اجرای `docker compose -f AbrEnergy/docker-compose.prod.yml config` و بیلد/اجرای استک در Linux.
- **راه‌حل پیشنهادی:** اجرای کامل چک‌لیست Linux/Docker در رانر یا سرور Staging لینوکس پیش از Go-Live.
- **نیازمند تایید مالک:** خیر (الزام فنی) | **بستن پیش از استقرار:** **بله (RELEASE BLOCKER)**.

### `INF-02`: نبود `Dockerfile` و سرویس Frontend در `docker-compose.prod.yml`
- **شرح:** پوشه `abr-energy-frontend/` فاقد `Dockerfile` است و در `AbrEnergy/docker-compose.prod.yml` تعریف نشده است.
- **شواهد:** `docs/reports/phase-23.5/docker-linux-verification.md` (بند ۲.۳).
- **بخش متاثر:** `abr-energy-frontend/`, `AbrEnergy/docker-compose.prod.yml`.
- **شدت:** بحرانی (`Critical`) | **تاثیر کاربر:** عدم وجود بسته استقرار یکپارچه برای رابط کاربری Next.js.
- **روش بررسی:** بررسی نبود `Dockerfile` در `abr-energy-frontend/`.
- **راه‌حل پیشنهادی:** افزودن `Dockerfile` چندمرحله‌ای برای Next.js و تعریف سرویس `frontend` در Compose (یا مستندسازی و استقرار Node/PM2 پشت Nginx).
- **نیازمند تایید مالک:** بله (انتخاب الگوی میزبانی) | **بستن پیش از استقرار:** **بله (RELEASE BLOCKER)**.

### `INF-03`: عدم تایید رندر PDF فارسی/عربی/انگلیسی در کانتینر Linux
- **شرح:** تولید PDF با `Vazirmatn` در Windows تایید شده، اما در کانتینر Linux اجرا و بازبینی بصری نشده است.
- **شواهد:** `docs/reports/phase-23.5/pdf-production-verification.md`.
- **بخش متاثر:** `AbrEnergy/apps/calculator/pdf_service.py`, `fonts/`.
- **شدت:** بالا (`High`) | **تاثیر کاربر:** ریسک افت کیفیت یا نبود فونت فارسی در خروجی PDF سرور لینوکس.
- **روش بررسی:** تولید PDFهای نمونه `fa`/`ar`/`en` داخل کانتینر `django` لینوکس و بررسی بصری.
- **راه‌حل پیشنهادی:** اجرای تست تولید و بازبینی بصری PDF پس از بیلد ایمیج Linux.
- **نیازمند تایید مالک:** خیر | **بستن پیش از استقرار:** **بله (RELEASE BLOCKER)**.

### `INF-04`: عدم تایید `.env`، HTTPS، CORS/CSRF، `migrate` و Backup/Restore در Staging/Production
- **شرح:** متغیرهای امنیتی Production، اجرای `migrate` روی دیتابیس هدف و بازیابی بکاپ تست نشده‌اند.
- **شواهد:** `docs/reports/phase-23.5/operations-readiness.md`, `migration-closure.md`, `security-regression.md`.
- **بخش متاثر:** تنظیمات Production، PostgreSQL، Nginx، Redis.
- **شدت:** بحرانی (`Critical`) | **تاثیر کاربر:** ریسک از کار افتادن احراز هویت/کوکی یا از دست رفتن داده.
- **روش بررسی:** بررسی چک‌لیست استقرار روی سرور Staging.
- **راه‌حل پیشنهادی:** پیکربندی Staging با دامنه واقعی، تست HTTPS/CORS/CSRF، اجرای `migrate` و تست عملی `pg_dump`/Restore.
- **نیازمند تایید مالک:** بله (دسترسی زیرساخت و دامنه) | **بستن پیش از استقرار:** **بله (RELEASE BLOCKER)**.

---

## ۲. نقص‌های عملکردی (`FUNCTIONAL DEFECT`)

### `FUNC-01`: بازیابی رمز عبور ایمیلی غیرفعال است (`501 Stub`)
- **شرح:** اندپوینت `POST /api/v1/auth/password-reset/` ایمیل بازیابی ارسال نمی‌کند و کد `501` برمی‌گرداند؛ صفحه `/forgot-password` پیام عدم دسترسی نمایش می‌دهد.
- **شواهد:** `AbrEnergy/apps/users/api/v1/views/auth.py`, `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx`.
- **بخش متاثر:** احراز هویت کاربران.
- **شدت:** متوسط تا بالا (`Medium-High`) | **تاثیر کاربر:** کاربر در صورت فراموشی رمز بدون دخالت ادمین نمی‌تواند رمز خود را بازیابی کند.
- **روش بررسی:** ارسال فرم در `/[locale]/forgot-password`.
- **راه‌حل پیشنهادی:** اتصال سرویس SMTP و پیاده‌سازی توکن امن بازیابی رمز، یا تایید رسمی پشتیبانی دستی برای نسخه اول.
- **نیازمند تایید مالک:** بله (تصمیم محصولی درباره SMTP پیش از انتشار) | **بستن پیش از استقرار:** وابسته به تصمیم مالک.

---

## ۳. مسائل تجربه کاربری و مستندات (`UX / DOCUMENTATION ISSUE`)

### `UX-01`: متن‌های داخلی صفحه `/admin/seo` فارسی ثابت (Hardcoded) هستند
- **شرح:** در `/en/admin/seo` و `/ar/admin/seo` فقط پوسته و منو ترجمه می‌شوند و محتوای داخلی صفحه فارسی است.
- **شواهد:** `abr-energy-frontend/src/app/[locale]/admin/seo/page.tsx`, `docs/reports/phase-23.5/final-report-fa.md`.
- **شدت:** پایین تا متوسط (`Low-Medium`) | **تاثیر کاربر:** پرسنل غیرفارسی‌زبان در صفحه سئو متن فارسی می‌بینند.
- **راه‌حل پیشنهادی:** انتقال کلیدهای متنی `/admin/seo` به `locales/{fa,ar,en}.json`.
- **نیازمند تایید مالک:** خیر | **بستن پیش از استقرار:** خیر (محدودیت پذیرفته‌شده فعلی).

### `UX-02`: دکمه‌های افزودن/حذف در `/admin/seo` برای نقش `analyst` در UI پنهان نشده‌اند
- **شرح:** Backend درخواست نوشتاری `analyst` را با `403` مسدود می‌کند، اما UI صفحه `/admin/seo` دکمه‌ها را مخفی نمی‌کند.
- **شواهد:** `abr-energy-frontend/src/app/[locale]/admin/seo/page.tsx` (`useAuthStore` بررسی نمی‌شود).
- **شدت:** پایین (`Low`) | **تاثیر کاربر:** سردرگمی نقش `analyst` هنگام کلیک روی دکمه‌های نوشتاری.
- **راه‌حل پیشنهادی:** مخفی‌سازی کنترل‌های نوشتاری در `/admin/seo` برای `analyst`.
- **نیازمند تایید مالک:** خیر | **بستن پیش از استقرار:** خیر.

### `UX-03`: نبود دکمه حذف حساب در `/dashboard/profile` و نبود حذف محاسبه در `/dashboard/calculations`
- **شرح:** در Backend اندپوینت `DELETE /api/v1/users/me/` موجود است اما در UI پروفایل دکمه‌ای وجود ندارد؛ همچنین در `/dashboard/calculations` دکمه حذف محاسبه یا انتقال مستقیم به `?edit=` وجود ندارد.
- **شواهد:** `abr-energy-frontend/src/app/[locale]/dashboard/profile/page.tsx`, `dashboard/calculations/page.tsx`.
- **شدت:** پایین (`Low`) | **تاثیر کاربر:** کاربر برای حذف حساب باید به پشتیبانی مراجعه کند.
- **راه‌حل پیشنهادی:** افزودن جریان تایید حذف حساب در `/dashboard/profile` در فاز بهبود محصولی.
- **نیازمند تایید مالک:** بله | **بستن پیش از استقرار:** خیر.

### `UX-04`: پاک‌سازی یا بایگانی فایل‌های منسوخ فاز ۱۲.۳۶
- **شرح:** فایل‌های قدیمی در `docs/admin-guides/` و `docs/user-guides/role-guides/` (طبق `legacy-document-disposition.md`) هنوز در مخزن حضور دارند.
- **شواهد:** `docs/reports/phase-24.3/legacy-document-disposition.md`.
- **شدت:** پایین (`Low`) | **تاثیر کاربر:** احتمال سردرگمی خوانندگان قدیمی با وجود بنر ارجاع در `user-guides/README.md`.
- **راه‌حل پیشنهادی:** اجرای بایگانی یا حذف کنترل‌شده در **Phase 24.4** با تایید مالک.
- **نیازمند تایید مالک:** بله | **بستن پیش از استقرار:** خیر.

---

## ۴. محدودیت‌های پذیرفته‌شده (`ACCEPTED LIMITATION`)

- **`ACC-01`:** نمایش `UNAVAILABLE` برای `failed_calculations`، `completion_rate` و `failed_calculations_series` در `/admin/analytics` (تلاش‌های ناموفق در DB ذخیره نمی‌شوند).
- **`ACC-02`:** نمایش حداکثر ۱۲ پنل بصری روی سقف نمای ایزومتریک (`MAX_ROOF_VISUAL_PANELS = 12`).
- **`ACC-03`:** قالب‌بندی عددی `en-US` در `StatusDonutChart` داشبورد مشتری (مطابق قرارداد تست‌های فعلی).
- **`ACC-04`:** غیرفعال بودن آیتم `/admin/products/attributes` (`disabled: true` در `navigation.ts`).
- **`ACC-05`:** نمایش نام لاتین زون‌های PSH در زبان عربی (`Ray`, `Flare`, `Taban`, `Khorshidi`).
- **`ACC-06`:** نبود رکورد `VERIFIED` در `EnvironmentalFactor` برای بلوط زاگرس (نمایش وضعیت علمی `UNAVAILABLE` / `PENDING` روی کارت انرژی).

---

## ۵. بهبودهای آتی (`FUTURE ENHANCEMENT`)

- **`ENH-01`:** افزودن فیلتر و صفحه‌بندی به صفحه `/admin/activity-log`.
- **`ENH-02`:** اتصال واقعی OAuth/API به Google Search Console و GA4 در تب Integrations صفحه `/admin/seo`.
- **`ENH-03`:** افزودن کنترل UI برای `maintenance_mode` در `/admin/settings`.
- **`ENH-04`:** تکمیل نسخه انگلیسی مستندات جدید کاربری و فنی در صورت نیاز بین‌المللی‌سازی مستندات.
