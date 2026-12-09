# راهنمای مدیریت داشبورد ادمین (Admin Dashboard)

## ۱. نقش‌های مجاز واقعی
- **ورود به پوسته پنل ادمین (`/admin`):** تمام ۸ نقش پرسنلی (`ADMIN_SHELL_ROLES`: `super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`).
- **نقش `customer` و کاربران مهمان:** مسدود (در UI به `/dashboard` یا `/login` هدایت می‌شوند و در API کد `403`/`401` دریافت می‌کنند).
- **آمار کلان کاربران و سیستم (`GET /api/v1/admin/dashboard/stats/`):** فقط `super_admin` (`IsSuperAdmin`).
- **نمای کلی CMS و عملیات (`GET /api/v1/admin/dashboard/overview/`):** `super_admin`, `website_admin`, `content_manager`, `support_manager` (`IsContentManager | IsSupportManager`).

---

## ۲. مسیر واقعی UI
- `/[locale]/admin`

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- صفحه `/admin` و سایدبار آن صرفاً **خواندنی (Read-Only)** و ناوبری به بخش‌های مجاز هر نقش است؛ هیچ عملیات تغییردهنده‌ای روی این صفحه انجام نمی‌شود.

---

## ۴. گردش‌کار و ساختار منو
1. پس از ورود پرسنل، لینک پروفایل هدر با تابع `canAccessAdminShell(user?.role)` کاربر را به `/[locale]/admin` هدایت می‌کند.
2. سایدبار مدیریت (`adminNavSections` در `src/config/navigation.ts`) تنها بخش‌هایی را نمایش می‌دهد که نقش کاربر در آرایه `roles` آن مجاز است.
3. از روی ظاهر منو نباید مجوز را استنباط کرد؛ مرجع نهایی مجوز، کلاس‌های Permission در Backend است.

---

## ۵. کنترل‌های غیرفعال یا ناموجود
- **آیتم `/admin/products/attributes`:** در `navigation.ts` با ویژگی `disabled: true` ثبت شده و صفحه UI اختصاصی ندارد (برای جلوگیری از خطای ۴۰۴ غیرفعال است).

---

## ۶. پیوند به راهنماهای مرتبط
- [ماتریس دسترسی نقش‌ها](../role-matrix-fa.md)
- [مرکز راهنماهای نقش‌ها](../roles/README.fa.md)
