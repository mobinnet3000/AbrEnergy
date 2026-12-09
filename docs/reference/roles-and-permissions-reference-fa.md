# مرجع نقش‌ها و کلاس‌های مجوز (Roles & Permissions Reference)

مبنای استخراج: `AbrEnergy/apps/users/choices.py`, `permissions.py`, `apps/calculator/api/v1/views/*.py`, `apps/core/api/v1/views/seo.py`, `abr-energy-frontend/src/lib/admin-permissions.ts` و [role-matrix-fa.md](../user-guides/role-matrix-fa.md).

---

## ۱. نقش‌های رسمی (`UserRole`)
| شناسه فنی | عنوان فارسی | دسترسی پوسته `/admin` |
|---|---|---|
| `super_admin` | مدیر ارشد سیستم | بله (کامل) |
| `website_admin` | مدیر وب‌سایت | بله (به‌جز `users`, `settings`, `stats`) |
| `content_manager` | مدیر محتوا | بله |
| `product_manager` | مدیر محصولات | بله |
| `support_manager` | مدیر پشتیبانی | بله |
| `seo_manager` | مدیر سئو | بله |
| `engineer` | مهندس فنی | بله |
| `analyst` | تحلیل‌گر داده | بله (فقط‌خواندنی در بخش‌های مجاز) |
| `customer` | مشتری | خیر (هدایت به `/dashboard`) |

---

## ۲. کلاس‌های مجوز Backend
| کلاس مجوز | نقش‌های مجاز (عملیات نوشتاری) | نقش‌های خواندنی اضافه |
|---|---|---|
| `IsSuperAdmin` | `super_admin` | — |
| `IsAdminUser` | `super_admin`, `website_admin` | — |
| `IsContentManager` | `super_admin`, `website_admin`, `content_manager` | — |
| `IsProductManager` | `super_admin`, `website_admin`, `content_manager`, `product_manager` | — |
| `IsSupportManager` | `super_admin`, `website_admin`, `support_manager` | — |
| `IsSEOManager` | `super_admin`, `website_admin`, `seo_manager` | — |
| `IsEngineer` | `super_admin`, `website_admin`, `engineer` | — |
| `IsActivityLogViewer` | — (فقط خواندنی) | `super_admin`, `website_admin`, `analyst` |
| `IsAnalyticsViewer` | — (فقط `GET/HEAD/OPTIONS`) | `super_admin`, `website_admin`, `analyst`, `engineer` |
| `IsCalculatorAdmin` | `super_admin`, `website_admin`, `engineer` | `analyst` (`SAFE_METHODS`) |
| `IsCalculatorCatalogAdmin` | `super_admin`, `website_admin`, `engineer`, `product_manager` | `analyst` (`SAFE_METHODS`) |
| `IsSeoAccess` | `super_admin`, `website_admin`, `content_manager`, `seo_manager` | `analyst` (`SAFE_METHODS`) |
| `IsOwner` | مالک شیء (`user` یا `request.user`) | — |
