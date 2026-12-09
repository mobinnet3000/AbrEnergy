# راهنمای تحلیل داده و گزارش‌گیری BI (Analytics & Reporting)

## ۱. نقش‌های مجاز واقعی
- **فقط ۴ نقش:** `super_admin`، `website_admin`، `analyst` و `engineer` (`IsAnalyticsViewer` — فقط متدهای خواندنی `GET/HEAD/OPTIONS`).
- تمام نقش‌های دیگر (از جمله `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `customer`) با `403 Forbidden` مسدود می‌شوند.

---

## ۲. مسیر واقعی UI و API
- **مسیر UI:** `/[locale]/admin/analytics`
- **نقاط پایانی API:**
  - `GET /api/v1/admin/analytics/overview/`
  - `GET /api/v1/admin/analytics/trends/`
  - `GET /api/v1/admin/analytics/appliances/`
  - `GET /api/v1/admin/analytics/geography/`
  - `GET /api/v1/admin/analytics/capacity/`
  - `GET /api/v1/admin/analytics/calculations/`
  - `GET /api/v1/admin/analytics/filters/`
  - `GET /api/v1/admin/analytics/export/` (محدودیت نرخ `10/minute` + ثبت در `ActivityLog`)

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- کل ماژول آنالیتیکس BI **کاملاً خواندنی (Read-Only)** است. هیچ عملیات ایجاد، ویرایش یا حذفی در داده‌های محاسبات از این صفحه انجام نمی‌شود (تنها خروجی گرفتن Excel رویداد ممیزی را در `ActivityLog` ثبت می‌کند).

---

## ۴. فیلترها، شاخص‌ها و خروجی اکسل
### فیلترهای اشتراکی (۱۰ فیلتر + گزینه‌های نمودار):
`start_date`، `end_date`، `province_id`، `city_id`، `zone_id`، `category_id`، `appliance_id`، `panel_model`، `system_type` (`on_grid`/`off_grid`/`hybrid`)، `battery_type` (`lead_acid`/`lithium`/`tubular`)، `status` (`all`/`success`/`failed`).
- در صورت وارد کردن هم‌زمان `start_date` و `end_date`، درصد تغییر (`delta_pct`) نسبت به بازه زمانی هم‌طول قبلی محاسبه می‌شود.

### ۱۲ کارت KPI در نمای کلی:
- **۱۰ شاخص دارای داده (`AVAILABLE`):** کل محاسبات، محاسبات موفق، کاربران ثبت‌نامی ماشین‌حساب، کاربران فعال (ثبت‌نامی + سشن‌های مهمان)، میانگین مصرف روزانه (`Wh`)، میانگین ظرفیت PV (`kW`)، میانگین تعداد پنل، میانگین ظرفیت باتری (`Ah`)، کارت‌های انرژی ساخته‌شده، کارت‌های انرژی عمومی.
- **۲ شاخص رسمی `UNAVAILABLE`:**
  1. `failed_calculations`: تلاش‌های ناموفق محاسبه در جدول `CalculationHistory` ذخیره نمی‌شوند.
  2. `completion_rate`: مخرج کسر (تعداد کل تلاش‌های شروع‌شده یا ناموفق) در پایگاه داده ثبت نمی‌شود.
  - *(همچنین سری `failed_calculations_series` در `trends/` وضعیت `UNAVAILABLE` دارد.)*

### خروجی Excel (`.xlsx`):
- تولید فایل ۶ برگی (`Executive Summary`، `Calculations` تا سقف `10,000` ردیف بدون PII، `Appliance Usage`، `Geographic Analysis`، `System Capacity`، `Metadata`).
- تمام سلول‌های متنی برای جلوگیری از تزریق فرمول اکسل (`=`, `+`, `-`, `@`, `\t`, `\r`) با تابع `sanitize_excel_cell` پاک‌سازی می‌شوند.

---

## ۵. محدودیت‌های شناخته‌شده
- تمام محاسبات زمانی بر پایه منطقه زمانی `Asia/Tehran` انجام می‌شوند.
- هیچ اطلاعات هویتی شخصی (نام، ایمیل، تلفن کاربر) در گزارش‌ها یا خروجی اکسل آنالیتیکس قرار نمی‌گیرد.

---

## مستندات مرتبط
- [راهنمای تحلیل‌گر داده (`analyst`)](../roles/analyst-fa.md)
- [راهنمای مهندس فنی (`engineer`)](../roles/engineer-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
