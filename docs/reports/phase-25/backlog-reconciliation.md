# تطبیق و تعیین تکلیف Backlog فاز ۲۴.۴ (Backlog Reconciliation) — Phase 25

**تاریخ:** 2026-12-08 | **مرجع پایه:** `docs/reports/phase-24.4/product-completion-backlog-final.md`

---

## ۱. موانع زیرساختی و استقرار (`INF-01` تا `INF-04`)

> **نکته کلیدی فاز ۲۵:** مالک پروژه شخصاً استقرار روی VPS را انجام می‌دهد و Docker اجباری نیست؛ بنابراین نبود `Dockerfile` برای Frontend به‌تنهایی مانع انتشار (`Release Blocker`) محسوب نمی‌شود و معیار نهایی، امکان اجرای صحیح برنامه روی محیط VPS مقصد است.

| شناسه | وضعیت قبلی (۲۴.۴) | وضعیت فعلی و دسته‌بندی (۲۵) | شواهد و توضیحات |
|---|---|---|---|
| **`INF-01`** | `NOT VERIFIED` (`RELEASE BLOCKER`) | `Environment Verification` | پشته Backend در Windows با `pytest` (660 passed) و `manage.py check` تایید شد، اما بیلد و اجرا روی Linux VPS مقصد هنوز تست نشده است. **نکته مهم:** در `requirements/base.txt` نسخه `django>=5.0,<5.1` ثبت شده در حالی که محیط توسعه با Django `5.2.16` تست شده است؛ تطابق نسخه در Linux باید بررسی شود. |
| **`INF-02`** | `BLOCKED` (`RELEASE BLOCKER`) | `Owner Decision Required` / `Post-v1` (اگر بدون Docker مستقر شود) | در صورت استقرار مستقیم Frontend با Node/PM2 پشت Nginx روی VPS، نبود `Dockerfile` برای Frontend **Release Blocker نیست** (`next build` موفق بوده است). تنها در صورتی که مالک استقرار Docker Compose کامل را انتخاب کند، افزودن `Dockerfile` برای Frontend لازم است. |
| **`INF-03`** | `NOT VERIFIED` (`RELEASE BLOCKER`) | `Environment Verification` | فونت‌های `Vazirmatn-Regular.ttf` و `Vazirmatn-Bold.ttf` در `AbrEnergy/apps/calculator/fonts/` همراه پروژه هستند و تست‌های PDF در Windows پاس شده‌اند. با این حال، خروجی PDF `fa`/`ar`/`en` روی سرور Linux VPS مقصد باید یک‌بار تولید و بازبینی بصری شود. |
| **`INF-04`** | `NOT VERIFIED` (`RELEASE BLOCKER`) | `Environment Verification` + `Owner Decision Required` | تنظیمات Production (`DEBUG=False`، `SECRET_KEY`، `ALLOWED_HOSTS`، `CORS_ALLOWED_ORIGINS`، `CSRF_TRUSTED_ORIGINS`، HTTPS، Redis، اجرای `migrate` روی PostgreSQL هدف و تست `pg_dump`/Restore) در کد `config/settings/production.py` آماده است اما باید روی VPS واقعی توسط مالک اجرا و تایید شود. |

---

## ۲. نقص‌های عملکردی (`FUNC-01`)

| شناسه | وضعیت قبلی (۲۴.۴) | وضعیت فعلی و دسته‌بندی (۲۵) | شواهد و توضیحات |
|---|---|---|---|
| **`FUNC-01`** | `CONFIRMED OPEN DEFECT` | `Owner Decision Required` | بررسی کد `AbrEnergy/apps/users/api/v1/views/auth.py` (خط ۴۶۰-۴۷۶) و `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx` تایید کرد که `POST /api/v1/auth/password-reset/` همچنان `501 Not Implemented` برمی‌گرداند. **تصمیم مالک:** یا اتصال سرویس SMTP و پیاده‌سازی توکن امن بازیابی پیش از Release v1، یا تایید صریح انتقال به Post-v1 با بازیابی دستی توسط ادمین/پشتیبانی. |

---

## ۳. مسائل تجربه کاربری و مستندات (`UX-01` تا `UX-04`)

| شناسه | وضعیت قبلی (۲۴.۴) | وضعیت فعلی و دسته‌بندی (۲۵) | شواهد و توضیحات |
|---|---|---|---|
| **`UX-01`** | `OPEN (NON-BLOCKING)` | `Release Warning` (غیرمسدودکننده) | متن‌های داخلی `abr-energy-frontend/src/app/[locale]/admin/seo/page.tsx` همچنان فارسی Hardcoded هستند؛ سایر بخش‌ها ۱۶۰۸ کلید هم‌تراز دارند. |
| **`UX-02`** | `OPEN (NON-BLOCKING)` | `Release Warning` (غیرمسدودکننده) | دکمه‌های افزودن/حذف در `/admin/seo` برای نقش `analyst` در UI پنهان نیستند، اما Backend درخواست نوشتاری را با `403` مسدود می‌کند. |
| **`UX-03`** | `OPEN (NON-BLOCKING)` | `Post-v1` | `DELETE /api/v1/users/me/` و `DELETE /api/v1/calculator/history/<pk>/` در Backend موجودند اما دکمه UI در `/dashboard/profile` و `/dashboard/calculations` ندارند. |
| **`UX-04`** | `EXECUTED IN PHASE 24.4 (PENDING OWNER ACCEPTANCE)` | `RESOLVED / PENDING OWNER ACCEPTANCE` | ممیزی فاز ۲۵ تایید کرد که **۸۶ فایل** قدیمی به‌همراه `README.md` (مجموع ۸۷ فایل، ۰ فایل صفر بایت) در `docs/archive/legacy/phase-12.36/` سالم موجودند و از مستندات فعال تفکیک شده‌اند. |

---

## ۴. محدودیت‌های پذیرفته‌شده (`ACC-01` تا `ACC-06`)

| شناسه | وضعیت فعلی (۲۵) | توضیح تاییدشده |
|---|---|---|
| **`ACC-01`** | `ACCEPTED LIMITATION` (`Post-v1`) | نمایش `UNAVAILABLE` برای `failed_calculations`، `completion_rate` و `failed_calculations_series` در `/admin/analytics` تایید شد. |
| **`ACC-02`** | `ACCEPTED LIMITATION` | سقف بصری ۱۲ پنل روی نمای ایزومتریک (`MAX_ROOF_VISUAL_PANELS = 12`) تایید شد. |
| **`ACC-03`** | `ACCEPTED LIMITATION` | قالب‌بندی عددی `en-US` در `StatusDonutChart` داشبورد مشتری مطابق قرارداد تست‌ها حفظ شده است. |
| **`ACC-04`** | `ACCEPTED LIMITATION` (`Post-v1`) | غیرفعال بودن `/admin/products/attributes` (`disabled: true` در `navigation.ts`) تایید شد. |
| **`ACC-05`** | `ACCEPTED LIMITATION` | نمایش نام لاتین زون‌های PSH در زبان عربی (`Ray`, `Flare`, `Taban`, `Khorshidi`) در `psh_zones.py` و `psh-zones.ts` تایید شد. |
| **`ACC-06`** | `ACCEPTED LIMITATION` (`Owner Decision Required` برای ورود داده) | نمایش `UNAVAILABLE` / `PENDING` برای معادل بلوط زاگرس تا زمان ورود رکورد علمی `VERIFIED` توسط مدیر/مهندس تایید شد. |

---

## ۵. بهبودهای آتی (`ENH-01` تا `ENH-04`)

| شناسه | وضعیت فعلی (۲۵) | توضیح |
|---|---|---|
| **`ENH-01`** | `Post-v1` | افزودن فیلتر و صفحه‌بندی به `/admin/activity-log`. |
| **`ENH-02`** | `Post-v1` | اتصال واقعی OAuth/API به GSC و GA4 در تب Integrations صفحه `/admin/seo`. |
| **`ENH-03`** | `Post-v1` | افزودن کنترل UI برای `maintenance_mode` در `/admin/settings`. |
| **`ENH-04`** | `Post-v1` | به‌روزرسانی `docs/user-guides/role-matrix-en.md` (`UPDATE REQUIRED`) و تکمیل نسخه انگلیسی مستندات جدید. |
