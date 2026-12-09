# راهنمای مدیریت کاربران و نقش‌ها (User & Role Management)

## ۱. نقش‌های مجاز واقعی
- **فقط `super_admin`** (`IsSuperAdmin`).
- تمام نقش‌های دیگر (از جمله `website_admin`) در مسیرهای `/api/v1/admin/users/**` با `403 Forbidden` مسدود می‌شوند.

---

## ۲. مسیر واقعی UI و API
- **مسیر UI:** `/[locale]/admin/users`
- **نقاط پایانی API:**
  - `GET, POST /api/v1/admin/users/`
  - `GET, PUT, PATCH, DELETE /api/v1/admin/users/<uuid:pk>/`
  - `PATCH /api/v1/admin/users/<uuid:pk>/change-role/`

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- **خواندنی:** جستجو، فیلتر بر اساس نقش (۹ نقش) و وضعیت فعال/غیرفعال، مشاهده جدول صفحه‌بندی‌شده (`pageSize=20`).
- **تغییردهنده:** ایجاد کاربر جدید، تغییر نقش، فعال/غیرفعال کردن حساب.

---

## ۴. فیلدها و اعتبارسنجی
### ایجاد کاربر جدید:
- **الزامی:** `full_name`، `email` (یکتا)، `password`، `role` (یکی از ۹ مقدار `UserRole`).
- **اختیاری:** `phone_number` (الگوی `^09\d{9}$`، یکتا در صورت ورود).

### تغییر نقش و وضعیت:
- انتخاب نقش جدید (`editRole`) و وضعیت فعال (`editIsActive`) همراه با مرحله تایید (`showConfirm`).

---

## ۵. پیامدهای تغییرات و محدودیت‌های وابستگی
1. **ثبت در لاگ فعالیت (`ActivityLog`):** تغییر نقش با اکشن `update_role` در `ActivityLog` ثبت می‌شود.
2. **حفاظت از آخرین `super_admin` فعال:**
   - تابع `check_last_super_admin_violation()` در تراکنش اتمیک (`select_for_update`) اجازه حذف، غیرفعال‌سازی (`is_active=False`) یا تنزل نقش آخرین `super_admin` فعال سامانه را نمی‌دهد و `400 Bad Request` برمی‌گرداند.
   - در UI نیز برای تنها `super_admin` فعال موجود (`isSoleSuperAdmin`)، کنترل‌های انتخاب نقش و وضعیت **`disabled`** می‌شوند و هشدار `last_super_admin_warning` نمایش داده می‌شود.

---

## ۶. کنترل‌های غیرفعال یا ناموجود در UI
- **دکمه حذف کاربر در UI:** در صفحه `/admin/users` دکمه حذف کاربر وجود ندارد (حذف و ناشناس‌سازی از طریق API `DELETE` توسط `delete_user_account_and_anonymize()` پشتیبانی می‌شود).

---

## ۷. بازیابی و ارجاع
- در صورت قفل شدن یک حساب غیرارشد، `super_admin` می‌تواند آن را از همین صفحه دوباره فعال کند.
- برای تغییرات مستقیم دیتابیس در شرایط اضطراری (مثلاً از دست رفتن دسترسی تنها `super_admin`) باید به راهبر سیستم ارجاع شود.

---

## مستندات مرتبط
- [راهنمای مدیر ارشد سیستم (`super_admin`)](../roles/super-admin-fa.md)
- [خلاصه دسترسی نقش‌ها](../roles/role-access-summary-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
