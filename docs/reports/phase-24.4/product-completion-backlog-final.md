# فهرست نهایی تکمیل محصول و موانع انتشار (Product Completion Backlog — Final) — Phase 24.4

**تاریخ:** 2026-12-08  
**منبع پایه:** [product-completion-backlog.md](../phase-24.3/product-completion-backlog.md) (فاز ۲۴.۳)  
**تغییر در فاز ۲۴.۴:** بدون حذف، کاهش سطح یا بستن پنهانی هیچ موردی؛ صرفاً افزودن ستون/وضعیت شفاف تایید و به‌روزرسانی وضعیت اجرایی `UX-04` پس از آرشیو مستندات فاز ۱۲.۳۶.

---

## ۱. موانع زیرساختی و استقرار (`INFRASTRUCTURE BLOCKER` / `RELEASE BLOCKER`)

### `INF-01`: عدم تایید بیلد Docker و اجرای پشته Backend روی Linux
- **شرح:** فایل‌های `AbrEnergy/docker/Dockerfile` و `AbrEnergy/docker-compose.prod.yml` در محیط توسعه Windows قابل اجرا نبوده‌اند و هنوز روی میزبان/رانر Linux بیلد و تست نشده‌اند.
- **شواهد:** `docs/reports/phase-23.5/docker-linux-verification.md`، `docs/reports/phase-23.5/release-gate.md`.
- **شدت:** بحرانی (`Critical`)
- **تاثیر کاربر:** عدم امکان استقرار مطمئن در Production.
- **راه‌حل پیشنهادی:** اجرای کامل چک‌لیست Linux/Docker (`docker compose config` و بیلد/اجرای استک) در رانر یا سرور Staging لینوکس پیش از Go-Live.
- **نیازمند تایید مالک:** خیر (الزام فنی)
- **وضعیت مانع انتشار (Release-Blocking Status):** **بله — `RELEASE BLOCKER`**
- **وضعیت تایید (Verification Status):** `NOT VERIFIED` (باز برای **Phase 25/26**)

### `INF-02`: نبود `Dockerfile` و سرویس Frontend در `docker-compose.prod.yml`
- **شرح:** پوشه `abr-energy-frontend/` فاقد `Dockerfile` است و در `AbrEnergy/docker-compose.prod.yml` تعریف نشده است.
- **شواهد:** `docs/reports/phase-23.5/docker-linux-verification.md` (بند ۲.۳).
- **شدت:** بحرانی (`Critical`)
- **تاثیر کاربر:** عدم وجود بسته استقرار یکپارچه برای رابط کاربری Next.js.
- **راه‌حل پیشنهادی:** افزودن `Dockerfile` چندمرحله‌ای برای Next.js و تعریف سرویس `frontend` در Compose (یا مستندسازی و استقرار Node/PM2 پشت Nginx).
- **نیازمند تایید مالک:** بله (انتخاب الگوی میزبانی)
- **وضعیت مانع انتشار (Release-Blocking Status):** **بله — `RELEASE BLOCKER`**
- **وضعیت تایید (Verification Status):** `BLOCKED` (باز برای **Phase 25/26**)

### `INF-03`: عدم تایید رندر PDF فارسی/عربی/انگلیسی در کانتینر Linux
- **شرح:** تولید PDF با `Vazirmatn` در Windows تایید شده، اما در کانتینر Linux اجرا و بازبینی بصری نشده است.
- **شواهد:** `docs/reports/phase-23.5/pdf-production-verification.md`.
- **شدت:** بالا (`High`)
- **تاثیر کاربر:** ریسک افت کیفیت یا نبود فونت فارسی در خروجی PDF سرور لینوکس.
- **راه‌حل پیشنهادی:** تولید PDFهای نمونه `fa`/`ar`/`en` داخل کانتینر `django` لینوکس و بازبینی بصری پس از بیلد ایمیج Linux.
- **نیازمند تایید مالک:** خیر
- **وضعیت مانع انتشار (Release-Blocking Status):** **بله — `RELEASE BLOCKER`**
- **وضعیت تایید (Verification Status):** `NOT VERIFIED` (باز برای **Phase 25/26**)

### `INF-04`: عدم تایید `.env`، HTTPS، CORS/CSRF، `migrate` و Backup/Restore در Staging/Production
- **شرح:** متغیرهای امنیتی Production، اجرای `migrate` روی دیتابیس هدف و بازیابی بکاپ تست نشده‌اند.
- **شواهد:** `docs/reports/phase-23.5/operations-readiness.md`، `migration-closure.md`، `security-regression.md`.
- **شدت:** بحرانی (`Critical`)
- **تاثیر کاربر:** ریسک از کار افتادن احراز هویت/کوکی یا از دست رفتن داده.
- **راه‌حل پیشنهادی:** پیکربندی Staging با دامنه واقعی، تست HTTPS/CORS/CSRF، اجرای `migrate` و تست عملی `pg_dump`/Restore.
- **نیازمند تایید مالک:** بله (دسترسی زیرساخت و دامنه)
- **وضعیت مانع انتشار (Release-Blocking Status):** **بله — `RELEASE BLOCKER`**
- **وضعیت تایید (Verification Status):** `NOT VERIFIED` (باز برای **Phase 25/26**)

*(توضیح دسته‌بندی: موارد `SECURITY BLOCKER` و `DATA INTEGRITY BLOCKER` مستقل در گزارش ۲۴.۳ وجود نداشته‌اند؛ ریسک‌های امنیتی/بکاپ محیط Production در `INF-04` پوشش داده شده‌اند و در کد محلی همه تست‌های امنیتی و یکپارچگی داده پاس شده‌اند.)*

---

## ۲. نقص‌های عملکردی (`FUNCTIONAL DEFECT`)

### `FUNC-01`: بازیابی رمز عبور ایمیلی غیرفعال است (`501 Stub`)
- **شرح:** اندپوینت `POST /api/v1/auth/password-reset/` ایمیل بازیابی ارسال نمی‌کند و کد `501` برمی‌گرداند؛ صفحه `/forgot-password` پیام عدم دسترسی نمایش می‌دهد.
- **شواهد:** `AbrEnergy/apps/users/api/v1/views/auth.py`، `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx`.
- **شدت:** متوسط تا بالا (`Medium-High`)
- **تاثیر کاربر:** کاربر در صورت فراموشی رمز بدون دخالت ادمین نمی‌تواند رمز خود را بازیابی کند.
- **راه‌حل پیشنهادی:** اتصال سرویس SMTP و پیاده‌سازی توکن امن بازیابی رمز، یا تایید رسمی پشتیبانی دستی برای نسخه اول.
- **نیازمند تایید مالک:** بله (تصمیم محصولی درباره SMTP پیش از انتشار)
- **وضعیت مانع انتشار (Release-Blocking Status):** وابسته به تصمیم مالک
- **وضعیت تایید (Verification Status):** `CONFIRMED OPEN DEFECT` (باز برای **Phase 25**)

---

## ۳. مسائل تجربه کاربری و مستندات (`UX / DOCUMENTATION ISSUE`)

### `UX-01`: متن‌های داخلی صفحه `/admin/seo` فارسی ثابت (Hardcoded) هستند
- **شرح:** در `/en/admin/seo` و `/ar/admin/seo` فقط پوسته و منو ترجمه می‌شوند و محتوای داخلی صفحه فارسی است.
- **شواهد:** `abr-energy-frontend/src/app/[locale]/admin/seo/page.tsx`، `docs/reports/phase-23.5/final-report-fa.md`.
- **شدت:** پایین تا متوسط (`Low-Medium`)
- **تاثیر کاربر:** پرسنل غیرفارسی‌زبان در صفحه سئو متن فارسی می‌بینند.
- **راه‌حل پیشنهادی:** انتقال کلیدهای متنی `/admin/seo` به `locales/{fa,ar,en}.json`.
- **نیازمند تایید مالک:** خیر
- **وضعیت مانع انتشار (Release-Blocking Status):** خیر (محدودیت پذیرفته‌شده فعلی)
- **وضعیت تایید (Verification Status):** `OPEN (NON-BLOCKING)`

### `UX-02`: دکمه‌های افزودن/حذف در `/admin/seo` برای نقش `analyst` در UI پنهان نشده‌اند
- **شرح:** Backend درخواست نوشتاری `analyst` را با `403` مسدود می‌کند، اما UI صفحه `/admin/seo` دکمه‌ها را مخفی نمی‌کند.
- **شواهد:** `abr-energy-frontend/src/app/[locale]/admin/seo/page.tsx` (`useAuthStore` بررسی نمی‌شود).
- **شدت:** پایین (`Low`)
- **تاثیر کاربر:** سردرگمی نقش `analyst` هنگام کلیک روی دکمه‌های نوشتاری.
- **راه‌حل پیشنهادی:** مخفی‌سازی کنترل‌های نوشتاری در `/admin/seo` برای `analyst`.
- **نیازمند تایید مالک:** خیر
- **وضعیت مانع انتشار (Release-Blocking Status):** خیر
- **وضعیت تایید (Verification Status):** `OPEN (NON-BLOCKING)`

### `UX-03`: نبود دکمه حذف حساب در `/dashboard/profile` و نبود حذف محاسبه در `/dashboard/calculations`
- **شرح:** در Backend اندپوینت `DELETE /api/v1/users/me/` موجود است اما در UI پروفایل دکمه‌ای وجود ندارد؛ همچنین در `/dashboard/calculations` دکمه حذف محاسبه یا انتقال مستقیم به `?edit=` وجود ندارد.
- **شواهد:** `abr-energy-frontend/src/app/[locale]/dashboard/profile/page.tsx`، `dashboard/calculations/page.tsx`.
- **شدت:** پایین (`Low`)
- **تاثیر کاربر:** کاربر برای حذف حساب باید به پشتیبانی مراجعه کند.
- **راه‌حل پیشنهادی:** افزودن جریان تایید حذف حساب در `/dashboard/profile` در فاز بهبود محصولی.
- **نیازمند تایید مالک:** بله
- **وضعیت مانع انتشار (Release-Blocking Status):** خیر
- **وضعیت تایید (Verification Status):** `OPEN (NON-BLOCKING)`

### `UX-04`: پاک‌سازی یا بایگانی فایل‌های منسوخ فاز ۱۲.۳۶
- **شرح:** فایل‌های قدیمی در `docs/admin-guides/` و `docs/user-guides/role-guides/` (طبق `legacy-document-disposition.md`) در فاز ۲۴.۳ هنوز در مخزن حضور داشتند.
- **شواهد:** `docs/reports/phase-24.3/legacy-document-disposition.md`، `docs/reports/phase-24.4/legacy-archive-manifest.md`.
- **شدت:** پایین (`Low`)
- **تاثیر کاربر:** احتمال سردرگمی خوانندگان قدیمی پیش از بایگانی.
- **راه‌حل پیشنهادی:** اجرای بایگانی کنترل‌شده در **Phase 24.4** بدون حذف اسناد و فایل‌های باینری تاریخی.
- **نیازمند تایید مالک:** بله (تایید نهایی بسته فاز ۲۴.۴)
- **وضعیت مانع انتشار (Release-Blocking Status):** خیر
- **وضعیت تایید (Verification Status):** `EXECUTED IN PHASE 24.4 (PENDING OWNER ACCEPTANCE)` — تعداد ۸۶ فایل قدیمی به `docs/archive/legacy/phase-12.36/` منتقل شدند و `role-matrix-en.md` با برچسب `UPDATE REQUIRED` در محل باقی ماند.

---

## ۴. محدودیت‌های پذیرفته‌شده (`ACCEPTED LIMITATION`)

| شناسه | شرح | شواهد | شدت | تاثیر کاربر | راه‌حل پیشنهادی | نیازمند تایید مالک | مانع انتشار | وضعیت تایید |
|---|---|---|---|---|---|---|---|---|
| **`ACC-01`** | نمایش `UNAVAILABLE` برای `failed_calculations`، `completion_rate` و `failed_calculations_series` در `/admin/analytics` (تلاش‌های ناموفق در DB ذخیره نمی‌شوند). | `analytics_service.py`، `phase-23.5/release-gate.md` | پایین | نمایش وضعیت ناموجود برای خطاهای محاسبه | در صورت نیاز، ثبت رویداد خطا در فاز بهبود آتی | خیر (پذیرفته‌شده) | خیر | `ACCEPTED LIMITATION` |
| **`ACC-02`** | نمایش حداکثر ۱۲ پنل بصری روی سقف نمای ایزومتریک (`MAX_ROOF_VISUAL_PANELS = 12`). | `IsometricBuilding.tsx` | پایین | نمایش سقف حداکثر با ۱۲ پنل نمادین | حفظ به‌عنوان محدودیت بصری تاییدشده | خیر (پذیرفته‌شده) | خیر | `ACCEPTED LIMITATION` |
| **`ACC-03`** | قالب‌بندی عددی `en-US` در `StatusDonutChart` داشبورد مشتری (مطابق قرارداد تست‌های فعلی). | `StatusDonutChart`، `phase-23.5/release-gate.md` | پایین | نمایش اعداد انگلیسی داخل نمودار دونات | هم‌گام‌سازی قالب عدد با تغییر قرارداد تست در آینده | خیر (پذیرفته‌شده) | خیر | `ACCEPTED LIMITATION` |
| **`ACC-04`** | غیرفعال بودن آیتم `/admin/products/attributes` (`disabled: true` در `navigation.ts`). | `abr-energy-frontend/src/config/navigation.ts` | پایین | عدم دسترسی به صفحه ویژگی‌های محصول در منو | پیاده‌سازی صفحه در فازهای آتی در صورت نیاز | خیر (پذیرفته‌شده) | خیر | `ACCEPTED LIMITATION` |
| **`ACC-05`** | نمایش نام لاتین زون‌های PSH در زبان عربی (`Ray`, `Flare`, `Taban`, `Khorshidi`). | `psh_zones.py`، `i18n-fallback-policy.md` | پایین | نمایش نام لاتین زون در رابط عربی | سیاست رسمی تاییدشده Fallback عربی | خیر (پذیرفته‌شده) | خیر | `ACCEPTED LIMITATION` |
| **`ACC-06`** | نبود رکورد `VERIFIED` در `EnvironmentalFactor` برای بلوط زاگرس (نمایش وضعیت علمی `UNAVAILABLE` / `PENDING` روی کارت انرژی). | `environmental.py`، `energy-card-and-sharing-fa.md` | پایین | عدم نمایش عدد معادل بلوط زاگرس تا ثبت داده علمی تاییدشده | افزودن رکورد علمی تاییدشده توسط مدیر/مهندس | بله (ورود داده علمی) | خیر | `ACCEPTED LIMITATION` |

---

## ۵. بهبودهای آتی (`FUTURE ENHANCEMENT`)

| شناسه | شرح | شواهد | شدت | تاثیر کاربر | راه‌حل پیشنهادی | نیازمند تایید مالک | مانع انتشار | وضعیت تایید |
|---|---|---|---|---|---|---|---|---|
| **`ENH-01`** | افزودن فیلتر و صفحه‌بندی به صفحه `/admin/activity-log`. | `admin/activity-log/page.tsx` | پایین | مرور سخت‌تر لاگ‌های حجیم | افزودن فیلتر و pagination در نسخه آتی | خیر | خیر | `FUTURE ENHANCEMENT` |
| **`ENH-02`** | اتصال واقعی OAuth/API به Google Search Console و GA4 در تب Integrations صفحه `/admin/seo`. | `admin/seo/page.tsx` | پایین | کارت‌های Integrations فعلاً نمایشی هستند | اتصال OAuth در فاز توسعه آتی | بله | خیر | `FUTURE ENHANCEMENT` |
| **`ENH-03`** | افزودن کنترل UI برای `maintenance_mode` در `/admin/settings`. | `SiteSettings`، `known-limitations-and-deferred-items-fa.md` | پایین | عدم تغییر وضعیت تعمیر از UI | افزودن فیلد به فرم `/admin/settings` | خیر | خیر | `FUTURE ENHANCEMENT` |
| **`ENH-04`** | تکمیل نسخه انگلیسی مستندات جدید کاربری و فنی در صورت نیاز بین‌المللی‌سازی مستندات. | `docs/user-guides/role-matrix-en.md` (`UPDATE REQUIRED`) | پایین | به‌روز نبودن ماتریس انگلیسی فعلی | ترجمه و هم‌گام‌سازی بسته مستندات جدید با نسخه فارسی | بله | خیر | `FUTURE ENHANCEMENT` |
