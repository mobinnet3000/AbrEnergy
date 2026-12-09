# راهنمای توسعه چندزبانه‌سازی و RTL/LTR (i18n & RTL Development)

## ۱. پیکربندی مسیرها و زبان‌ها (`Frontend`)
- **فایل پیکربندی:** `abr-energy-frontend/src/i18n/config.ts`
  - `locales = ['fa', 'ar', 'en'] as const`
  - `defaultLocale = 'fa'`
  - `activeLocales = ['fa', 'en', 'ar'] as const`
  - `localeDirections = { fa: 'rtl', ar: 'rtl', en: 'ltr' }`
- **میدل‌ور (`src/middleware.ts`):** مسیرهای فاقد پیشوند زبان را به زبان موجود در کوکی `locale` (یا پیش‌فرض `fa`) ریدایرکت می‌کند و مسیرهای `_next`, `api`, `favicon.ico`, `images`, `locales` را مستثنی می‌سازد.
- **دیکشنری‌های UI:** `abr-energy-frontend/locales/fa.json`، `ar.json`، `en.json`.

---

## ۲. سیاست رسمی Fallback و نام‌گذاری (`i18n-fallback-policy.md` & `psh_zones.py`)
1. **زون‌های PSH:** در زبان فارسی نام‌های `پرتو`، `شعله`، `تابان`، `خورشیدی` و در هر دو زبان انگلیسی و عربی نام‌های لاتین رسمی `Ray`، `Flare`، `Taban`، `Khorshidi` استفاده می‌شوند.
2. **شهرها و استان‌ها:** در زبان عربی در صورت نبود فیلد عربی، به نام اصلی (`name`) Fallback می‌شود.
3. **لوازم و پنل‌ها:** اولویت زبان عربی `name_ar -> name_en -> name` است.

---

## ۳. مدل‌های ترجمه در Backend
اپ‌های `articles`, `services`, `projects`, `products`, `gallery` دارای مدل‌های `*Translation` با `unique_together` روی `[parent, language]` هستند و فیلدهای HTML آن‌ها قبل از ذخیره با `clean_html` پاک‌سازی می‌شوند.

---

## ۴. محدودیت‌های شناخته‌شده فعلی
- **صفحه `/[locale]/admin/seo`:** متون داخلی صفحه هنوز به‌صورت فارسی ثابت (Hardcoded) نوشته شده‌اند و به فایل‌های `locales/*.json` منتقل نشده‌اند.
- **کامپوننت `StatusDonutChart`:** قالب‌بندی عددی آن با `en-US` ثابت است (مطابق قرارداد تست‌های فعلی).

---

## مستندات مرتبط
- [مرجع مسیرهای رابط کاربری (`Routes`)](../reference/routes-reference-fa.md)
- [سیاست رسمی Fallback عربی و زون‌های PSH](../user-guides/technical/i18n-fallback-policy.md)
- [واژه‌نامه فنی و تخصصی](../reference/glossary-fa.md)
