# ممیزی مستندات نقش‌ها و دسترسی‌ها — Phase 23.3

## ۱. شناسایی مستند مرجع اصلی
پس از جستجوی کل مخزن (`docs/user-guides/`, `docs/admin-guides/`, `docs/reports/`):
- **مستند مرجع اصلی شناسایی‌شده:** [role-matrix-fa.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/user-guides/role-matrix-fa.md)
- **مستندات مکمل موجود:** راهنماهای نقش‌به‌نقش در `docs/user-guides/role-guides/*-guide-fa.md` و نسخه انگلیسی در `docs/user-guides/role-matrix-en.md` و `docs/admin-guides/*.md`.

## ۲. تناقض‌ها و موارد قدیمی کشف‌شده در مستند قبلی
1. **عدم پوشش کلاس‌های مجوز فاز ۱۹ و ۲۰:** در مستند قبلی کلاس‌های جدید `IsAnalyticsViewer`, `IsCalculatorAdmin` و `IsCalculatorCatalogAdmin` ثبت نشده بودند و صفحات `/admin/analytics`, `/admin/appliances`, `/admin/zones`, `/admin/panels`, `/admin/achievements` در ماتریس حضور نداشتند.
2. **وضعیت قدیمی DISC-01 تا DISC-04:**
   - `DISC-01` (نبود فیلتر `roles` در `navigation.ts`) قبلاً در کد برطرف شده بود ولی در سند هنوز به‌عنوان نقص باز ثبت شده بود.
   - `DISC-02` (`seo_manager` در `CONTENT_MANAGER_ROLES`) و `DISC-03` (`canWriteContent` در `admin/page.tsx`) قبلاً در کد برطرف شده بودند.
   - `DISC-04` (نشت پیش‌نویس مقالات در `GET`) در `article.py` با بررسی `IsContentManager().has_permission(...)` برطرف شده بود.
3. **نقص باقی‌مانده در هدر (`header.tsx:103`):** کشف شد که لینک پروفایل هدر فقط `super_admin` و `website_admin` را به `/admin` می‌برد و سایر نقش‌های پرسنلی را به `/dashboard` هدایت می‌کرد؛ این مورد در Phase 23.2 با `canAccessAdminShell(user?.role)` اصلاح شد.

## ۳. نتیجه بازسازی
مستند اصلی `docs/user-guides/role-matrix-fa.md` به‌صورت کامل بر اساس کد منبع واقعی Backend و Frontend بازنویسی شد و هیچ فایل موازی و تکراری برای مرجع نقش‌ها ایجاد نگردید.
