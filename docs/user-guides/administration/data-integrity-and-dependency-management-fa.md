# راهنمای یکپارچگی داده‌ها و مدیریت وابستگی‌ها (Data Integrity & Dependency Management)

## ۱. نقش‌های مجاز واقعی
- **مدیریت وابستگی‌های کاتالوگ ماشین‌حساب:** `super_admin`، `website_admin`، `engineer`، `product_manager` (`IsCalculatorCatalogAdmin`).
- **مدیریت وابستگی‌های شهرها و زون‌ها:** `super_admin`، `website_admin`، `engineer` (`IsCalculatorAdmin`).
- **حفاظت آخرین `super_admin`:** `super_admin` (`IsSuperAdmin`).

---

## ۲. مسیر واقعی UI و API
- `/[locale]/admin/appliances`، `/[locale]/admin/panels`، `/[locale]/admin/zones`، `/[locale]/admin/users`
- دستورات مدیریتی CLI: `seed_calculator_foundation`، `import_iran_cities`، `sync_iran_city_zones`، `cleanup_expired_data`

---

## ۳. قوانین یکپارچگی و محدودیت‌های حذف (Integrity Rules)
در کد منبع Backend هیچ رابطه‌ای از `models.PROTECT` استفاده نمی‌کند؛ در عوض قواعد حفاظتی دقیق در لایه View و Serializer پیاده‌سازی شده‌اند:

1. **ممانعت `409 Conflict` در حذف اقلام کاتالوگ ماشین‌حساب:**
   - در `AdminApplianceDetailView`، `AdminApplianceVariantDetailView`، `AdminApplianceCategoryDetailView` و `AdminSolarPanelDetailView`، پیش از حذف (`DELETE`) بررسی می‌شود که آیا شناسه رکورد در `CalculationHistory.appliances` یا `CalculationHistory.calculation_details` استفاده شده است یا خیر.
   - در صورت وجود سابقه مصرف، حذف با کد **`409 Conflict`** مسدود می‌شود.
   - **راه‌حل مجاز:** به جای حذف، از عملیات **غیرفعال‌سازی (`toggle-active`)** استفاده کنید تا در محاسبات جدید نمایش داده نشود ولی اسنپ‌شات تاریخچه محاسبات قدیمی سالم بماند.

2. **حفاظت از آخرین `super_admin` فعال (`400 Bad Request`):**
   - تابع `check_last_super_admin_violation()` در تراکنش اتمیک (`select_for_update`) مانع حذف، غیرفعال‌سازی یا تغییر نقش آخرین کاربر `super_admin` فعال می‌شود.

3. **یکتایی و محدودیت‌های اسلاگ محصولات (`SlugHistory`):**
   - تغییر اسلاگ `Product` یا `ProductCategory` به‌طور خودکار در `SlugHistory` ثبت می‌شود تا پیوندهای قدیمی شکسته نشوند.

4. **محدودیت‌های جدول قیمت و تصاویر محصول:**
   - مدل `ProductPrice` دارای ۶ `CheckConstraint` در دیتابیس برای جلوگیری از قیمت منفی، تخفیف بیشتر از ۱۰۰٪، یا بازه زمانی نامعتبر (`ends_at <= starts_at`) است.
   - هر محصول حداکثر یک تصویر کاور (`is_cover=True`) و هر کارت انرژی حداکثر یک توکن اشتراک‌گذاری فعال (`is_active=True`) می‌تواند داشته باشد.

---

## ۴. بازیابی و هم‌گام‌سازی داده‌های جغرافیایی
- هنگام ورود یا ویرایش دستی شهرها، از دستور `python manage.py sync_iran_city_zones` (ابتدا بدون `--apply` برای گزارش مغایرت‌ها و سپس با `--apply` یا `--fix-conflicts`) برای اطمینان از تطابق زون‌های شهرها با آستانه‌های رسمی PSH استفاده شود.

---

## مستندات مرتبط
- [راهنمای مدیر ارشد سیستم (`super_admin`)](../roles/super-admin-fa.md)
- [راهنمای مدیر وب‌سایت (`website_admin`)](../roles/website-admin-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
