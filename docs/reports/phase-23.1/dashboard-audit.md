# ممیزی تخصصی داشبورد و نمودارها — Phase 23.1

## ۱. داشبورد کاربر (`/[locale]/dashboard`)

### KPIها
1. **تعداد محاسبات ذخیره‌شده (`saved_calculations`):**
   - منبع: `GET /api/v1/calculator/history/` (`historyQuery.data?.count ?? calculations.length`)
   - دیتابیس: واقعی (`CalculationHistory`)
   - وضعیت: **PASS**
2. **میانگین مصرف روزانه (`avg_daily_consumption`):**
   - منبع: محاسبه سمت کلاینت از `historyQuery.data.results`
   - وضعیت: **PARTIAL** (در صورت صفحه‌بندی بک‌اند، فقط روی صفحه اول محاسبه می‌شود؛ همچنین مقدار `0` به‌عنوان عدد نمایش داده می‌شود و در نبود رکورد `—` نمایش داده می‌شود).
3. **میانگین ROI / میانگین ظرفیت PV (`avg_roi_years` / `avg_pv_capacity`):**
   - منبع: محاسبه از `positiveRoiRecords` یا `pvRecords`
   - وضعیت: **PASS** (در نبود داده `—` نمایش می‌دهد؛ عدد ساختگی ندارد).
4. **اعلان‌های خوانده‌نشده (`unread_notifications`):**
   - منبع: `GET /api/v1/notifications/unread-count/` و `GET /api/v1/notifications/`
   - وضعیت: **PASS**

### نمودارهای داشبورد کاربر
1. **`CustomerCalculationsChart` (`src/components/dashboard/charts/CustomerCalculationsChart.tsx`):**
   - Endpoint: `GET /api/v1/calculator/history/`
   - داده واقعی از DB: بله
   - Empty / Loading / Error State: دارد (`ChartCard`)
   - RTL/LTR: `XAxis` دارای `reversed={isRTL}` است
   - اشکال: اگر `roi_years` برابر `null` باشد به `0` تبدیل می‌شود؛ دو سری با واحدهای متفاوت (`kWh` و `years`) روی یک محور Y رسم می‌شوند.
2. **`StatusDonutChart` (`src/components/dashboard/charts/StatusDonutChart.tsx`):**
   - Endpoint: توزیع `system_type` از `CalculationHistory` (و در پنل ادمین از `/admin/dashboard/overview/`)
   - داده واقعی از DB: بله
   - Empty / Loading / Error State: دارد
   - **اشکال یافت‌شده (ISS-231-03):** در خط ۳۴ از `new Intl.NumberFormat('en-US')` به‌صورت ثابت استفاده شده و `locale` (`fa-IR` / `ar-SA`) رعایت نشده است.

## ۲. داشبورد نمای کلی ادمین (`/[locale]/admin`)

- Endpoint اصلی: `GET /api/v1/admin/dashboard/overview/` (`apps/core/api/v1/views/site.py`)
- دسترسی: `IsContentManager | IsSupportManager`
- منبع داده: کوئری‌های تجمیعی واقعی `COUNT` و `isnull` روی مدل‌های `Product`, `ProductCategory`, `Article`, `Service`, `Project`, `GalleryImage`, `MediaFile`, `ProductDocument`. **هیچ داده Mock وجود ندارد.**
- نمودارها:
  1. `ContentInventoryChart`: میله‌ای گروهی (محصولات، دسته‌ها، مقالات، خدمات، پروژه‌ها) با قابلیت toggle سری‌ها و `reversed={isRTL}`. **PASS**
  2. `ContentHealthChart`: میله‌ای افقی سلامت محتوا (تصویر، سند، سئو، کاور مقاله). **PASS**
  3. `MediaInventoryChart`: میله‌ای موجودی رسانه و اسناد با `reversed={isRTL}`. **PASS**
  4. `StatusDonutChart`: توزیع وضعیت محصولات و مقالات. **PARTIAL** (فرمت عدد `en-US` ثابت).

## ۳. داشبورد تحلیلی BI (`/[locale]/admin/analytics`)

- Endpointها (`apps/calculator/api/v1/views/analytics.py`):
  - `GET /api/v1/admin/analytics/filters/`
  - `GET /api/v1/admin/analytics/overview/`
  - `GET /api/v1/admin/analytics/trends/`
  - `GET /api/v1/admin/analytics/appliances/`
  - `GET /api/v1/admin/analytics/geography/`
  - `GET /api/v1/admin/analytics/capacity/`
  - `GET /api/v1/admin/analytics/calculations/` (جدول صفحه‌بندی‌شده بدون PII)
  - `GET /api/v1/admin/analytics/export/` (خروجی Excel با Throttling و ثبت در ActivityLog)
- دسترسی: `IsAnalyticsViewer` (`super_admin`, `website_admin`, `analyst`, `engineer`)
- **صحت داده‌ها:** تمام ۱۲ KPI، سری‌های زمانی، مصرف لوازم، جغرافیا و توزیع ظرفیت از دیتابیس می‌آیند. دو KPI که منبع داده معتبر در دیتابیس ندارند (`failed_calculations`, `completion_rate`) صادقانه با وضعیت `UNAVAILABLE` نمایش داده می‌شوند و هیچ عدد فرضی تولید نمی‌شود.
- **اشکالات یافت‌شده در `/admin/analytics`:**
  1. **ISS-231-01 (Medium):** متن `tooltip` هر ۱۲ کارت `BiKpiCard` در `admin/analytics/page.tsx` خطوط 496-519 به‌صورت انگلیسی hardcoded است و در زبان‌های فارسی و عربی ترجمه نشده است.
  2. **ISS-231-02 (Medium):** نمودارهای `Top Appliances` و `PV Capacity Distribution` در `admin/analytics/page.tsx` فاقد `reversed={isRTL}` روی `XAxis` هستند، `ResponsiveContainer` فاقد `minWidth={0}` است، و نمودار دایره‌ای `Category Share` واحد `Wh` را در Tooltip نمایش نمی‌دهد.
  3. **ISS-231-04 (Low):** آیتم منوی `/admin/analytics` در `abr-energy-frontend/src/config/navigation.ts` دو بار (خط ۱۰۷ و خط ۱۶۴) تکرار شده است.
