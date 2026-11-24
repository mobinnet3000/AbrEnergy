# ماتریس مرجع و قطعی سطوح دسترسی مبتنی بر نقش (Authoritative RBAC Matrix)

**پروژه:** ابرانرژی (AbrEnergy)  
**فاز:** 12.35.3 — بازرسی نهایی گیت انتشار (Final Release Gate Audit)  
**تاریخ گزارش:** ۲۱ آبان ۱۴۰۵ (11 نوامبر 2026)  
**مرجع حقیقت کد منبع بک‌اند:** [AbrEnergy/apps/users/api/v1/permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py)  
**مرجع حقیقت کد منبع فرانت‌اند:** [abr-energy-frontend/src/lib/admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts)  
**وضعیت نهایی اعتبارسنجی:** **PASS (۱۰۰٪ اثبات‌شده و تجدیدپذیر)**

---

## ۱. حل قطعی تناقض گزارش‌های پیشین: رابطه `content_manager` و `product_manager`

یکی از ابهامات برجسته در گزارش‌های فاز 12.35.2، درج ناهماهنگ وضعیت دسترسی مدیر محتوا (`content_manager`) به بخش محصولات بود. در جدول متن گزارش قبلی دسترسی او `❌ 403` قید شده بود، در حالی که در ماتریس تولیدشده توسط اسکریپت و کدهای سورس‌کد، وضعیت مجاز اعلام شده بود.

### تحلیل عینی کد منبع کلاس‌های مجوز جنگو:

در فایل [permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py#L49-L61):
```python
class IsProductManager(BasePermission):
    """Gated for product and catalogue operations."""
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in [
                UserRole.SUPER_ADMIN,
                UserRole.WEBSITE_ADMIN,
                UserRole.CONTENT_MANAGER,
                UserRole.PRODUCT_MANAGER,
            ]
        )
```

و در فایل [permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py#L23-L33):
```python
class IsContentManager(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in [
                UserRole.SUPER_ADMIN,
                UserRole.WEBSITE_ADMIN,
                UserRole.CONTENT_MANAGER,
            ]
        )
```

و در لایه فرانت‌اند در [admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts#L34-L49):
```typescript
export const PRODUCT_MANAGER_ROLES: UserRole[] = [
  'super_admin',
  'website_admin',
  'content_manager',
  'product_manager',
];
```

### حقیقت قطعی سیستم:
1. **دسترسی `content_manager` به محصولات:**  
   مدیر محتوا (`content_manager`) در کلاس مجوز `IsProductManager` گنجانده شده است؛ بنابراین هم در بک‌اند و هم در گارد فرانت‌اند، **کاملاً مجاز** به مشاهده و ایجاد/ویرایش محصولات و دسته‌بندی محصولات است. علامت `❌ 403` در جدول گزارش 12.35.2 صرفاً یک خطای تحریری در فایل متنی مارک‌داون بوده است.
2. **عدم دسترسی `product_manager` به مقالات، خدمات و پروژه‌ها:**  
   کلاس `IsContentManager` شامل `product_manager` **نیست**. بنابراین مدیر محصول به هیچ‌یک از ماژول‌های مقالات، خدمات و پروژه‌ها دسترسی نداشته و درخواست‌های او با کد وضعیت قطعی **`403 Forbidden`** مسدود می‌شود.

---

## ۲. ماتریس authoritative برای ۹ نقش واقعی سامانه

| ماژول و اندپوینت | Anonymous | Customer | Analyst | Engineer | SEO Manager | Support Manager | Product Manager | Content Manager | Website Admin | Super Admin | نیازمندی مالکیت شیء |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|---|
| **احراز هویت عمومی (`/api/v1/auth/login/`)** | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | عمومی |
| **خروج و باطل‌سازی (`/api/v1/auth/logout/`)** | ❌ 401 | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | احراز هویت |
| **پروفایل کاربری (`/api/v1/users/me/`)** | ❌ 401 | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | منحصراً داده‌های خود |
| **کاتالوگ عمومی محصولات (`/api/v1/products/`)** | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | ✅ فقط خواندن | عمومی |
| **مدیریت محصولات ادمین (`/api/v1/admin/products/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | پرمیشن `IsProductManager` |
| **دسته‌بندی محصولات (`/api/v1/admin/product-categories/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | پرمیشن `IsProductManager` |
| **مدیریت مقالات ادمین (`/api/v1/admin/articles/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | پرمیشن `IsContentManager` |
| **مدیریت خدمات ادمین (`/api/v1/admin/services/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | پرمیشن `IsContentManager` |
| **مدیریت پروژه‌ها ادمین (`/api/v1/admin/projects/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | پرمیشن `IsContentManager` |
| **مدیریت صفحه اصلی (`/api/v1/admin/homepage/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | ✅ مجاز (CRUD) | پرمیشن `IsContentManager` |
| **آپلود و مدیریت رسانه (`/api/v1/media/upload/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز | ✅ مجاز | ✅ مجاز | پرمیشن `IsContentManager` |
| **حذف رسانه (`/api/v1/media/{id}/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز | ✅ مجاز | پرمیشن `IsAdminUser` |
| **درخواست‌های تماس (`/api/v1/admin/contact-requests/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز | ❌ 403 | ❌ 403 | ✅ مجاز | ✅ مجاز | پرمیشن `IsSupportManager` |
| **استعلام پروژه‌ها (`/api/v1/admin/project-inquiries/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ✅ مجاز | ❌ 403 | ✅ مجاز | ❌ 403 | ❌ 403 | ✅ مجاز | ✅ مجاز | `IsSupportManager \| IsEngineer` |
| **داشبورد و تنظیمات سئو (`/api/v1/admin/seo/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز | ❌ 403 | ❌ 403 | ✅ مجاز | ✅ مجاز | ✅ مجاز | پرمیشن `IsSEOManager` |
| **لاگ فعالیت‌های سیستم (`/api/v1/admin/activity-log/`)** | ❌ 401 | ❌ 403 | ✅ فقط خواندن | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز | ✅ مجاز | `IsActivityLogViewer` |
| **تنظیمات کلان سایت (`/api/v1/admin/site-config/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (انحصاری) | پرمیشن `IsSuperAdmin` |
| **مدیریت کاربران (`/api/v1/admin/users/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (انحصاری) | پرمیشن `IsSuperAdmin` |
| **آمار تجاری داشبورد (`/api/v1/admin/dashboard/stats/`)** | ❌ 401 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ مجاز (انحصاری) | پرمیشن `IsSuperAdmin` |
| **سوابق محاسبات (`/api/v1/calculator/history/`)** | ❌ 401 | ✅ فقط خود | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ✅ همه در ادمین | کوئری‌ست مقید به `user=request.user` |
| **اعلان‌های شخصی (`/api/v1/notifications/`)** | ❌ 401 | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | ✅ فقط خود | کوئری‌ست مقید به `recipient=request.user` |

---

## ۳. حفاظت از آخرین سوپرادمین فعال (Last Active Super Admin Guard)

در سطح سرویس کاربران و Viewها، اعتبارسنجی حفاظتی سخت‌گیرانه‌ای برای جلوگیری از تنزل نقش (Demotion) یا حذف فیزیکی/غیرفعال‌سازی آخرین مدیر ارشد پیاده‌سازی شده است:
- در صورت وجود تنها یک سوپرادمین، تلاش برای تغییر نقش به سایر رول‌ها خطای اعتبارسنجی `Cannot demote the last active super admin` برمی‌گرداند.
- این مکانیزم توسط تست خودکار `test_last_super_admin_demotion_blocked` و `test_last_super_admin_deactivation_blocked` با نتیجه ۱۰۰٪ سبز تضمین شده است.
