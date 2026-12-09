# اقدامات اصلاحی فاز 20.2 (مرزبندی ۴ زون PSH، یکپارچگی رنگ و i18n پنل ادمین زون‌ها)

**تاریخ:** 2026-12-02  
**وضعیت:** پیاده‌سازی اصلاحات فنی i18n و یکپارچگی رنگ انجام و تست شد؛ تأیید نهایی Palette رنگ‌ها منوط به تصمیم مالک است.

## ۱. مشکلات شناسایی‌شده در ممیزی قبلی
1. صفحه مدیریت زون‌ها (`abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`) دارای متن‌های Hardcoded فارسی بود و در زبان‌های `en` و `ar` تجربه یکپارچه و RTL/LTR صحیح نداشت.
2. مقدار رنگ پیش‌فرض فرم ایجاد زون در `admin/zones/page.tsx` برابر `#10B981` بود و کارت زون‌ها مستقیم از `zone.color` استفاده می‌کرد به جای منبع مشترک `src/lib/psh-zones.ts`.
3. پالت رنگ فعلی زون‌ها (`#2EC4B6`, `#3AB6FF`, `#FF006E`, `#FB5607`) بدون تغییر حفظ شده اما تأیید صریح مالک در فایل‌های `1.jpg`–`7.jpg` وجود ندارد.

## ۲. اصلاحات اجراشده
1. **یکپارچه‌سازی i18n پنل ادمین زون‌ها (`fa` / `en` / `ar`):**
   - افزودن بخش ۲سطحی `admin_zones` با ۹۷ کلید ترجمه در:
     - `abr-energy-frontend/locales/fa.json`
     - `abr-energy-frontend/locales/en.json`
     - `abr-energy-frontend/locales/ar.json`
   - حذف تمام متن‌های Hardcoded فارسی در `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx` و استفاده از `useLocale()` (`t`, `locale`, `dir`, `isRTL`).
   - پشتیبانی کامل از `dir={dir}`، ترازبندی جدول (`text-right` در RTL و `text-left` در LTR)، موقعیت آیکون جستجو، وضعیت خطا، Empty State، صفحه‌بندی و مودال‌های ویرایش/ایجاد/حذف.
   - حفظ نام‌های رسمی زون‌ها از طریق `getLocalizedZoneName(zone, locale)` (`پرتو`/`Ray`/`پرتو`، `شعله`/`Flare`/`شعله`، `تابان`/`Taban`/`تابان`، `خورشیدی`/`Khorshidi`/`خورشیدی`) بدون ساخت ترجمه حدسی برای نام‌های خاص شهر/استان.
2. **یکپارچگی رنگ زون‌ها و خوانایی:**
   - تغییر رنگ پیش‌فرض فرم ایجاد زون از `#10B981` به `OFFICIAL_PSH_ZONES.zone_1.color` (`#2EC4B6`).
   - استفاده یکنواخت از `getOfficialZoneColor(zone.code, zone.color)` در نوار بالای کارت، نشانگر PSH و نمایش کد HEX.
   - بهبود خوانایی و Contrast نشانگر PSH در کارت زون‌ها با استفاده از `text-foreground` همراه با نقطه رنگی و پس‌زمینه ملایم (`${zoneColor}18`).
   - **پالت رنگ بدون تأیید مالک تغییر داده نشد** و در `owner-decisions-required.md` ثبت گردید.
3. **مرزبندی قطعی ۴ زون:**
   - در Backend (`AbrEnergy/apps/calculator/psh_zones.py`) و Frontend (`abr-energy-frontend/src/lib/psh-zones.ts`) با تست‌های مرزی (`5.49`, `5.50`, `5.99`, `6.00`, `6.50`, `6.51`) تأیید شد.
