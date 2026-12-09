# گزارش نهایی Phase 20.4 — کاتالوگ تجهیزات و مدیریت ادمین

**تاریخ:** 2026-12-02  
**وضعیت:** `COMPLETED` (همه تست‌های Phase 20.4 موفق)

---

## ۱. خلاصه بررسی وضعیت فعلی (Discovery)
بررسی کدهای موجود نشان داد که ساختار اصلی کاتالوگ (`ApplianceCategory`، `Appliance`، `ApplianceVariant`، `SolarPanel`)، بومی‌سازی سه‌زبانه `fa/en/ar` (`catalog_i18n.py` با سیاست Fallback مصوب Batch 01)، و مسیر تفکیک‌شده‌ی `Custom Appliance` (`is_custom=True` در `ApplianceItemSerializer`) از قبل پیاده‌سازی شده‌اند و حفظ شدند.

با این حال، ۳ نقص واقعی در یکپارچگی و امنیت کاتالوگ شناسایی و برطرف شد:
1. **عدم تطابق RBAC برای نقش `product_manager`:** در Frontend (`admin-permissions.ts` و `navigation.ts`) نقش `product_manager` مجاز به مدیریت کاتالوگ ماشین‌حساب (`/admin/appliances`، `/admin/panels`، `/admin/achievements`) بود، اما در Backend (`IsCalculatorAdmin`) این نقش مجوز نداشت و با خطای `403` مواجه می‌شد.
2. **امکان حذف فیزیکی رکوردهای استفاده‌شده در تاریخچه محاسبات:** Viewهای `AdminApplianceDetailView`، `AdminApplianceVariantDetailView`، `AdminApplianceCategoryDetailView` و `AdminSolarPanelDetailView` اجازه `DELETE` فیزیکی را حتی برای رکوردهای استفاده‌شده در `CalculationHistory` می‌دادند.
3. **کوئری تکراری N+1 در شمارش تجهیزات دسته‌بندی:** متد `ApplianceCategorySerializer.get_appliances_count` به‌جای استفاده از فیلد Annotate‌شده `annotated_appliances_count`، برای هر دسته یک کوئری `count()` جداگانه اجرا می‌کرد.

---

## ۲. تغییرات انجام‌شده
- **هماهنگی RBAC (`IsCalculatorCatalogAdmin`):**
  - کلاس `IsCalculatorCatalogAdmin` در `AbrEnergy/apps/calculator/api/v1/views/catalog.py` اضافه شد (`super_admin`، `website_admin`، `engineer`، `product_manager` با دسترسی کامل و `analyst` به‌صورت فقط‌خواندنی) و روی Endpointهای تجهیزات، دسته‌بندی‌ها، Variantها، پنل‌های خورشیدی و دستاوردها (`views/energy_card.py`) اعمال شد.
  - دسترسی مدیریت زون‌ها و شهرها (`IsCalculatorAdmin`) همچنان محدود به `super_admin`، `website_admin` و `engineer` (و `analyst` فقط‌خواندنی) باقی ماند.
- **ممانعت از حذف فیزیکی رکوردهای تاریخچه‌دار:**
  - در متد `destroy` برای `Appliance`، `ApplianceVariant`، `ApplianceCategory` و `SolarPanel` بررسی می‌شود که آیا رکورد در `CalculationHistory` استفاده شده است یا خیر؛ در صورت استفاده، درخواست `DELETE` با کد `409 Conflict` و پیام راهنمای فارسی (توصیه به غیرفعال‌سازی به‌جای حذف) رد می‌شود.
  - در Frontend (`abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`) پیام `detail` برگشتی از Backend هنگام خطای حذف دستگاه یا گونه نمایش داده می‌شود.
- **بهینه‌سازی کوئری:** `ApplianceCategorySerializer.get_appliances_count` از `annotated_appliances_count` در صورت وجود استفاده می‌کند.

---

## ۳. نتایج تست‌ها
- **Backend (`pytest`):** **22 passed** (`Exit Code: 0`) — شامل ۵ تست جدید `test_phase20_4_catalog_admin.py` و ۱۷ تست موجود کاتالوگ و بومی‌سازی (`test_phase15_load_builder.py`، `test_phase17_catalog_builder.py`، `test_phase19_7_catalog_localization.py`).
- **Frontend (`vitest`):** **17 passed** در ۳ فایل تست (`appliances-crud.test.tsx`، `panels-crud.test.tsx`، `admin-permissions.test.ts` — `Exit Code: 0`).
