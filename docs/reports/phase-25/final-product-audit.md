# ممیزی نهایی محصول (Final Product Audit) — Phase 25

**پروژه:** AbarEnergy (`E:\Ilia Jamali\prog\abar\AbrEnergy`)  
**شاخه:** `master`  
**تاریخ:** 2026-12-08  
**فاز:** Phase 25 — Final Product Audit & Feature Freeze  

---

## ۱. خلاصه اجرایی ممیزی

در فاز ۲۵، محصول **AbarEnergy** از نظر تطابق قابلیت‌های واقعی Backend، Frontend، دیتابیس، امنیت، RBAC، بومی‌سازی، خروجی PDF/PNG، مستندات و پیش‌نیازهای استقرار روی VPS ممیزی شد.

- **هسته ماشین‌حساب خورشیدی:** فرمول‌های تاییدشده مالک (`P = E / (PSH × 0.76)`، `B = (1.25 × E × D) / V` با `V = 48` برای لیتیوم و `V = 12` برای سرب-اسید، `Panel Count = ceil(P / panel_w)` و `Actual Array Power = Panel Count × panel_w`) در `AbrEnergy/apps/calculator/services.py` بدون تغییر و با دقت `Decimal` پیاده‌سازی و با تست‌های خودکار تایید شده‌اند.
- **داده‌های شهر و زون‌های PSH:** چهار زون رسمی (`Ray: PSH < 5.5` با رنگ `#2EC4B6`، `Flare: 5.5 <= PSH < 6.0` با `#3AB6FF`، `Taban: 6.0 <= PSH <= 6.5` با `#FF006E` و `Khorshidi: PSH > 6.5` با `#FB5607`) در Backend (`psh_zones.py`) و Frontend (`psh-zones.ts`) هم‌خوان هستند و سیاست عربی حفظ نام لاتین زون‌ها رعایت شده است.
- **محدوده نسخه اول (v1):** موارد خارج از محدوده (Odoo Integration، Premium، Lead Generation، Billing، Subscription، فرمول‌های تاییدنشده On-Grid/Hybrid) در محدوده Release v1 قرار ندارند و هیچ قابلیت جدیدی اضافه نشده است.
- **تست‌ها و کیفیت کد:**
  - Backend: `python manage.py check` بدون خطا، `makemigrations --check --dry-run` بدون تغییر معوق، و `python -m pytest` با **660 passed** (۰ خطا، ۱ هشدار `openpyxl`).
  - Frontend: `tsc --noEmit` بدون خطا، `eslint` با **۰ خطا** (۵۴ هشدار)، `vitest run` با **126 فایل / 883 تست passed** و `next build` موفق.
  - E2E (Playwright): به دلیل نیاز به اجرای سرور زنده و تغییر داده دیتابیس محلی، در این فاز بدون محیط ایزوله E2E اجرا نشد (محدودیت محیط تست).

---

## ۲. ممیزی بخش‌های اصلی محصول

### ۲.۱. هسته ماشین‌حساب خورشیدی (`COMPLETE` با محدودیت‌های مستند)
- **مسیرهای Frontend:** `/[locale]/calculator` و `/[locale]/calculator/results/[id]` و `/[locale]/energy-card/[token]`.
- **Endpointهای Backend:**
  - `POST /api/v1/calculator/calculate/`
  - `POST /api/v1/calculator/pdf/`
  - `POST /api/v1/calculator/off-grid/`
  - `GET, POST /api/v1/calculator/history/` و `GET, PATCH, DELETE /api/v1/calculator/history/<uuid:pk>/`
  - `POST /api/v1/calculator/cards/`، `GET /api/v1/calculator/cards/public/<str:token>/`، `GET /api/v1/calculator/cards/<uuid:pk>/download/` و اکشن‌های `publish`/`revoke`/`regenerate-token`
  - کاتالوگ عمومی: `/api/v1/calculator/catalog/{appliances,categories,provinces,cities,zones,panels}/`
- **مدل‌ها و سرویس‌ها:** `services.py`, `calculator.py`, `psh_zones.py`, `pdf_service.py`, `card_image.py`, `environmental.py`, `gamification.py`, `session.py`.
- **شواهد اجرایی:** تست‌های `test_engineering_calculator.py`, `test_phase14_foundation.py`, `test_phase15_load_builder.py`, `test_phase16_solar_sizing.py`, `test_phase17_1_server_authoritative.py`, `test_phase18_energy_card_gamification.py`, `test_phase22_1_edit_snapshot.py` و تست‌های Vitest بخش `calculator/` همگی پاس شدند.
- **نواقص / محدودیت‌ها:**
  - `ACC-02`: نمایش حداکثر ۱۲ پنل بصری روی سقف نمای ایزومتریک (`MAX_ROOF_VISUAL_PANELS = 12`) — محدودیت پذیرفته‌شده بصری.
  - `ACC-06`: نبود رکورد `VERIFIED` برای بلوط زاگرس در `EnvironmentalFactor` (نمایش `UNAVAILABLE` / `PENDING` تا زمان ورود داده علمی تاییدشده).
  - `UX-03`: در `/dashboard/calculations` دکمه حذف محاسبه از UI وجود ندارد (فقط در API موجود است).

### ۲.۲. داده شهرها و PSH (`COMPLETE`)
- تطابق کامل بین `AbrEnergy/apps/calculator/psh_zones.py` و `abr-energy-frontend/src/lib/psh-zones.ts` برای هر ۴ زون، آستانه‌های مرزی، رنگ‌ها و نام‌های `fa`/`en`/`ar`.
- تست `test_phase20_psh_zones_and_cities.py` و `phase-20-psh-zones-and-cities.test.tsx` پاس شدند.

### ۲.۳. حساب کاربری و امنیت (`COMPLETE` به جز `FUNC-01`)
- احراز هویت بر پایه JWT داخل کوکی `HttpOnly`، اعمال `enforce_csrf` روی درخواست‌های تغییردهنده، ابطال Refresh Token در خروج، و `Rate Limiting` با `AuthAnonRateThrottle`.
- **نقص باز (`FUNC-01`):** `POST /api/v1/auth/password-reset/` همچنان `501 Not Implemented` برمی‌گرداند و صفحه `/forgot-password` پیام عدم دسترسی نمایش می‌دهد. نیازمند تصمیم مالک (اتصال SMTP پیش از v1 یا انتقال به Post-v1 با پشتیبانی دستی).
- **نقص غیرمسدودکننده (`UX-03`):** `DELETE /api/v1/users/me/` در Backend پیاده‌سازی شده ولی دکمه حذف حساب در `/dashboard/profile` وجود ندارد.

### ۲.۴. نقش‌ها و پنل مدیریت (`COMPLETE` با محدودیت‌های جزئی UI)
- ۹ نقش احرازشده در `UserRole` (`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `analyst`, `engineer`, `customer`) + کاربر مهمان (`Anonymous`).
- مجوزهای Backend در `permissions.py` با تست‌های RBAC (`test_phase12_27_rbac.py`, `test_phase12_28_rbac_comprehensive.py`, `test_phase12_37_security_rbac_remediation.py`) تایید شده‌اند.
- **نقص جزئی (`UX-02`):** در `/admin/seo` دکمه‌های افزودن/حذف کلمه کلیدی برای نقش `analyst` در UI مخفی نشده‌اند، اما Backend درخواست نوشتاری را با `403` مسدود می‌کند.

### ۲.۵. مدیریت و محتوای سایت (`COMPLETE` با موارد غیرفعال/نمایشی مستند)
- بخش‌های Dashboard، مدیریت کاربران، کاتالوگ محصولات، مصرف‌کننده‌ها، پنل‌ها، زون‌ها، شهرها، مقالات، پروژه‌ها، خدمات، گالری، رسانه، پورتفولیو (`/creator/ilia-jamali`) و تنظیمات سایت پیاده‌سازی و با `next build` و تست‌ها تایید شده‌اند.
- **موارد ناقص یا نمایشی:**
  - `ACC-04`: `/admin/products/attributes` در `navigation.ts` با `disabled: true` غیرفعال است.
  - `ACC-01`: فیلدهای `failed_calculations`، `completion_rate` و `failed_calculations_series` در `/admin/analytics` مقدار `UNAVAILABLE` نمایش می‌دهند.
  - `ENH-02`: کارت‌های Integrations (GSC/GA4) در `/admin/seo` نمایشی هستند.
  - `ENH-03`: کنترل UI برای `maintenance_mode` در `/admin/settings` وجود ندارد.

### ۲.۶. تجربه کاربری و بین‌المللی‌سازی (`COMPLETE` با استثنای `/admin/seo`)
- سه زبان `fa`، `ar` و `en` هرکدام دارای **1,608 کلید** کاملاً هم‌تراز در `locales/{fa,ar,en}.json` (۰ کلید گمشده یا اضافه).
- `UX-01`: متن‌های داخلی `/admin/seo` همچنان فارسی Hardcoded هستند (غیرمسدودکننده).
- `ACC-03`: قالب‌بندی عددی `en-US` در `StatusDonutChart` داشبورد مشتری مطابق قرارداد تست‌های فعلی حفظ شده است.

### ۲.۷. PDF و فایل‌های خروجی (`COMPLETE` در Windows — نیازمند تایید رندر در محیط Linux VPS)
- فونت‌های `Vazirmatn-Regular.ttf` و `Vazirmatn-Bold.ttf` در `AbrEnergy/apps/calculator/fonts/` همراه پروژه بسته‌بندی شده‌اند.
- تست‌های `test_phase19_6_pdf_rtl.py` و `test_phase19_9_pdf_fonts.py` در Windows پاس شدند.
- بررسی رندر واقعی PDF در محیط Linux VPS مقصد (`INF-03`) به‌عنوان محدودیت محیط تست فعلی (Windows) ثبت می‌شود و نه نقص قطعی کد.

---

## ۳. ممیزی آرشیو مستندات Phase 24.4

- بررسی `docs/archive/legacy/phase-12.36/` نشان داد **86 فایل** مندرج در `legacy-archive-manifest.md` به‌علاوه فایل شاخص `README.md` (مجموع **87 فایل**) همگی سالم و غیرصفر بایت در مقصد حضور دارند و هیچ فایل قدیمی ناخواسته حذف نشده است.
- تفکیک مستندات فعال (`docs/README.fa.md`، `role-matrix-fa.md` و راهنماهای ۲۴.۳) از مستندات آرشیوی برقرار است. `role-matrix-en.md` با برچسب `UPDATE REQUIRED` در محل باقی مانده است (`ENH-04`).
