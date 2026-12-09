# راهنمای مدیریت کاتالوگ لوازم و دستاوردهای ماشین‌حساب (Catalog Management)

## ۱. نقش‌های مجاز واقعی
- **ایجاد، ویرایش، تغییر وضعیت و حذف:** `super_admin`، `website_admin`، `engineer` و `product_manager` (`IsCalculatorCatalogAdmin`).
- **مشاهده فقط‌خواندنی در API:** `analyst` (`SAFE_METHODS`).
- *(نکته: در UI، هنگامی که `!canEdit` باشد دکمه‌های ایجاد، ویرایش، حذف و تغییر وضعیت مخفی می‌شوند، اما مودال مشاهده واریانت‌ها قابل باز کردن است.)*

---

## ۲. مسیر واقعی UI و API
- **مدیریت لوازم و واریانت‌ها:** `/[locale]/admin/appliances`
  - API: `/api/v1/calculator/admin/appliances/**`، `/api/v1/calculator/admin/variants/**`، `/api/v1/calculator/admin/categories/**`
- **مدیریت دستاوردها:** `/[locale]/admin/achievements`
  - API: `/api/v1/calculator/admin/achievements/**`

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- **خواندنی:** جستجوی تاخیردار (Debounced)، فیلتر بر اساس دسته‌بندی، وضعیت و کامل‌بودن ترجمه (`AdminTranslationStatusBadges`)، مشاهده واریانت‌ها.
- **تغییردهنده:** ایجاد/ویرایش/حذف دستگاه، تغییر وضعیت `is_active` (`toggle-active`)، افزودن/ویرایش/حذف واریانت‌ها، ایجاد/ویرایش/حذف دستاوردها.

---

## ۴. فیلدها و اعتبارسنجی
### فرم دستگاه (`Appliance`):
- **الزامی:** `name` (متن غیرخالی).
- **اختیاری/چندزبانه:** `name_en`، `name_ar`، `category`، `subcategory`، `icon`، `model_or_variant`، `image_url`، `description`، `display_order`، `is_active`.
- **فنی و عددی:** `default_power_w` (`>= 0`)، `default_daily_hours` (`0–24`)، `min_daily_hours` و `max_daily_hours` (`0–24` و `min <= max`)، `default_quantity` (`>= 1`).

### فرم واریانت (`ApplianceVariant`):
- **الزامی:** `name` (غیرخالی).
- **اختیاری:** `name_en`، `name_ar`، `model_identifier`، `power_w`، `default_daily_hours`، `default_quantity`، `is_active`.

### فرم دستاورد (`Achievement`):
- **الزامی:** `code` (در حالت ویرایش **`disabled`** است)، `title_fa`.
- **اختیاری:** `title_en`، `title_ar`، `description_fa/en/ar`، `icon`، `points` (`min=0`)، `display_order`.

---

## ۵. پیامدهای تغییرات و محدودیت‌های وابستگی
- **ممانعت از حذف اقلام دارای سابقه محاسبه (`409 Conflict`):** در Backend، اگر یک `Appliance`، `ApplianceVariant` یا `ApplianceCategory` در `CalculationHistory.appliances` یا `calculation_details` ارجاع شده باشد، درخواست `DELETE` با کد `409 Conflict` مسدود می‌شود. در این حالت باید به جای حذف، دستگاه را **غیرفعال (`is_active=False`)** کنید.
- غیرفعال کردن دستگاه، آن را از کاتالوگ ماشین‌حساب جدید پنهان می‌کند، اما محاسبات تاریخی همچنان آن را به‌صورت `isLegacySnapshot` نمایش می‌دهند.

---

## ۶. کنترل‌های غیرفعال یا ناموجود در UI
- در `/admin/achievements` فیلد `code` هنگام ویرایش غیرفعال (`disabled`) است و `category` در فرم به‌صورت ثابت `'calculator'` ارسال می‌شود (کنترل تغییر دسته‌بندی در UI وجود ندارد).

---

## مستندات مرتبط
- [راهنمای مدیر محصولات (`product_manager`)](../roles/product-manager-fa.md)
- [راهنمای مهندس فنی (`engineer`)](../roles/engineer-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
