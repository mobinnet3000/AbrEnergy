# گزارش پوشش مستندات عملیات مدیریت (Administration Documentation Coverage) — Phase 24.3

**تاریخ:** 2026-12-08  
**مسیر هدف:** `docs/user-guides/administration/` (۱۰ سند الزامی)

| ردیف | نام فایل | وضعیت | نقش‌های واقعی تاییدشده | تفکیک Read/Write و کنترل‌های غیرفعال |
|---|---|---|---|---|
| ۱ | `admin-dashboard-fa.md` | تکمیل‌شده | ۸ نقش پرسنلی (`ADMIN_SHELL_ROLES`)؛ `stats/` فقط `super_admin` | بله (`/admin/products/attributes` غیرفعال) |
| ۲ | `user-and-role-management-fa.md` | تکمیل‌شده | فقط `super_admin` (`IsSuperAdmin`) | بله (قفل آخرین `super_admin`، نبود دکمه حذف در UI) |
| ۳ | `catalog-management-fa.md` | تکمیل‌شده | `IsCalculatorCatalogAdmin` (`analyst` فقط‌خواندنی API) | بله (`409 Conflict`، `code` غیرفعال در ویرایش) |
| ۴ | `psh-zone-and-city-management-fa.md` | تکمیل‌شده | `IsCalculatorAdmin` (`analyst` فقط‌خواندنی API) | بله (مسیر اکسل سرور، مخفی‌سازی کنترل‌ها در `!canEdit`) |
| ۵ | `solar-panel-management-fa.md` | تکمیل‌شده | `IsCalculatorCatalogAdmin` | بله (`409 Conflict`، `set-default`، `toggle-active`) |
| ۶ | `analytics-and-reporting-fa.md` | تکمیل‌شده | `IsAnalyticsViewer` (فقط ۴ نقش، کاملاً خواندنی) | بله (`UNAVAILABLE` برای ۲ شاخص و سری خطاها) |
| ۷ | `seo-management-fa.md` | تکمیل‌شده | `IsSeoAccess` (`analyst` فقط `GET`) | بله (متن فارسی ثابت در `/admin/seo`، نبود فرم OAuth) |
| ۸ | `system-settings-fa.md` | تکمیل‌شده | فقط `super_admin` (`IsSuperAdmin`) | بله (`maintenance_mode` فاقد کنترل UI) |
| ۹ | `security-and-account-operations-fa.md` | تکمیل‌شده | `super_admin`, `website_admin`, `analyst` (`ActivityLog`)؛ کاربران در پروفایل | بله (`501` بازیابی رمز، نبود حذف حساب در UI) |
| ۱۰ | `data-integrity-and-dependency-management-fa.md` | تکمیل‌شده | `IsCalculatorCatalogAdmin`, `IsCalculatorAdmin`, `IsSuperAdmin` | بله (قواعد `409`, آخرین `super_admin`, `CheckConstraint`) |

**جمع‌بندی:** ۱۰/۱۰ راهنمای عملیات مدیریت بر اساس کد واقعی Permissionها و UI ادمین ایجاد شدند.
