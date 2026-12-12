# گزارش نهایی فاز ۲۸ — بهینه‌سازی سرعت، نمای ایزومتریک خورشیدی و بازطراحی حرفه‌ای خروجی‌ها

## ۱. چه چیزهایی تغییر کردند و کدام فایل‌ها ویرایش/ایجاد شدند؟

### Backend (`AbrEnergy/`)
- **ایجاد `apps/core/cache_utils.py` و اتصال در `apps/core/apps.py`:** سیستم کش عمومی نسخه‌دار (همراه با ابطال خودکار از طریق سیگنال‌های `post_save`/`post_delete`) برای داده‌های غیرشخصی کاتالوگ و تنظیمات سایت.
- **ویرایش `apps/core/api/v1/views/site.py`، `apps/homepage/api/v1/views/homepage.py`، `apps/calculator/api/v1/views/catalog.py`:** کش کردن پاسخ‌های عمومی (`/site-config/`، `/homepage/`، کاتالوگ تجهیزات، دسته‌ها، استان‌ها، شهرها، زون‌ها و پنل‌ها) بدون کش‌کردن هیچ داده شخصی یا سشن.
- **ایجاد `apps/calculator/output_presenter.py`:** لایه واحد خروجی عمومی (Scope G) برای تفکیک تعداد واقعی و بصری پنل (`۰، ۲، ۴، ۸، ۱۲`)، دسته‌بندی زون PSH بدون افشای عدد خام، خواندن برند/لوگو/URL از `SiteSettings` و تأمین یکپارچه داده‌های محیط‌زیستی.
- **ایجاد `apps/calculator/isometric_renderer.py`:** رندرر مشترک پایتون برای تولید نمای ایزومتریک برداری در PDF، تصویر باکیفیت در PNG کارت انرژی، و تولید محلی QR Code با `QrCodeWidget` داخلی ReportLab بدون هیچ API خارجی.
- **ایجاد `apps/calculator/pdf_redesign.py` و اتصال در `apps/calculator/pdf_service.py`:** بازطراحی کامل PDF دوصفحه‌ای راست‌چین/چپ‌چین با لوگو، آدرس سایت، جدول بار، مشخصات سیستم، زون تابش، برآورد محیط‌زیستی و نمای ایزومتریک در انتهای گزارش (بدون فرمول‌ها، ضرایب `0.76`/`1.25` و بدون ذکر تعداد پنل).
- **ویرایش `apps/calculator/card_image.py`:** بازطراحی کارت انرژی PNG (`1280×720`) با لوگو، آدرس سایت از `SiteSettings`، QR Code محلی، نمای ایزومتریک، زون تابش بدون PSH خام و برآورد محیط‌زیستی.
- **ویرایش `apps/calculator/api/v1/serializers/calculator.py`، `energy_card.py` و `views/calculator.py`:** افزودن فیلدهای `psh_zone`، `visual_panel_count`، `environmental_impact` و `brand`.
- **ایجاد `apps/calculator/tests/test_phase28_redesign.py`:** تست‌های جامع بک‌اند فاز ۲۸ (۲۶ تست).

### Frontend (`abr-energy-frontend/`)
- **ویرایش `src/app/globals.css` و افزودن `public/fonts/Vazirmatn-*.ttf`:** میزبانی محلی فونت `Vazirmatn` و حذف `@import` مسدودکننده Google Fonts.
- **ویرایش `next.config.ts`، `src/app/[locale]/(public)/layout.tsx`، `src/components/shared/page-transition.tsx`:** حذف barrel import سنگین `@/components/home` از Layout عمومی، حذف انیمیشن مسدودکننده ۳۵۰ میلی‌ثانیه‌ای `PageTransition` و فعال‌سازی `optimizePackageImports`.
- **ویرایش `src/components/home/HeroSection.tsx`، `src/app/[locale]/(public)/homepage-client.tsx`، `src/hooks/use-api.ts`:** جلوگیری از درخواست تکراری `/products/featured/` هنگام لود صفحه اصلی و بهبود `gcTime`/`retryOnMount`.
- **ویرایش `src/components/calculator/isometric/IsometricBuilding.tsx`:** افزودن `bucketVisualPanelCount` (سطوح `۰، ۲، ۴، ۸، ۱۲`)، رسم پنل‌های خورشیدی سقفی با زاویه ظاهری ~۳۰ درجه روی پایه‌های آلومینیومی و حذف متن تعداد پنل.
- **ویرایش `src/app/[locale]/(public)/calculator/page.tsx` و `results/[id]/page.tsx`:** بارگذاری پویا (`next/dynamic`) برای `IsometricBuilding` و `EnergyCardModal`، بازطراحی صفحه نتایج با ترتیب استاندارد، نمایش زون PSH بدون عدد خام، نمایش نمای ایزومتریک تجهیزات و حذف تعداد پنل و فرمول‌ها.
- **ویرایش `src/components/calculator/EnergyCardVisual.tsx`، `src/app/[locale]/dashboard/calculations/page.tsx` و `src/api/calculator.ts`:** هماهنگ‌سازی کامل هویت بصری، لوگو، URL، QR Code، زون PSH و متن محیط‌زیستی بدون `0.76`/`1.25`.
- **ایجاد `src/components/calculator/phase28.test.tsx` و `e2e/phase-28-redesign.spec.ts`:** تست‌های واحد و E2E.

## ۲. علت کندی سایت و نتایج بهینه‌سازی
- **علت‌های اصلی کندی:** (۱) `@import` مسدودکننده Google Fonts در `globals.css`، (۲) انیمیشن `AnimatePresence mode="wait"` با تأخیر ۳۵۰ms و `opacity: 0` در `PageTransition` روی تمام صفحات عمومی، (۳) Barrel import در `PublicLayout`، (۴) نبود کش روی Endpointهای عمومی (`/homepage/` با ۲۲ کوئری و `/site-config/` با ۴ کوئری)، (۵) بارگذاری ایستا برای کامپوننت‌های سنگین ماشین‌حساب.
- **بهبود قابل اندازه‌گیری (Local Production Build):**
  - زمان `LCP` در دسکتاپ/تبلت/موبایل از بازه **۸۱۶–۳۲۶۴ میلی‌ثانیه** به **۱۰۴–۳۵۲ میلی‌ثانیه** کاهش یافت.
  - زمان `DOMContentLoaded` از **۷۴۲–۳۱۷۳ میلی‌ثانیه** به **۲۲–۱۲۴ میلی‌ثانیه** کاهش یافت.
  - کوئری‌های دیتابیس در پاسخ‌های کش‌شده عمومی به **۰ کوئری** و زمان پاسخ به **۰.۴ تا ۱.۲ میلی‌ثانیه** رسید.
  - حجم First Load JS صفحه نتایج از **۵۱۶ kB** به **۴۱۲ kB** کاهش یافت.

## ۳. تفکیک تعداد پنل واقعی و نمایشی و نمای ایزومتریک
- تعداد واقعی پنل در محاسبات مهندسی و دیتابیس دست‌نخورده باقی ماند، اما در خروجی عمومی نمایش داده نمی‌شود و صرفاً برای رسم روی سقف ایزومتریک به ۴ سطح **۲، ۴، ۸ و ۱۲** (و **۰** برای حالت نامعتبر/صفر) نگاشت می‌شود.
- زاویه ظاهری ~۳۰ درجه صرفاً یک پارامتر بصری است و هیچ تأثیری بر محاسبات مهندسی ندارد.

## ۴. QR Code، آدرس سایت و داده‌های محیط‌زیستی
- آدرس سایت و لوگو از `SiteSettings` (یا تنظیمات پروژه) خوانده می‌شوند و QR Code به‌صورت کاملاً محلی به `site_url` متصل است.
- داده‌های محیط‌زیستی در هر سه خروجی (صفحه نتایج، PDF و کارت انرژی) از یک منبع واحد (`get_documented_environmental_impact` مبتنی بر Ember/OWID 2025 و US EPA) خوانده شده و صراحتاً به‌عنوان برآورد معرفی می‌شوند.

## ۵. تست‌ها و موارد باقی‌مانده
- بک‌اند: **۶۸۶ تست pytest** پاس شد؛ `manage.py check` و `makemigrations --check` بدون خطا و بدون نیاز به Migration جدید.
- فرانت‌اند: `tsc --noEmit` بدون خطا؛ **۸۹۲ تست Vitest** در ۱۲۷ فایل پاس شد؛ `next build` موفق؛ **۲ سناریوی Playwright E2E** پاس شد.
- **موارد باقی‌مانده / محدودیت محیطی:** خروجی PDF و سرعت واقعی روی سرور لینوکس/VPS (TTFB شبکه و INP تعاملی واقعی) در محیط محلی ویندوز قابل اندازه‌گیری کامل نبوده و نیازمند بررسی نهایی روی سرور واقعی است.
