# گزارش راستی‌آزمایی مجوزهای نقش‌ها — Phase 24.2

**تاریخ:** 2026-12-08  
**منبع حقیقت:** کد منبع فعلی Backend (`AbrEnergy/`) و Frontend (`abr-energy-frontend/`)، در تطبیق با `docs/user-guides/role-matrix-fa.md`.

---

## ۱. فایل‌های منبع بررسی‌شده برای راستی‌آزمایی

### Backend
- `AbrEnergy/apps/users/choices.py` — تایید دقیق ۹ مقدار `UserRole`: `super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `analyst`, `engineer`, `customer`.
- `AbrEnergy/apps/users/api/v1/permissions.py` — تایید کلاس‌های `IsSuperAdmin`, `IsAdminUser`, `IsContentManager`, `IsEngineer`, `IsProductManager`, `IsSupportManager`, `IsSEOManager`, `IsStaffOrAnalyst`, `IsActivityLogViewer`, `IsAnalyticsViewer`, `IsOwner`.
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py` — تایید `IsCalculatorAdmin` (`super_admin`, `website_admin`, `engineer`؛ خواندن برای `analyst`) و `IsCalculatorCatalogAdmin` (`super_admin`, `website_admin`, `engineer`, `product_manager`؛ خواندن برای `analyst`).
- `AbrEnergy/apps/calculator/api/v1/views/analytics.py` و `AbrEnergy/apps/calculator/analytics_service.py` — تایید `IsAnalyticsViewer` (فقط `GET/HEAD/OPTIONS`) و وضعیت رسمی `UNAVAILABLE` برای `failed_calculations`، `completion_rate` و `failed_calculations_series`.
- `AbrEnergy/apps/calculator/api/v1/views/calculator.py` و `energy_card.py` — تایید `AllowAny` برای ماشین‌حساب همراه با ایزوله‌سازی مالکیت (`request.user` یا سشن `X-Session-ID`) و `IsAdminUser` برای تاریخچه مدیریتی.
- `AbrEnergy/apps/core/api/v1/views/seo.py` — تایید `IsSeoAccess` (خواندن برای ۵ نقش از جمله `analyst`؛ نوشتن برای `super_admin`, `website_admin`, `content_manager`, `seo_manager`).
- `AbrEnergy/config/settings/base.py` — تایید مقدار پیش‌فرض ۱۵ دقیقه‌ای `ACCESS_TOKEN_LIFETIME` و ۷ روزه `REFRESH_TOKEN_LIFETIME`.

### Frontend
- `abr-energy-frontend/src/config/navigation.ts` — تایید `adminNavSections` و وضعیت `disabled: true` برای `/admin/products/attributes`.
- `abr-energy-frontend/src/lib/admin-permissions.ts` — تایید `ADMIN_SHELL_ROLES` (۸ نقش پرسنلی)، `canAccessAdminShell` و گیت‌های بخش‌های ادمین.
- `abr-energy-frontend/src/app/[locale]/admin/layout.tsx` و `dashboard/layout.tsx` — تایید ریدایرکت `/admin` برای `customer` به `/dashboard` و کاربران مهمان به `/login`.
- `abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx` — تایید غیرفعال بودن بازیابی رمز عبور با ایمیل در UI (`password-reset-unavailable`).
- `abr-energy-frontend/src/app/[locale]/dashboard/profile/page.tsx` — تایید وجود فرم ویرایش پروفایل و تغییر رمز عبور، و **نبود دکمه حذف حساب کاربری در UI**.
- `abr-energy-frontend/src/app/[locale]/admin/seo/page.tsx` — تایید محدودیت زبان فارسی ثابت (Hardcoded) در متن‌های داخلی صفحه `/admin/seo`.
- `abr-energy-frontend/src/app/[locale]/admin/analytics/page.tsx` — تایید نمایش ۱۲ کارت KPI، برچسب `UNAVAILABLE` و خروجی اکسل.
- `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`, `results/[id]/page.tsx`, `energy-card/[token]/page.tsx` — تایید کامل گردش‌کار ماشین‌حساب، ویرایش `?edit=`, PDF، Energy Card و مشاوره.

---

## ۲. تناقض‌ها و نکات کلیدی ثبت‌شده

1. **اختلاف با راهنماهای منسوخ فاز ۱۲.۳۶ (`docs/admin-guides/` و `docs/user-guides/role-guides/`):**
   - عمر Access Token در راهنماهای قدیمی ۳۰ دقیقه ذکر شده بود، در حالی که مقدار پیش‌فرض در `settings/base.py` برابر با **۱۵ دقیقه** است.
   - راهنماهای قدیمی ماشین‌حساب را معوق (`PENDING CLIENT INPUT`) و زبان فعال را فقط فارسی معرفی می‌کردند، در حالی که ماشین‌حساب کامل و سه‌زبانه (`fa/ar/en`) فعال است.
2. **تفاوت UI و Backend:**
   - حذف حساب کاربری در `ProfileView` بک‌اند (`DELETE /api/v1/users/me/`) وجود دارد، اما در `/dashboard/profile` فرانت‌اند هیچ دکمه‌ای برای حذف حساب وجود ندارد (`پیاده‌سازی‌نشده` در UI).
   - لینک `/admin/products/attributes` در `navigation.ts` وجود دارد اما `disabled: true` است و صفحه ندارد.
   - صفحه `/forgot-password` پیاده‌سازی شده اما صراحتاً پیام در دسترس نبودن بازیابی رمز عبور را نشان می‌دهد.
3. **تطابق با `docs/user-guides/role-matrix-fa.md`:**
   - تمام مجوزها با `role-matrix-fa.md` (به‌روزشده در فاز ۲۳.۳) منطبق هستند و هیچ تغییر کدی یا اصلاحی در `role-matrix-fa.md` لازم نبود.
