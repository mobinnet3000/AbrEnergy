# گزارش نهایی فاز ۱۹.۷ — تکمیل بومی‌سازی عربی کاتالوگ و مدل داده چندزبانه

## ۱. خلاصه اجرایی
در فاز ۱۹.۷، زیرساخت چندزبانه کاتالوگ تجهیزات ماشین‌حساب خورشیدی (شامل فارسی `fa`، انگلیسی `en` و عربی `ar`) در لایه مدل داده، مایگریشن دیتابیس، API بکند، رابط کاربری ماشین‌حساب و پنل مدیریت ادمین تکمیل شد؛ بدون آنکه هیچ ترجمه حدسی یا تغییر مهندسی در فرمول‌ها ایجاد شود.

## ۲. تغییرات مدل داده و مایگریشن (Backend)
- در `AbrEnergy/apps/calculator/models.py`:
  - فیلد `name_ar` (`blank=True, default=""`) به مدل‌های `ApplianceCategory`، `Appliance`، `ApplianceVariant` و `SolarPanel` اضافه شد.
  - فیلد `name_en` (`blank=True, default=""`) به مدل `SolarPanel` اضافه شد.
- مایگریشن افزایشی `AbrEnergy/apps/calculator/migrations/0012_phase19_7_catalog_multilingual_names.py` تولید و با `makemigrations --check --dry-run` تایید شد (بدون عملیات مخرب و بدون اجرا روی دیتابیس عملیاتی).

## ۳. بومی‌سازی API و زنجیره جایگزینی قطعی (Fallback)
- ماژول `AbrEnergy/apps/calculator/catalog_i18n.py` پیاده‌سازی شد که زبان درخواست را از پارامترهای `?lang=` / `?locale=` یا هدر `Accept-Language` استخراج می‌کند.
- زنجیره جایگزینی قطعی برای جلوگیری از خروجی خالی:
  - `fa`: `name` ← `name_en` ← `name_ar`
  - `en`: `name_en` ← `name` ← `name_ar`
  - `ar`: `name_ar` ← `name_en` ← `name` (و در گونه‌ها و پنل‌ها در نهایت `model_identifier` / `model_name`)
- سریالایزرهای کاتالوگ (`catalog.py`) فیلد `localized_name` (و `localized_category_name` / `localized_appliance_name`) را در کنار فیلدهای اصلی (`name`, `name_en`, `name_ar`) برمی‌گردانند و مقادیر `null` یا فاصله خالی را بدون ساخت ترجمه جعلی به `""` نرمال‌سازی می‌کنند.

## ۴. بومی‌سازی فرانت‌اند و مدیریت ترجمه ادمین
- تایپ‌های API در `abr-energy-frontend/src/api/calculator.ts` و توابع مشترک در `abr-energy-frontend/src/components/calculator/catalog-i18n.ts` به‌روزرسانی شدند و تابع `getLocalizedSolarPanelName` برای انتخابگر پنل در `calculator/page.tsx` اضافه شد.
- در صفحات ادمین (`admin/appliances/page.tsx` و `admin/panels/page.tsx`) و کامپوننت `AdminTranslationStatusBadge.tsx`:
  - امکان مشاهده و ویرایش مستقل نام‌های فارسی، انگلیسی و عربی (از جمله ذخیره مقدار خالی عربی بدون اجبار) فراهم شد.
  - وضعیت ترجمه‌های ناموجود (`FA / EN / AR`) و پیش‌نمایش دقیق Fallback نمایش داده می‌شود.

## ۵. نتایج تست و بررسی‌ها
- **کل مجموعه تست بکند (`python -m pytest -q`):** `596 passed in 15.48s` (کد خروج `0`).
- **تست‌های کاتالوگ و ماشین‌حساب (`apps/calculator/tests/`):** `194 passed in 6.36s` (شامل ۸ تست جدید در `test_phase19_7_catalog_localization.py`).
- **مجموعه تست فرانت‌اند (`npm test -- --run`):** `121 test files, 862 passed` (کد خروج `0`).
- **بررسی TypeScript (`npx tsc --noEmit`) و ESLint (`npm run lint`) و Build (`npm run build`):** همگی با کد خروج `0` (بدون خطا) پاس شدند.

## ۶. موارد مسدود / خارج از محدوده (بدون تغییر)
- پرکردن ترجمه‌های رسمی عربی برای رکوردهای موجود (از جمله `AE-620M` و `AE-550M`) نیازمند تایید مالک محصول است و طبق دستورالعمل عمداً خالی (`""`) نگه داشته شده است.
- صفحه مجزا در Next.js برای مدیریت `ApplianceCategory` وجود ندارد (مدیریت از طریق Django Admin و API انجام می‌شود).
- فرمول‌های مهندسی (`0.76`, `1.25`, `48V/12V`)، دیتاست ۱۱۱۲۳ شهر و PSH، و عدم تطابق دسترسی `product_manager` دست‌نخورده باقی ماندند.
