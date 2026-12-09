# مرکز جامع مستندات سامانه ابر انرژی (AbarEnergy Documentation Hub)

- **نسخه بسته مستندات:** `v24.4` (بسته نهایی فاز ۲۴)
- **وضعیت تکمیل فاز ۲۴:** تکمیل‌شده (Documentation-Only — بسته مستندات یکپارچه و آماده تایید مالک پیش از **Phase 25**)
- **تاریخ آخرین بازبینی و ممیزی:** `2026-12-08`
- **نقطه ورود رسمی (Official Entry Point):** `docs/README.fa.md`

> [!NOTE]
> این سند **نقطه ورود اصلی و رسمی** تمام مستندات به‌روز سامانه **ابر انرژی (AbarEnergy)** است. تمام مطالب بر اساس کد منبع فعلی Backend (`AbrEnergy/`)، Frontend (`abr-energy-frontend/`) و گزارش‌های تاییدشده فازهای ۲۳.۵، ۲۴.۱، ۲۴.۲، ۲۴.۳ و ۲۴.۴ تدوین شده‌اند.
> *(اسناد قدیمی و منسوخ دوره ۱۲.۳۶ در فاز ۲۴.۴ بدون حذف محتوای تاریخی به مسیر [آرشیو تاریخی فاز ۱۲.۳۶](archive/legacy/phase-12.36/README.md) منتقل شده‌اند.)*

> [!WARNING]
> **تذکر مهم درباره آمادگی استقرار (Production Readiness):** تکمیل مستندات در فاز ۲۴ به معنای آماده بودن سامانه برای استقرار در Production نیست. بر اساس [گزارش نهایی Release Gate (فاز ۲۳.۵)](reports/phase-23.5/release-gate.md)، وضعیت استقرار همچنان **`BLOCKED ON INFRASTRUCTURE VERIFICATION`** است.

---

## ۱. ابر انرژی چیست؟
**ابر انرژی (AbarEnergy)** یک پلتفرم مهندسی، محتوایی و تحلیلی در حوزه سیستم‌های انرژی خورشیدی است که امکانات زیر را به‌صورت سه‌زبانه (**فارسی `fa` [RTL]**، **عربی `ar` [RTL]** و **انگلیسی `en` [LTR]**) ارائه می‌دهد:
- **ماشین‌حساب خورشیدی Off-Grid** با کاتالوگ لوازم خانگی، واریانت‌ها، انتخاب استان/شهر و زون‌های PSH، نمای ایزومتریک زنده، خروجی PDF و کارت انرژی (Energy Card) با کد QR و گیمیفیکیشن.
- **پورتال مشتری (`/dashboard`)** برای مرور تاریخچه محاسبات، نمودارها، اعلان‌ها و پروفایل.
- **پنل مدیریت ۹ نقشه (`/admin`)** برای مدیریت کاتالوگ محصولات، محتوا (مقالات، خدمات، پروژه‌ها، استودیو صفحه اصلی)، پشتیبانی، سئو، کاتالوگ ماشین‌حساب، آنالیتیکس BI، کاربران و تنظیمات کلان.

---

## ۲. چه کسی کدام راهنما را بخواند؟ (ترتیب پیشنهادی مطالعه)
- **مشتریان و بازدیدکنندگان:** ابتدا [راهنمای مشتری](user-guides/roles/customer-fa.md) یا [بازدیدکننده مهمان](user-guides/roles/anonymous-user-fa.md) و سپس [راهنمای ماشین‌حساب](user-guides/features/solar-calculator-fa.md) را مطالعه کنید.
- **مدیران و پرسنل پنل مدیریت:** ابتدا [خلاصه دسترسی نقش‌ها](user-guides/roles/role-access-summary-fa.md) و راهنمای نقش خود را بخوانید، سپس به راهنمای عملیات مدیریتی مربوطه مراجعه کنید.
- **تیم پشتیبانی:** علاوه بر [راهنمای مدیر پشتیبانی](user-guides/roles/support-manager-fa.md)، بخش [راهنماهای عیب‌یابی](user-guides/troubleshooting/faq-fa.md) را دنبال کنید.
- **توسعه‌دهندگان و مهندسان استقرار (DevOps):** به ترتیب [نمای کلی پروژه](developer-guides/project-overview-fa.md)، [معماری سامانه](developer-guides/architecture-fa.md)، راهنمای Backend/Frontend و سپس [استقرار و بازگشت](developer-guides/deployment-and-rollback-fa.md) را مطالعه کنید.

---

## ۳. راهنماهای نقش‌های سامانه (۱۰ راهنما)
- [مرکز راهنماهای نقش‌ها](user-guides/roles/README.fa.md) | [ماتریس جامع دسترسی‌ها](user-guides/role-matrix-fa.md) | [خلاصه دسترسی نقش‌ها](user-guides/roles/role-access-summary-fa.md)
1. [مدیر ارشد سیستم (`super_admin`)](user-guides/roles/super-admin-fa.md)
2. [مدیر وب‌سایت (`website_admin`)](user-guides/roles/website-admin-fa.md)
3. [مدیر محتوا (`content_manager`)](user-guides/roles/content-manager-fa.md)
4. [مدیر محصولات (`product_manager`)](user-guides/roles/product-manager-fa.md)
5. [مدیر پشتیبانی (`support_manager`)](user-guides/roles/support-manager-fa.md)
6. [مدیر سئو (`seo_manager`)](user-guides/roles/seo-manager-fa.md)
7. [مهندس فنی (`engineer`)](user-guides/roles/engineer-fa.md)
8. [تحلیل‌گر داده (`analyst`)](user-guides/roles/analyst-fa.md)
9. [مشتری (`customer`)](user-guides/roles/customer-fa.md)
10. [بازدیدکننده مهمان (`Anonymous`)](user-guides/roles/anonymous-user-fa.md)

---

## ۴. راهنماهای قابلیت‌های محصول (۱۴ راهنما)
1. [ماشین‌حساب خورشیدی](user-guides/features/solar-calculator-fa.md)
2. [کاتالوگ لوازم خانگی](user-guides/features/appliance-catalog-fa.md)
3. [موقعیت مکانی و زون‌های PSH](user-guides/features/location-and-psh-zones-fa.md)
4. [پنل‌های خورشیدی و تنظیمات سامانه](user-guides/features/solar-panels-and-system-settings-fa.md)
5. [صفحه نتایج محاسبه](user-guides/features/calculation-results-fa.md)
6. [نمای ایزومتریک ساختمان](user-guides/features/isometric-visualization-fa.md)
7. [خروجی PDF گزارش محاسبات](user-guides/features/pdf-export-fa.md)
8. [کارت انرژی و اشتراک‌گذاری](user-guides/features/energy-card-and-sharing-fa.md)
9. [داشبورد مشتری](user-guides/features/customer-dashboard-fa.md)
10. [تاریخچه محاسبات و ویرایش (`?edit=`)](user-guides/features/calculation-history-and-editing-fa.md)
11. [بازی‌وارسازی و دستاوردها (Gamification)](user-guides/features/gamification-fa.md)
12. [استعلام پروژه و درخواست تماس](user-guides/features/project-inquiry-fa.md)
13. [چندزبانه‌سازی و RTL/LTR (`fa`/`ar`/`en`)](user-guides/features/internationalization-fa.md)
14. [صفحات عمومی و صفحه مخفی سازنده](user-guides/features/public-pages-and-portfolio-fa.md)

---

## ۵. راهنماهای عملیات مدیریت (۱۰ راهنما)
1. [داشبورد ادمین](user-guides/administration/admin-dashboard-fa.md)
2. [مدیریت کاربران و نقش‌ها](user-guides/administration/user-and-role-management-fa.md)
3. [مدیریت کاتالوگ لوازم و دستاوردها](user-guides/administration/catalog-management-fa.md)
4. [مدیریت زون‌های PSH و شهرها](user-guides/administration/psh-zone-and-city-management-fa.md)
5. [مدیریت پنل‌های خورشیدی](user-guides/administration/solar-panel-management-fa.md)
6. [تحلیل داده و گزارش‌گیری BI](user-guides/administration/analytics-and-reporting-fa.md)
7. [مدیریت سئو و کلمات کلیدی](user-guides/administration/seo-management-fa.md)
8. [تنظیمات کلان سامانه](user-guides/administration/system-settings-fa.md)
9. [عملیات امنیتی و حساب‌های کاربری](user-guides/administration/security-and-account-operations-fa.md)
10. [یکپارچگی داده‌ها و مدیریت وابستگی‌ها](user-guides/administration/data-integrity-and-dependency-management-fa.md)

---

## ۶. فهرست راهنماهای عیب‌یابی و پشتیبانی (۸ راهنما)
1. [حساب کاربری و احراز هویت](user-guides/troubleshooting/account-and-authentication-fa.md)
2. [خطاهای ماشین‌حساب خورشیدی](user-guides/troubleshooting/calculator-errors-fa.md)
3. [خطاهای نتایج و تاریخچه محاسبات](user-guides/troubleshooting/results-and-history-errors-fa.md)
4. [خطاهای PDF و کارت انرژی](user-guides/troubleshooting/pdf-and-energy-card-errors-fa.md)
5. [خطاهای پنل مدیریت و مجوزها](user-guides/troubleshooting/admin-and-permission-errors-fa.md)
6. [خطاهای بومی‌سازی و نمایش](user-guides/troubleshooting/localization-and-display-errors-fa.md)
7. [خطاهای شبکه و سرور](user-guides/troubleshooting/network-and-server-errors-fa.md)
8. [پرسش‌های متداول (FAQ)](user-guides/troubleshooting/faq-fa.md)

---

## ۷. مستندات فنی و توسعه (۱۴ راهنما)
1. [نمای کلی پروژه](developer-guides/project-overview-fa.md)
2. [معماری سامانه](developer-guides/architecture-fa.md)
3. [توسعه Backend (Django & DRF)](developer-guides/backend-development-fa.md)
4. [توسعه Frontend (Next.js App Router)](developer-guides/frontend-development-fa.md)
5. [راهنمای API و یکپارچه‌سازی](developer-guides/api-reference-fa.md)
6. [احراز هویت و کنترل دسترسی](developer-guides/authentication-and-authorization-fa.md)
7. [پایگاه داده و مهاجرت‌ها](developer-guides/database-and-migrations-fa.md)
8. [تست و تضمین کیفیت](developer-guides/testing-and-quality-fa.md)
9. [توسعه i18n و RTL/LTR](developer-guides/i18n-and-rtl-development-fa.md)
10. [تولید PDF، کارت PNG و فونت‌ها](developer-guides/pdf-and-fonts-fa.md)
11. [متغیرهای محیطی و پیکربندی](developer-guides/environment-and-configuration-fa.md)
12. [لاگ‌گیری و پایش سامانه](developer-guides/logging-and-monitoring-fa.md)
13. [استقرار و بازگشت به نسخه قبل (Deployment & Rollback)](developer-guides/deployment-and-rollback-fa.md)
14. [نگهداری و مشارکت در توسعه](developer-guides/maintenance-and-contribution-fa.md)

---

## ۸. مراجع فنی (۸ سند)
1. [مرجع مسیرهای رابط کاربری (`Routes`)](reference/routes-reference-fa.md)
2. [مرجع نقاط پایانی API](reference/api-endpoints-reference-fa.md)
3. [مرجع نقش‌ها و مجوزها](reference/roles-and-permissions-reference-fa.md)
4. [مرجع متغیرهای محیطی](reference/environment-variables-reference-fa.md)
5. [مرجع مدل‌های داده](reference/data-model-reference-fa.md)
6. [مرجع قواعد تجاری و مهندسی](reference/business-rules-reference-fa.md)
7. [مرجع محدودیت‌های شناخته‌شده و موارد معوق](reference/known-limitations-and-deferred-items-fa.md)
8. [واژه‌نامه فنی و تخصصی](reference/glossary-fa.md)

---

## ۹. وضعیت مستندات، استقرار و محدودیت‌های فعلی
- **وضعیت استقرار Production (از فاز ۲۳.۵):** **`BLOCKED ON INFRASTRUCTURE VERIFICATION`** — کد، تست‌های واحد و E2E محلی در Windows تایید شده‌اند، اما بیلد Docker/Linux، نبود `Dockerfile` برای Frontend (`INF-02`)، رندر PDF در Linux (`INF-03`) و پیکربندی Production/Staging (`INF-04`) هنوز `NOT VERIFIED` هستند. جزئیات کامل در:
  - [گزارش نهایی Release Gate (فاز ۲۳.۵)](reports/phase-23.5/release-gate.md)
  - [راهنمای استقرار و بازگشت](developer-guides/deployment-and-rollback-fa.md)
  - [فهرست نهایی تکمیل محصول و موانع انتشار (Phase 24.4)](reports/phase-24.4/product-completion-backlog-final.md)
  - [مرجع محدودیت‌های شناخته‌شده و موارد معوق](reference/known-limitations-and-deferred-items-fa.md)
- **محدودیت‌های شناخته‌شده فعلی:** متن‌های فارسی ثابت در `/admin/seo` (`UX-01`)، نبود پنهان‌کاری دکمه‌های نوشتاری `/admin/seo` برای `analyst` در UI (`UX-02`)، وضعیت `UNAVAILABLE` برای شاخص‌های خطا در `/admin/analytics` (`ACC-01`)، غیرفعال بودن بازیابی ایمیلی رمز عبور (`FUNC-01` / `501 Stub`)، نبود دکمه حذف حساب در UI پروفایل (`UX-03`)، و نبود رکورد `VERIFIED` برای بلوط زاگرس (`ACC-06`).

---

## ۱۰. مالکیت مستندات و اصول به‌روزرسانی
1. **منبع حقیقت (Source of Truth):** هرگونه تغییر در مستندات باید مستقیماً بر اساس کد منبع فعلی (`choices.py`، `permissions.py`، `services.py`، `psh_zones.py`، `navigation.ts` و مسیرهای Next.js/Django) انجام شود.
2. **حفظ قواعد مهندسی تاییدشده:** فرمول‌های محاسباتی (`B = 1.25 × E × D / V`، `P = E / (PSH × 0.76)`، ولتاژ `48`/`12`، `ceil(P / panel_w)`) و مرزهای ۴ زون PSH (`Ray`, `Flare`, `Taban`, `Khorshidi`) بدون مصوبه مهندسی و تایید مالک تغییر نمی‌کنند.
3. **به‌روزرسانی هم‌زمان با کد:** از فاز ۲۵ به بعد، هر تغییر در API، نقش‌ها، مسیرهای UI یا متغیرهای محیطی باید هم‌زمان در راهنمای کاربری/مدیریتی و مرجع فنی متناظر بازتاب یابد و لینک‌های نسبی بازبینی شوند.
4. **گزارش‌های بسته شدن فاز ۲۴:** [گزارش نهایی بسته شدن فاز ۲۴](reports/phase-24.4/phase-24-closure-report-fa.md) و [فهرست نهایی مستندات](reports/phase-24.4/final-documentation-inventory.md).
