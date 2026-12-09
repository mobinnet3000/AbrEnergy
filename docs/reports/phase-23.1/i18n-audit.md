# ممیزی چندزبانه‌سازی (fa / ar / en) و سیاست PSH — Phase 23.1

## ۱. تطابق کلیدهای ترجمه (`locales/*.json`)
بررسی خودکار کلیدهای فایل‌های ترجمه:
- `locales/fa.json`: **1562 کلید**
- `locales/ar.json`: **1562 کلید**
- `locales/en.json`: **1582 کلید**
- **یافته (ISS-231-05 - Medium):** تعداد **۲۰ کلید** در `en.json` وجود دارد که در `fa.json` و `ar.json` موجود نیستند (`home.hero_title_suffix`, `auth.login_success`, `admin.stay_updated`, `admin.saved_calculations`, `admin.calculation_history`, `admin.not_authenticated`, `admin.go_to_login`, `admin.system_type`, `admin.daily_consumption`, `admin.estimated_cost`, `admin.read`, `admin.full_name`, `admin.bio`, `admin.logout`, `admin.new_project`, `admin.new_service`, `admin.back_to_gallery`, `admin.back_to_media`, `admin.back_to_notifications`, `admin.back_to_tags`).

## ۲. متن‌های Hardcoded کشف‌شده در رابط کاربری
1. **ISS-231-01:** ۱۲ متن Tooltip در `src/app/[locale]/admin/analytics/page.tsx` به انگلیسی hardcoded هستند.
2. **ISS-231-06:** صفحه‌ی `src/app/[locale]/admin/seo/page.tsx` دارای عنوان‌ها و دکمه‌های فارسی hardcoded است (بدون کلید ترجمه).
3. **ISS-231-07:** چند متن توضیحی و خطا در `admin/panels/page.tsx`، `admin/appliances/page.tsx`، `admin/gallery/page.tsx`، `admin/media/page.tsx`، `admin/settings/page.tsx`، `admin/tags/page.tsx` و `admin/categories/page.tsx` به‌صورت فارسی hardcoded یا fallback هستند.
4. **ISS-231-08:** کامای فارسی `،` در `dashboard/page.tsx:118` (`${t('admin.welcome_back')}، ${user.full_name}`) در زبان انگلیسی نیز استفاده شده است.

## ۳. بررسی سیاست ثابت PSH و زبان عربی
بررسی `abr-energy-frontend/src/lib/psh-zones.ts` و `AbrEnergy/apps/calculator/psh_zones.py`:
- `zone_1` (پرتو / Ray / `ar`: `Ray`): رنگ `#2EC4B6`، بازه `PSH < 5.5` — **منطبق**
- `zone_2` (شعله / Flare / `ar`: `Flare`): رنگ `#3AB6FF`، بازه `5.5 <= PSH < 6.0` — **منطبق**
- `zone_3` (تابان / Taban / `ar`: `Taban`): رنگ `#FF006E`، بازه `6.0 <= PSH <= 6.5` — **منطبق**
- `zone_4` (خورشیدی / Khorshidi / `ar`: `Khorshidi`): رنگ `#FB5607`، بازه `PSH > 6.5` — **منطبق**
- نام رسمی لاتین Zoneها در عربی حفظ شده و هیچ ترجمه حدسی برای شهرها تولید نشده است.

## ۴. بررسی RTL / LTR
- فارسی (`fa`) و عربی (`ar`): `dir="rtl"`
- انگلیسی (`en`): `dir="ltr"`
- نمودارهای `admin/analytics` (`Top Appliances` و `PV Capacity`) در RTL محور X معکوس ندارند (`reversed={isRTL}` جا افتاده است).
