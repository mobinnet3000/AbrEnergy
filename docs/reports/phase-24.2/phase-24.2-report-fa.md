# گزارش نهایی Phase 24.2 — راهنماهای کاربری نقش‌محور (Role-Based User Guides)

**پروژه:** AbarEnergy (`E:\Ilia Jamali\prog\abar\AbrEnergy`)  
**شاخه:** `master`  
**تاریخ:** 2026-12-08  
**وضعیت:** تکمیل‌شده — در انتظار بررسی و تایید مالک پیش از شروع Phase 24.3

---

## ۱. خلاصه اجرایی
در فاز ۲۴.۲، مجموعه کامل و عملیاتی راهنماهای کاربری فارسی برای **تمامی ۹ نقش رسمی سامانه (`UserRole`)** و **بازدیدکننده مهمان (`Anonymous`)** در مسیر `docs/user-guides/roles/` تدوین شد. تمام راهنماها مستقیماً بر اساس کد منبع فعلی Backend و Frontend و گزارش‌های تاییدشده فازهای ۲۳ و ۲۴.۱ نوشته شده‌اند تا هر کاربر بتواند وظایف مجاز خود را به‌صورت گام‌به‌گام در رابط کاربری واقعی انجام دهد.

---

## ۲. نقش‌های پوشش‌داده‌شده (۱۰ راهنما)
1. `super_admin` — [super-admin-fa.md](../../user-guides/roles/super-admin-fa.md)
2. `website_admin` — [website-admin-fa.md](../../user-guides/roles/website-admin-fa.md)
3. `content_manager` — [content-manager-fa.md](../../user-guides/roles/content-manager-fa.md)
4. `product_manager` — [product-manager-fa.md](../../user-guides/roles/product-manager-fa.md)
5. `support_manager` — [support-manager-fa.md](../../user-guides/roles/support-manager-fa.md)
6. `seo_manager` — [seo-manager-fa.md](../../user-guides/roles/seo-manager-fa.md)
7. `engineer` — [engineer-fa.md](../../user-guides/roles/engineer-fa.md)
8. `analyst` — [analyst-fa.md](../../user-guides/roles/analyst-fa.md)
9. `customer` — [customer-fa.md](../../user-guides/roles/customer-fa.md)
10. `Anonymous` — [anonymous-user-fa.md](../../user-guides/roles/anonymous-user-fa.md)

---

## ۳. فایل‌های ایجادشده، ویرایش‌شده و حفظ‌شده
- **فایل‌های ایجادشده در `docs/user-guides/roles/` (۱۲ فایل):**
  - `README.fa.md`
  - `role-access-summary-fa.md`
  - `super-admin-fa.md`, `website-admin-fa.md`, `content-manager-fa.md`, `product-manager-fa.md`, `support-manager-fa.md`, `seo-manager-fa.md`, `engineer-fa.md`, `analyst-fa.md`, `customer-fa.md`, `anonymous-user-fa.md`
- **فایل‌های ایجادشده در `docs/reports/phase-24.2/` (۵ فایل):**
  - [role-guide-coverage-matrix.md](role-guide-coverage-matrix.md)
  - [role-permission-verification.md](role-permission-verification.md)
  - [documentation-link-audit.md](documentation-link-audit.md)
  - [content-quality-review.md](content-quality-review.md)
  - `phase-24.2-report-fa.md` (این گزارش)
- **فایل‌های ویرایش‌شده:** هیچ فایل کد یا مستندات قبلی ویرایش نشده است (`0`).
- **فایل‌های حفظ‌شده:** `docs/user-guides/role-matrix-fa.md`، تمام گزارش‌های تاریخی `docs/reports/`، و فایل‌های قدیمی `docs/admin-guides/` و `docs/user-guides/role-guides/` (بدون حذف).

---

## ۴. منابع راستی‌آزمایی‌شده
- **Backend:** `AbrEnergy/apps/users/choices.py`, `permissions.py`, `AbrEnergy/apps/calculator/api/v1/views/catalog.py`, `analytics.py`, `calculator.py`, `energy_card.py`, `analytics_service.py`, `AbrEnergy/apps/core/api/v1/views/seo.py`, `AbrEnergy/config/settings/base.py`.
- **Frontend:** `abr-energy-frontend/src/config/navigation.ts`, `src/lib/admin-permissions.ts`, `src/app/[locale]/admin/layout.tsx`, `dashboard/layout.tsx`, `dashboard/profile/page.tsx`, `dashboard/page.tsx`, `(auth)/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx`, `admin/users/page.tsx`, `admin/settings/page.tsx`, `admin/seo/page.tsx`, `admin/analytics/page.tsx`, `(public)/calculator/page.tsx`, `results/[id]/page.tsx`, `energy-card/[token]/page.tsx`.

---

## ۵. تناقض‌های کشف‌شده و اصلاحات
- اصلاح ادعاهای منسوخ فاز ۱۲.۳۶ (اعتبار ۳۰ دقیقه‌ای توکن ← ۱۵ دقیقه واقعی؛ معوق بودن ماشین‌حساب ← فعال بودن کامل؛ تک‌زبانه‌بودن ← سه‌زبانه `fa/ar/en`؛ بازیابی رمز عبور ایمیلی ← غیرفعال در UI).
- ثبت شفاف تفاوت UI و Backend در بخش حذف حساب کاربری (`/dashboard/profile` فاقد دکمه UI است) و غیرفعال بودن `/admin/products/attributes`.

---

## ۶. نتایج اعتبارسنجی و تست‌های مستندات
- تمام ۱۰ راهنمای نقش روی دیسک موجود هستند و هر ۱۰ فایل دارای تمام ۹ بخش الزامی ساختار استاندارد هستند.
- ممیزی لینک‌های نسبی Markdown با **۰ لینک شکسته** به پایان رسید.
- جستجوی الگوهای منسوخ فاز ۱۲.۳۶ در `docs/user-guides/roles/` با **۰ مورد منسوخ** تایید شد.

---

## ۷. محدودیت‌های باقی‌مانده
- متن‌های داخلی صفحه `/admin/seo` در کد فعلی فارسی ثابت (Hardcoded) هستند و این محدودیت در راهنمای `seo_manager` ثبت شده است.
- شاخص‌های `failed_calculations` و `completion_rate` در `/admin/analytics` وضعیت `UNAVAILABLE` دارند و در راهنمای `analyst` به‌طور شفاف توضیح داده شده‌اند.
- جایگزینی/بایگانی فایل‌های قدیمی `docs/admin-guides/` و `docs/user-guides/role-guides/` در این فاز انجام نشده و به فاز ۲۴.۳/۲۴.۴ موکول شده است.

---

## ۸. وضعیت Git و تاییدیه عدم تغییر کد برنامه
- **وضعیت Git پیش از شروع کار:** شاخه `master` با **۲۵۴۱ خط** تغییر/فایل ردیابی‌نشده قبلی کاربر.
- **وضعیت Git پس از پایان کار:** تمام تغییرات قبلی کاربر دست‌نخورده باقی مانده‌اند و تنها ۱۷ فایل جدید در مسیرهای `docs/user-guides/roles/` (۱۲ فایل) و `docs/reports/phase-24.2/` (۵ فایل) ایجاد شده‌اند.
- **تاییدیه صریح:** در این فاز **هیچ تغییری** در کد منبع Backend، Frontend، مدل‌های پایگاه داده، فرمول‌های محاسباتی، مجوزها یا پیکربندی سامانه اعمال نشده است و هیچ دستور مخرب Git یا Commit/Push اجرا نشده است.

---

## ۹. گام پیشنهادی بعدی
پس از بررسی و تایید مالک، اجرای **Phase 24.3** شامل ایجاد راهنماهای قابلیت‌های سامانه (`features/`)، عملیات مدیریت (`administration/`)، عیب‌یابی (`troubleshooting/`) و مستندات فنی توسعه‌دهندگان (`developer-guides/`) آغاز شود.
