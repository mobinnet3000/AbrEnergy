# راهنمای مدیریت پنل‌های خورشیدی (Solar Panel Management)

## ۱. نقش‌های مجاز واقعی
- **مدیریت کامل (`CRUD`, فعال‌سازی و تعیین پیش‌فرض):** `super_admin`، `website_admin`، `engineer` و `product_manager` (`IsCalculatorCatalogAdmin`).
- **مشاهده فقط‌خواندنی در API:** `analyst`.

---

## ۲. مسیر واقعی UI و API
- **مسیر UI:** `/[locale]/admin/panels`
- **نقاط پایانی API:**
  - `GET, POST /api/v1/calculator/admin/panels/`
  - `GET, PUT, PATCH, DELETE /api/v1/calculator/admin/panels/<uuid:pk>/`
  - `POST /api/v1/calculator/admin/panels/<uuid:pk>/toggle-active/`
  - `POST /api/v1/calculator/admin/panels/<uuid:pk>/set-default/`

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- **خواندنی:** مشاهده کارت‌های پنل خورشیدی (`page_size=20`)، جستجو و فیلتر بر اساس وضعیت و پیش‌فرض بودن.
- **تغییردهنده:** ایجاد/ویرایش/حذف پنل، تغییر وضعیت فعال (`toggle-active`)، تنظیم پنل پیش‌فرض (`set-default`).

---

## ۴. فیلدها و اعتبارسنجی
- **الزامی:** `name` (غیرخالی)، `rated_power_w` (توان نامی برحسب وات، الزامی و `> 0`؛ پیش‌فرض سامانه `AE-620M` معادل `620 W`).
- **اختیاری:** `name_en`، `name_ar`، `model_name` (پیش‌فرض UI: `'AE-STD'`)، `brand` (پیش‌فرض UI: `'AbarEnergy'`)، `efficiency_pct` (در بازه `5` تا `35`)، `description`، `is_default`، `is_active`، `display_order`.

---

## ۵. پیامدهای تغییرات و محدودیت‌های وابستگی
- **اثر مستقیم روی فرمول تعداد پنل:** تغییر پنل پیش‌فرض (`set-default`) یا تغییر `rated_power_w` پنل پیش‌فرض، بلافاصله تعداد پنل محاسبه‌شده در تمام محاسبات جدید (`ceil(P / panel_w)`) را تغییر می‌دهد.
- **ممانعت از حذف (`409 Conflict`):** اگر پنلی در تاریخچه محاسبات (`CalculationHistory.calculation_details`) استفاده شده باشد، امکان حذف آن وجود ندارد و سرور خطای `409 Conflict` برمی‌گرداند؛ در این حالت پنل را غیرفعال (`toggle-active`) کنید.

---

## ۶. کنترل‌های غیرفعال یا ناموجود در UI
- در حالت `!canEdit` تمام دکمه‌های ایجاد، تنظیم پیش‌فرض، تغییر وضعیت، ویرایش و حذف مخفی می‌شوند.

---

## مستندات مرتبط
- [راهنمای مدیر محصولات (`product_manager`)](../roles/product-manager-fa.md)
- [راهنمای مهندس فنی (`engineer`)](../roles/engineer-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [پنل‌های خورشیدی و تنظیمات سامانه](../features/solar-panels-and-system-settings-fa.md)
