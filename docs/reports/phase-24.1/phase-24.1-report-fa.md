# گزارش Phase 24.1 — ممیزی مستندات و معماری اطلاعات

**پروژه:** AbarEnergy (`E:\Ilia Jamali\prog\abar\AbrEnergy`)  
**شاخه:** `master`  
**تاریخ:** 2026-12-08  
**وضعیت:** تکمیل‌شده — در انتظار بررسی و تایید مالک برای شروع **Phase 24.2**

---

## ۱. خلاصه اجرایی
در این زیرفاز، کل پوشه `docs/` (شامل `docs/admin-guides/`، `docs/user-guides/` و گزارش‌های `docs/reports/phase-23*` و `phase-23.5/`) ممیزی شد و با وضعیت واقعی کد منبع Backend و Frontend تطبیق داده شد.  
مهم‌ترین یافته این است که به‌جز [role-matrix-fa.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/user-guides/role-matrix-fa.md) (که در فاز ۲۳.۳ بازسازی شده)، بخش عمده راهنماهای فعلی مربوط به **فاز ۱۲.۳۶** هستند و همچنان ماشین‌حساب خورشیدی را «معوق / `PENDING CLIENT INPUT`» و زبان فعال سایت را «فقط فارسی» معرفی می‌کنند؛ در حالی که سامانه فعلی دارای ماشین‌حساب کامل، انتخاب استان/شهر و زون PSH، صفحه نتایج، خروجی PDF، Energy Card، Gamification، آنالیتیکس BI و پشتیبانی از سه زبان `fa/ar/en` است.

---

## ۲. فایل‌های بررسی‌شده
- **مستندات و گزارش‌ها:**
  - `docs/admin-guides/*.md` (۱۰ فایل)
  - `docs/user-guides/README.md`, `README-fa.md`, `feature-inventory-fa.md`, `general-user-guide-fa.md`, `admin-operations-guide-fa.md`, `role-matrix-fa.md`
  - `docs/user-guides/role-guides/super-admin-guide-fa.md`, `customer-guide-fa.md` (و بررسی ساختار کل پوشه `role-guides/`)
  - `docs/user-guides/technical/calculator-deferred-spec-fa.md`, `technical-documentation-fa.md`
  - `docs/reports/phase-23/final-report-fa.md`, `docs/reports/phase-23.1/*`, `docs/reports/phase-23.3/*`, `docs/reports/phase-23.5/*`
- **کد منبع مرجع:**
  - Backend: `AbrEnergy/apps/users/choices.py`, `AbrEnergy/apps/users/api/v1/permissions.py`, `AbrEnergy/apps/users/api/v1/views/auth.py`, `AbrEnergy/apps/users/api/v1/urls/auth_urls.py`, `user_urls.py`, `AbrEnergy/apps/calculator/api/v1/urls/__init__.py`, `admin_urls.py`, `analytics_urls.py`, `AbrEnergy/apps/core/api/v1/views/seo.py`
  - Frontend: `abr-energy-frontend/src/config/navigation.ts`, `abr-energy-frontend/src/lib/admin-permissions.ts`, `abr-energy-frontend/src/i18n/config.ts` و لیست کامل فایل‌های `page.tsx` در `abr-energy-frontend/src/app/`

---

## ۳. فایل‌های ایجادشده، ویرایش‌شده و حذف‌شده
- **فایل‌های ایجادشده:**
  1. [docs-audit-inventory.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-24.1/docs-audit-inventory.md)
  2. [gap-analysis-and-ia.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-24.1/gap-analysis-and-ia.md)
  3. [phase-24.1-report-fa.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-24.1/phase-24.1-report-fa.md)
- **فایل‌های ویرایش‌شده در کد یا مستندات قبلی:** هیچ موردی (`0`) — مطابق دستور فاز ۲۴.۱.
- **فایل‌های حذف‌شده یا ادغام‌شده:** هیچ موردی (`0`) — مطابق دستور فاز ۲۴.۱.

---

## ۴. Roleها و قابلیت‌های بررسی‌شده
- **Roleهای تاییدشده از کد (`UserRole`):** ۹ نقش (`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`, `customer`) + مهمان (`Anonymous`).
- **قابلیت‌های تاییدشده نیازمند مستندسازی/بازنویسی:** احراز هویت و نشست‌ها، ماشین‌حساب خورشیدی و نمای ایزومتریک، صفحه نتایج و PDF، کارت انرژی و لینک عمومی، داشبورد مشتری، Gamification، کاتالوگ تجهیزات و زون‌های PSH/پنل‌ها، پنل مدیریت، آنالیتیکس BI، مدیریت SEO و بومی‌سازی `fa/ar/en`.

---

## ۵. لینک‌ها و مسیرهای اعتبارسنجی‌شده
- تمام مسیرهای فایل‌های `page.tsx` فرانت‌اند و `urls.py` بک‌اند از روی سیستم فایل و کد واقعی استخراج و در [gap-analysis-and-ia.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-24.1/gap-analysis-and-ia.md) ثبت شدند.
- تمام لینک‌های داخلی بین گزارش‌های `phase-24.1/` بررسی و معتبر هستند.

---

## ۶. موارد نیازمند تایید و محدودیت‌ها
- **نیازمند تایید مالک:**
  1. تایید ساختار نهایی پیشنهادی (`docs/`) در [gap-analysis-and-ia.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-24.1/gap-analysis-and-ia.md) برای شروع **Phase 24.2**.
  2. تعیین تکلیف نهایی فایل‌های قدیمی (`docs/admin-guides/*.md` و فایل‌های `.docx` / `.rar` قدیمی در `docs/user-guides/`) پس از اتمام جایگزینی در فازهای ۲۴.۲ و ۲۴.۳.
- **محدودیت‌ها و موارد `NOT VERIFIED` از فاز ۲۳.۵:**
  - وضعیت `/admin/seo` (`PASS WITH LIMITATIONS` — متن داخلی فارسی)
  - وضعیت Docker/Linux، رندر PDF لینوکس و نبود `Dockerfile` فرانت‌اند (`NOT VERIFIED` / `BLOCKED`)
  - وضعیت `Production .env`، `migrate` و Backup/Restore (`NOT VERIFIED`)

---

## ۷. شواهد و وضعیت Git (قبل و بعد از کار)
- **قبل از کار:** `git status --short` دارای **۲۵۴۰ خط** تغییر/فایل ردیابی‌نشده قبلی کاربر بود (از جمله تغییرات فازهای قبلی و فایل‌های `media/documents/`).
- **بعد از کار:** فقط ۳ فایل جدید در `docs/reports/phase-24.1/` اضافه شده و هیچ تغییر موجود کاربر، کد Backend/Frontend یا گزارش فاز قبلی دستکاری نشده است. هیچ Commit، Push، Merge یا Deploy انجام نشده است.
