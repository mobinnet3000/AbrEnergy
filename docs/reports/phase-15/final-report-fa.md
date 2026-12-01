# گزارش جامع پایانی فاز ۱۵ — بیلدر بار تعاملی و مصورسازی ایزومتریک انرژی ساختمان
**پروژه:** AbarEnergy — Solar Calculator V2 Foundation  
**مخزن:** `E:\Ilia Jamali\prog\abar\AbrEnergy`  
**تاریخ گزارش:** ۴ آذر ۱۴۰۵ (2026-11-24)  
**وضعیت:** موفقیت ۱۰۰٪ (Completed & Verified)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۵، هسته محاسباتی و تجربه کاربری ماشین حساب انرژی خورشیدی **AbarEnergy** از یک فرم ورود دستی داده، به یک **سیستم تعاملی پیکربندی هوشمند بار الکتریکی (Interactive Load Builder) همراه با ماکت مصورسازی سه‌بعدی ایزومتریک (Isometric Building Visualization)** ارتقا یافت.

کاربران اکنون می‌توانند مستقیماً از کاتالوگ پویای متصل به پایگاه داده ادمین، مصرف‌کننده‌های استاندارد خانگی و اداری را انتخاب، گونه‌ها (مانند لامپ‌های مختلف از ۱۵ تا ۱۰۰ وات، یا کولرهای گازی از ۸۰۰۰ تا ۲۴۰۰۰ بی‌تی‌یو) را برگزیده و با تنظیم تعداد و ساعات کارکرد، بازتاب بصری دقیق تجهیزات را درون زون‌های معماری ساختمان (بام، نشیمن، آشپزخانه، تهویه و تاسیسات) به صورت بلادرنگ مشاهده کنند.

تمام فرمول‌های مهندسی مصوب فاز ۱۳ ($P = E / (PSH \times 0.76)$ و $B = (1.25 \times E \times D) / V$)، سطوح ولتاژ باتری (۴۸ ولت لیتیوم و ۱۲ ولت لید-اسید)، پایگاه داده ۱,۱۲۳ شهر ایران با ساعات تابش آفتاب اوج (PSH)، خروجی رسمی PDF و محاسبات دقیق بک‌اند بدون کوچک‌ترین انحراف یا ابداع فرمول‌های جدید حفظ شده و سازگاری عقب‌رو به طور کامل تایید گردید.

---

## ۲. دستاوردهای کلیدی و قابلیت‌های پیاده‌سازی شده

### ۲.۱. کاتالوگ تعاملی مصرف‌کننده‌ها (Dynamic Appliance Catalog)
- دریافت بلادرنگ دسته‌بندی‌ها و مصرف‌کننده‌ها از اندپوینت‌های عمومی بک‌اند بدون هیچ داده هاردکد شده در فرانت‌اند.
- فیلتر بر اساس ۷ دسته‌بندی استاندارد (روشنایی، برودتی و یخچال، سرمایشی و گرمایشی، صوتی و تصویری، رایانه و اداری، لوازم خانگی و آشپزخانه، پمپ و تجهیزات موتوردار).
- قابلیت جستجوی زنده در نام و توضیحات وسایل برقی.
- انتخاب گونه‌های فنی (Variants) با توان نامی و ساعت کارکرد پیش‌فرض مشخص شده توسط ادمین.
- دکمه انتخاب سریع و درج در ماکت ساختمان.

### ۲.۲. ماکت مصورسازی سه‌بعدی ایزومتریک ساختمان (Isometric Building Visualization)
- پیاده‌سازی اختصاصی در قالب برداری SVG تمیز و واکنش‌گرا با استانداردهای رندرینگ مدرن.
- تفکیک معماری به ۵ زون مهندسی:
  1. **بام (Rooftop Zone):** آرایه‌های فتوولتائیک خورشیدی مجهز به بازتاب نور و انیمیشن جریان توان.
  2. **اتاق نشیمن (Living Room Zone):** تلویزیون و میز کنسول، میز کار و ایستگاه رایانه، لامپ‌های آویز سقفی با هاله نور.
  3. **آشپزخانه (Kitchen Zone):** یخچال و فریزر دو درب با نمایشگر LED، کتری برقی استیل و مایکروویو.
  4. **تهویه و سرمایش (Climate Zone):** اسپلیت دیواری با امواج جریان باد خنک و کولر آبی با نمایشگر سطح آب و لوورهای تهویه.
  5. **تاسیسات (Utility & Mechanical Zone):** پمپ آب حلزونی با لوله‌کشی و گیج فشار آنالوگ.
- **بازتاب بلادرنگ تعداد تجهیزات:** نمایش نمادین با نشانگر عددی دقیق (Cluster Count Badges) برای مقادیر بزرگ (مانند ۲۰ لامپ).
- **حالت شب و روز (Day/Night Mode Toggle):** امکان تغییر نورپردازی محیطی و درخشش لامپ‌ها و روشنایی در تاریکی شب.
- **تعامل‌پذیری و اینسپکشن:** کلیک روی هر المان درون ماکت، کارت شناور با جزئیات مصرف، توان و سهم از کل انرژی را نمایش می‌دهد.
- **دسترس‌پذیری کامل (WCAG Accessibility):** جدول متنی توصیفی مخفی برای صفحه‌خوان‌ها (`sr-only`) به همراه برچسب‌های ARIA.

### ۲.۳. کنترل‌های تنظیم بار و مصرف لحظه‌ای
- استپرهای تنظیم تعداد (`-` و `+`).
- اسلایدر و ورودی مستقیم ساعات کارکرد روزانه (از ۰.۱ تا ۲۴ ساعت با گام‌های ۰.۵).
- ویرایشگر سریع توان مصرفی برای بارهای سفارشی یا تغییرات خاص.
- پشتیبانی از افزودن مصرف‌کننده سفارشی (Custom Appliance Dialog) با تعیین زون استقرار در ساختمان.
- حفظ فرم ورود سریع و مستقیم خطی برای پشتیبانی از ورک‌فلوهای قبلی.

### ۲.۴. تراز و تحلیل زنده مصرف انرژی (Live Energy Summary)
- ۴ کارت شاخص کلیدی:
  1. تعداد انواع وسایل برقی انتخاب شده.
  2. مجموع فیزیکی تجهیزات فعال در ساختمان.
  3. کل مصرف انرژی روزانه بر حسب وات‌ساعت در روز (Wh/day).
  4. کل مصرف روزانه بر حسب کیلووات‌ساعت در روز (kWh/day).
- نوار پیشرفت و نمودار ترکیبی سهم مصرف بر اساس دسته‌بندی با کدهای رنگی یکنواخت.
- رتبه‌بندی مصرف‌کننده‌های پرمصرف ساختمان (Top Energy Consumers Ranking) با نمایش درصد بار کل.

### ۲.۵. چندزبانگی و بومی‌سازی کامل (i18n)
- پشتیبانی کامل از سه زبان: فارسی (`fa` - راست‌به‌چپ)، انگلیسی (`en` - چپ‌به‌راست) و عربی (`ar` - راست‌به‌چپ).
- ساختار بصری کاملاً متقارن و بدون شکست لایه‌بندی در هر دو جهت RTL و LTR.

---

## ۳. تغییرات مدل داده، مایگریشن‌ها و API

### ۳.۱. مدل‌های جنگو (`AbrEnergy/apps/calculator/models.py`)
1. **مدل `Appliance`:**
   - افزودن فیلد `default_quantity = models.PositiveIntegerField(default=1, verbose_name="تعداد پیش‌فرض")`.
   - افزودن فیلد `icon = models.CharField(max_length=50, blank=True, default="", verbose_name="آیکون / شناسه بصری")`.
2. **مدل `ApplianceVariant`:**
   - افزودن فیلد `default_quantity = models.PositiveIntegerField(default=1, verbose_name="تعداد پیش‌فرض")`.

### ۳.۲. مایگریشن دیتابیس
- تولید و اعمال موفقیت‌آمیز مایگریشن:
  `AbrEnergy/apps/calculator/migrations/0005_appliance_default_quantity_appliance_icon_and_more.py`

### ۳.۳. سریالایزرها و API بک‌اند
- به‌روزرسانی `ApplianceSerializer` و `ApplianceVariantSerializer` در `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py` جهت پشتیبانی از `default_quantity`، `icon`، `category_id` و `category_name`.
- ایجاد اندپوینت عمومی فهرست دسته‌بندی‌ها:
  `GET /api/v1/calculator/catalog/categories/`
  با دسترسی مجاز عمومی (`AllowAny`)، خروجی صفحه‌بندی شده و فیلتر فقط رکوردهای فعال (`is_active=True`).

### ۳.۴. به‌روزرسانی سیدینگ اولیه پایگاه داده
- به‌روزرسانی دستور `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py` با مقادیر پیش‌فرض تعداد و شناسه‌های بصری برای تمام ۹ مصرف‌کننده و ۲۵ گونه مرجع.

---

## ۴. سیاهه کامل فایل‌های تغییر یافته و ایجاد شده (File Inventory)

### بک‌اند (Django / Python 3.14):
1. `AbrEnergy/apps/calculator/models.py` (ویرایش: افزودن `default_quantity` و `icon`)
2. `AbrEnergy/apps/calculator/migrations/0005_appliance_default_quantity_appliance_icon_and_more.py` (ایجاد: مایگریشن ساختار)
3. `AbrEnergy/apps/calculator/admin.py` (ویرایش: ثبت فیلدهای جدید در `ApplianceAdmin` و `ApplianceVariantAdmin`)
4. `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py` (ویرایش: افزودن فیلدها و اعتبارسنجی)
5. `AbrEnergy/apps/calculator/api/v1/views/catalog.py` (ویرایش: ایجاد `public_categories_list`)
6. `AbrEnergy/apps/calculator/api/v1/urls/__init__.py` (ویرایش: مسیردهی اندپوینت عمومی دسته‌بندی‌ها)
7. `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py` (ویرایش: درج پیش‌فرض‌های جدید)
8. `AbrEnergy/apps/calculator/tests/test_phase15_load_builder.py` (ایجاد: ۷ تست اختصاصی بک‌اند فاز ۱۵)

### فرانت‌اند (Next.js 15 / TypeScript / React 19):
1. `abr-energy-frontend/src/api/calculator.ts` (ویرایش: قراردادهای تایپ و متد `getCategories`)
2. `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx` (ویرایش: پشتیبانی از فیلدهای جدید در پنل ادمین)
3. `abr-energy-frontend/src/components/calculator/types.ts` (ایجاد: تعاریف تایپ ماکت ایزومتریک، زون‌ها و تراز انرژی)
4. `abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx` (ایجاد: کامپوننت‌های وکتور لوازم برقی)
5. `abr-energy-frontend/src/components/calculator/isometric/IsometricBuilding.tsx` (ایجاد: ماکت ایزومتریک تعاملی ساختمان با ۵ زون، تم شب/روز و تولتیپ)
6. `abr-energy-frontend/src/components/calculator/ApplianceCatalogGrid.tsx` (ایجاد: شبکه کارت‌های کاتالوگ با جستجو و تب‌های دسته‌بندی)
7. `abr-energy-frontend/src/components/calculator/SelectedAppliancesList.tsx` (ایجاد: لیست تنظیم بارهای انتخابی با استپرها و اسلایدرها)
8. `abr-energy-frontend/src/components/calculator/LiveEnergySummary.tsx` (ایجاد: کارت‌های تراز انرژی، نوار تفکیک دسته‌ها و رتبه‌بندی)
9. `abr-energy-frontend/src/components/calculator/CustomApplianceDialog.tsx` (ایجاد: دیالوگ بار سفارشی با زون‌بندی)
10. `abr-energy-frontend/src/components/calculator/index.ts` (ایجاد: خروجی یکپارچه کامپوننت‌های ماشین حساب)
11. `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx` (ویرایش: پیاده‌سازی صفحه ماشین حساب با ماکت ایزومتریک و بیلدر بار)
12. `abr-energy-frontend/locales/fa.json` (ویرایش: کلیدهای ترجمه فارسی فاز ۱۵)
13. `abr-energy-frontend/locales/en.json` (ویرایش: کلیدهای ترجمه انگلیسی فاز ۱۵)
14. `abr-energy-frontend/locales/ar.json` (ویرایش: کلیدهای ترجمه عربی فاز ۱۵)
15. `abr-energy-frontend/src/__tests__/calculator/phase-15-load-builder.test.tsx` (ایجاد: ۶ تست یکپارچگی فرانت‌اند)
16. `abr-energy-frontend/e2e/playwright.phase15.config.ts` (ایجاد: کانفیگ تست E2E شواهد بصری)
17. `abr-energy-frontend/e2e/phase-15-capture-evidence.spec.ts` (ایجاد: سناریوهای ضبط شواهد پلی‌رایت)

---

## ۵. نتایج و آمارهای ممیزی و آزمون‌ها (Test Results & Exit Codes)

| لایه آزمون | دستور اجرا | تعداد آزمون‌ها | وضعیت | کد خروج |
| :--- | :--- | :--- | :--- | :--- |
| **بک‌اند جنگو (Pytest)** | `python -m pytest apps/calculator/tests/ -v` | **۴۷ از ۴۷** پاس شد | **PASSED** | `0` |
| **فرانت‌اند ویتست (Vitest)** | `npx vitest run` | **۸۱۷ از ۸۱۷** (۱۱۱ فایل) پاس شد | **PASSED** | `0` |
| **بررسی تایپ (TypeScript)** | `npx tsc --noEmit` | ۰ خطا | **PASSED** | `0` |
| **لینتر (ESLint)** | `npx eslint` | ۰ خطا و ۰ هشدار | **PASSED** | `0` |
| **بیلد پروداکشن (Next.js)** | `npm run build` | بیلد موفق صفحه ماشین حساب (19.2 kB) | **PASSED** | `0` |
| **آزمون مرورگر واقعی (Playwright)** | `npx playwright test --config=...` | **۵ از ۵** سناریو در تمام ویوپورت‌ها | **PASSED** | `0` |

---

## ۶. سیاهه شواهد تصویری و ممیزی ویوپورت‌ها (Screenshot Inventory)

تصاویر در هر دو پوشه `docs/reports/phase-15/after/` و `docs/reports/phase-15/evidence/` ثبت و بررسی شدند:

1. **`01-desktop-initial-state.png`** (Desktop 1440px): وضعیت اولیه صفحه با کاتالوگ و ماکت ساختمان در حالت آماده‌باش.
2. **`02-desktop-isometric-populated.png`** (Desktop 1440px): ماکت ایزومتریک پر شده با لوازم منتخب (لامپ‌ها با نشانگر تعداد ۸ عدد، یخچال و فریزر در آشپزخانه، اسپلیت با امواج باد در زون تهویه).
3. **`03-desktop-isometric-night-mode.png`** (Desktop 1440px): جلوه حالت شب و نورپردازی درخشان لامپ‌ها در تاریکی.
4. **`04-desktop-isometric-node-inspected.png`** (Desktop 1440px): کارت اطلاعات تعاملی المان پس از کلیک روی وسیله درون ماکت.
5. **`05-desktop-live-energy-summary.png`** (Desktop 1440px): کارت‌های چهارگانه تراز زنده مصرف، نوار دسته‌بندی و رتبه‌بندی پرمصرف‌ترین‌ها.
6. **`06-desktop-catalog-search-filtered.png`** (Desktop 1440px): فیلتر آنی کاتالوگ با جستجوی واژه «کولر».
7. **`07-desktop-full-results-1440px.png`** (Desktop 1440px): صفحه کامل با نتایج رسمی محاسبات خورشیدی و ظرفیت باتری.
8. **`08-tablet-isometric-768px.png`** (Tablet 768px): ماکت ایزومتریک در رزولوشن تبلت با حفظ نسبت ابعاد و خوانایی.
9. **`09-tablet-full-page-768px.png`** (Tablet 768px): اسکرول کامل صفحه در ویوپورت تبلت ۷۶۸ پیکسل.
10. **`10-mobile-390px-catalog.png`** (Mobile 390px): کاتالوگ لمسی و فشرده در موبایل.
11. **`11-mobile-390px-isometric.png`** (Mobile 390px): ماکت ایزومتریک در ویوپورت موبایل با کنترل‌های لمسی مناسب.
12. **`12-mobile-full-page-390px.png`** (Mobile 390px): صفحه کامل در موبایل ۳۹۰ پیکسل.
13. **`13-mobile-compact-full-page-375px.png`** (Mobile Compact 375px): سازگاری بی‌نقص در کوچک‌ترین اندازه موبایل استاندارد.
14. **`14-multilingual-en-ltr.png`** (Desktop 1440px - LTR): چیدمان زبان انگلیسی کاملاً استاندارد از چپ به راست.
15. **`15-multilingual-ar-rtl.png`** (Desktop 1440px - RTL): چیدمان زبان عربی کاملاً استاندارد از راست به چپ.

---

## ۷. فایل‌های لاگ خام (Raw Evidence Logs)

فایل‌های لاگ در مسیر `docs/reports/phase-15/evidence/` جهت استناد و ممیزی ذخیره شده‌اند:
- `backend-tests.log`: لاگ کامل اجرای ۴۷ تست Pytest با کد خروج ۰.
- `frontend-tests.log`: لاگ کامل اجرای ۸۱۷ تست Vitest در ۱۱۱ فایل با کد خروج ۰.
- `typecheck-lint.log`: لاگ اعتبارسنجی بدون خطای TypeScript و ESLint.
- `next-build.log`: لاگ بیلد کامل پروداکشن Next.js.
- `playwright.log`: لاگ اجرای ۵ آزمون مرورگر واقعی Playwright با کد خروج ۰.

---

## ۸. محدودیت‌های شناخته‌شده و تصمیمات معوق (Deferred Decisions)

1. **انیمیشن‌های سه‌بعدی پیشرفته WebGL/Three.js:**
   - در این فاز طبق معماری مصوب، رندرینگ به صورت SVG سبک، واکنش‌گرا و سریع بدون تحمیل سنگینی فریم‌ورک‌های سه‌بعدی سنگین بر مرورگر کاربران پیاده‌سازی شد. ارتقا به Three.js کامل برای فازهای بعدی بررسی خواهد شد.
2. **آپلود مستقیم فایل‌های SVG/تصویر توسط ادمین در پنل:**
   - فیلد `icon` در مدل پایگاه داده تعبیه شده و به صورت نام/شناسه آیکون کار می‌کند. فرم اختصاصی آپلود و پیش‌نمایش تصویر وکتور در پنل ادمین می‌تواند در به‌روزرسانی‌های تکمیلی غنی‌تر شود.
3. **قابلیت‌های گیمیفیکیشن، کارت‌های انرژی (Energy Cards)، درگاه ثبت‌نام و ادغام با Odoo:**
   - طبق الزامات صریح راهنمای فاز، این موارد کاملاً خارج از اسکوپ فاز ۱۵ حفظ شدند و هیچ مداخله‌ای در آن‌ها صورت نگرفت.

---

## ۹. تاییدیه رعایت خطوط قرمز گیت

- هیچ کامیت یا پوش گیت انجام نگرفته است.
- تمام تغییرات قبلی مخزن با دقت کامل حفظ شده‌اند.
- نام برند در تمامی صفحات و خروجی‌ها منحصراً **`AbarEnergy`** درج شده است.
- کار در چارچوب فاز ۱۵ خاتمه یافته و فاز ۱۶ آغاز نشده است.
