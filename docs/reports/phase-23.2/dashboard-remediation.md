# گزارش اصلاح داشبورد و نمودارها — Phase 23.2

## ۱. اصلاحات انجام‌شده
1. **ترجمه Tooltipهای ۱۲ کارت KPI در `/admin/analytics` (`admin/analytics/page.tsx`):**
   - تمام ۱۲ متن انگلیسی hardcoded به کلیدهای `analytics.tooltip_*` در `fa.json`, `ar.json` و `en.json` منتقل شدند.
2. **اصلاح RTL و اندازه‌گیری نمودارهای BI (`admin/analytics/page.tsx`):**
   - افزودن `reversed={isRTL}` به محور `XAxis` نمودارهای `Top Appliances` و `PV Capacity Distribution`.
   - افزودن `minWidth={0} initialDimension` به تمام `ResponsiveContainer`ها برای جلوگیری از هشدار ابعاد صفر.
   - افزودن `unitSuffix="Wh"` به `ChartTooltip` در نمودار دایره‌ای `Category Share`.
3. **حذف لینک تکراری سایدبار (`navigation.ts`):**
   - آیتم تکراری دوم `/admin/analytics` در بخش `admin.nav_requests` حذف شد (تاییدشده در تست واحد `phase-23-2-remediation-and-easter-egg.test.tsx`).
4. **اصلاح جزئی داشبورد کاربر و هدر:**
   - رفع کامای فارسی hardcoded در `dashboard/page.tsx:118` برای زبان انگلیسی.
   - اصلاح لینک پروفایل در `header.tsx` با `canAccessAdminShell(user?.role)` تا تمام ۸ نقش پرسنلی به `/admin` هدایت شوند.
   - همگام‌سازی ۲۰ کلید جاافتاده بین `en.json` و `fa.json`/`ar.json`.

## ۲. موارد Deferred (منتقل‌شده به تصمیم مالک)
- `StatusDonutChart.tsx`: فرمت اعداد `en-US` حفظ شد زیرا تست‌های قبلی (`dashboard-hub.test.tsx`) صریحاً ارقام لاتین (`'37'`, `'13'`, ...) را بررسی می‌کنند.
- `admin/seo/page.tsx`: دارای متن‌های فارسی hardcoded است که در تست `seo-dashboard.test.tsx` با متن فارسی بررسی شده‌اند؛ بومی‌سازی کامل آن به فاز بعدی موکول شد.
