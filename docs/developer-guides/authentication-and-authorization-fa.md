# احراز هویت و کنترل دسترسی (Authentication & Authorization)

## ۱. معماری احراز هویت (`CookieJWTAuthentication`)
- **محل پیاده‌سازی:** `AbrEnergy/apps/users/authentication.py` و `views/auth.py`.
- **نوع نشست:** JWT ذخیره‌شده در کوکی‌های `HttpOnly` (محافظت‌شده در برابر XSS) همراه با اعتبارسنجی `CSRF` برای درخواست‌های تغییردهنده.
- **طول عمر توکن‌ها (`config/settings/base.py`):**
  - `JWT_ACCESS_TOKEN_LIFETIME_MINUTES`: پیش‌فرض **۱۵ دقیقه**
  - `JWT_REFRESH_TOKEN_LIFETIME_DAYS`: پیش‌فرض **۷ روز**
- **ابطال فوری نشست (`token_version`):** مدل `User` دارای فیلد `token_version` است. هنگام تغییر رمز عبور (`POST /api/v1/auth/password-change/`)، `token_version` افزایش می‌یابد و تمام توکن‌های قبلی بی‌درنگ نامعتبر می‌شوند.

---

## ۲. مدل ۹ نقشه سامانه (`UserRole`)
تعریف‌شده در `AbrEnergy/apps/users/choices.py`:
1. `super_admin` (مدیر ارشد سیستم)
2. `website_admin` (مدیر وب‌سایت)
3. `content_manager` (مدیر محتوا)
4. `product_manager` (مدیر محصولات)
5. `support_manager` (مدیر پشتیبانی)
6. `seo_manager` (مدیر سئو)
7. `engineer` (مهندس فنی)
8. `analyst` (تحلیل‌گر داده — فقط‌خواندنی)
9. `customer` (مشتری — نقش پیش‌فرض ثبت‌نام عمومی)

---

## ۳. کلاس‌های مجوز Backend
۱۳ کلاس اصلی در `apps/users/api/v1/permissions.py` و اپ‌های تخصصی:
- `IsSuperAdmin`، `IsAdminUser`، `IsContentManager`، `IsProductManager`، `IsSupportManager`، `IsSEOManager`، `IsEngineer`، `IsStaffOrAnalyst`، `IsActivityLogViewer`، `IsOwner`
- `IsAnalyticsViewer` (`apps/calculator/api/v1/views/analytics.py`): فقط `GET/HEAD/OPTIONS` برای `super_admin`, `website_admin`, `analyst`, `engineer`.
- `IsCalculatorAdmin` (`apps/calculator/api/v1/views/catalog.py`): مدیریت شهرها/زون‌ها/ضرایب زیست‌محیطی برای `super_admin`, `website_admin`, `engineer` و `SAFE_METHODS` برای `analyst`.
- `IsCalculatorCatalogAdmin` (`apps/calculator/api/v1/views/catalog.py`): مدیریت لوازم/واریانت‌ها/دسته‌بندی‌ها/پنل‌ها/دستاوردها برای `super_admin`, `website_admin`, `engineer`, `product_manager` و `SAFE_METHODS` برای `analyst`.
- `IsSeoAccess` (`apps/core/api/v1/views/seo.py`): خواندن برای ۵ نقش از جمله `analyst`؛ نوشتن برای `super_admin`, `website_admin`, `content_manager`, `seo_manager`.

---

## ۴. هم‌ترازی Frontend و Backend
- در فرانت‌اند (`src/lib/admin-permissions.ts` و `src/config/navigation.ts`)، دسترسی منوها و صفحات بر اساس `ADMIN_SHELL_ROLES` کنترل می‌شود؛ `customer` در `/admin` به `/dashboard` هدایت می‌شود.
- **اصل امنیتی:** کنترل دسترسی UI صرفاً تجربه کاربری است و امنیت واقعی فقط توسط کلاس‌های Permission در Django DRF تضمین می‌شود.

---

## مستندات مرتبط
- [مرجع نقش‌ها و مجوزها](../reference/roles-and-permissions-reference-fa.md)
- [مرجع متغیرهای محیطی](../reference/environment-variables-reference-fa.md)
