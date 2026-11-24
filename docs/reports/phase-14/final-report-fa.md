# گزارش جامع پایانی فاز ۱۴ — پایگاه داده محاسبات، کاتالوگ مصرف‌کننده‌ها و زون‌های PSH
**پروژه:** AbarEnergy  
**مخزن:** `E:\Ilia Jamali\prog\abar\AbrEnergy`  
**تاریخ گزارش:** ۴ آذر ۱۴۰۵ (2026-11-24)  
**وضعیت:** موفقیت ۱۰۰٪ (Completed & Verified)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۴، زیرساخت و فونداسیون داده‌ای نسل نوین ماشین حساب خورشیدی برای برند **AbarEnergy** با تمرکز بر دو رکن اصلی پیاده‌سازی و نهایی شد:

1. **کاتالوگ جامع و پویای مصرف‌کننده‌های برقی با مدیریت ادمین:** حذف تمام وابستگی‌ها به آرایه‌های هاردکد شده فرانت‌اند، طراحی مدل‌های داده‌ای نرمال برای دسته‌ها، مصرف‌کننده‌ها و گونه‌ها (Variants)، اعمال اعتبارسنجی‌های سخت‌گیرانه مهندسی، و ایجاد رابط کاربری مدرن در پنل مدیریت ادمین.
2. **پایگاه داده جغرافیایی ۱،۱۲۳ شهر ایران و زون‌بندی تابش خورشیدی (PSH):** ممیزی دقیق فایل اکسل مرجع `Iran-Cities - PSH.xlsx`، ایمپورت اتومیک و کاملاً تکرارپذیر تمامی ۱،۱۲۳ شهر و ۳۱ استان بدون حتی یک فیلد نامعتبر یا گم‌شده، طراحی مدل زون‌های تابشی و ابزارهای تخصیص گروهی و انفرادی ادمین.
3. **حفظ کامل روابط مصوب محاسباتی و سازگاری عقبرو:** هیچ‌گونه تغییر، دستکاری یا ابداعی در فرمول‌های تایید شده قبلی (`P = E / (PSH × 0.76)` و `B = (1.25 × E × D) / V` و ولتاژ باتری‌های لیتیوم ۴۸ ولت و لید-اسید ۱۲ ولت) ایجاد نشد و ماشین حساب عمومی فعلی همچنان با حفظ پایداری ۱۰۰٪ کار می‌کند.
4. **رعایت خطوط قرمز و محدوده فاز:** پیاده‌سازی بصری ایزومتریک، گیمیفیکیشن، کارت‌های انرژی، تغییرات ثبت‌نام یا فرمول‌های جدید طبق دستور در این فاز انجام نگرفت و هیچ کامیتی در گیت ثبت نشد.

---

## ۲. سیاهه‌نامه فایل‌های تغییریافته و ایجادشده (File Inventory)

### بک‌اند (Django / Python 3.14 / PostgreSQL):
1. `AbrEnergy/apps/calculator/models.py`:
   - افزوده شدن مدل‌های: `ApplianceCategory`, `Appliance`, `ApplianceVariant`, `SolarZone`, `Province`, `City`.
2. `AbrEnergy/apps/calculator/migrations/0004_appliancecategory_province_solarzone_and_more.py`:
   - مایگریشن ساختار جداول پایگاه داده.
3. `AbrEnergy/apps/calculator/admin.py`:
   - ثبت مدل‌ها در جنگو ادمین با ستون‌های سفارشی، فیلترها و جستجو.
4. `AbrEnergy/apps/calculator/city_import_service.py`:
   - سرویس ترنزکشنال و تکرارپذیر ایمپورت اکسل شهرهای ایران با متدهای تطبیق و گزارش‌دهی.
5. `AbrEnergy/apps/calculator/management/commands/import_iran_cities.py`:
   - دستور خط فرمان برای اجرای ایمپورت پایگاه داده شهرها.
6. `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py`:
   - دستور خط فرمان برای سیدینگ اولیه زون‌های مقدماتی و دسته‌ها و گونه‌های لوازم برقی.
7. `AbrEnergy/apps/calculator/api/v1/serializers/catalog.py`:
   - سریالایزرهای کامل کاتالوگ، گونه‌ها، استان‌ها، شهرها، زون‌ها و اعتبارسنجی فارسی توان و ساعات.
8. `AbrEnergy/apps/calculator/api/v1/views/catalog.py`:
   - کنترلرهای API برای ادمین (CRUD، تغییر وضعیت فعال، مدیریت گونه‌ها، تخصیص دسته‌جمعی زون، تریگر ایمپورت) و اندپوینت‌های عمومی کاتالوگ.
9. `AbrEnergy/apps/calculator/api/v1/urls/__init__.py`:
   - رجیستر کردن مسیرهای API کاتالوگ در سامانه مسیریابی.
10. `AbrEnergy/apps/calculator/tests/test_phase14_foundation.py`:
    - مجموعه آزمون‌های کامل بک‌اند شامل CRUD، اعتبارسنجی توان و ساعت، مدیریت گونه‌ها، تخصیص زون، RBAC و سازگاری API.

### فرانت‌اند (Next.js 15 / TypeScript / React 19):
1. `abr-energy-frontend/src/api/calculator.ts`:
   - تایپ‌های TypeScript و سرویس فراخوانی کلاینت API برای کاتالوگ و زون‌بندی.
2. `abr-energy-frontend/src/api/index.ts`:
   - اکسپورت متمرکز سرویس‌های کاتالوگ و زون‌بندی.
3. `abr-energy-frontend/src/config/navigation.ts`:
   - ثبت لینک‌های ناوبری ادمین برای کاتالوگ مصرف‌کننده‌ها (`/admin/appliances`) و زون‌های تابش (`/admin/zones`).
4. `abr-energy-frontend/src/app/[locale]/admin/layout.tsx`:
   - ثبت آیکون‌ها و اتصال آیتم‌های ناوبری سایدبار پنل ادمین.
5. `abr-energy-frontend/src/lib/admin-permissions.ts`:
   - تعریف گیت‌های دسترسی RBAC برای کاتالوگ ماشین حساب (`canManageCalculatorCatalog`, `canManageZoning`).
6. `abr-energy-frontend/src/locales/fa.json`, `en.json`, `ar.json`:
   - ترجمه‌های سه‌زبانه برای ماژول‌های جدید ماشین حساب و منوهای ادمین.
7. `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx`:
   - رابط کاربری جامع مدیریت مصرف‌کننده‌های برقی، جستجو، فیلترها، نشانگر completeness، مدیریت گونه‌ها، ایجاد و ویرایش مودال.
8. `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`:
   - رابط کاربری سه‌تب مدیریت شهرهای ایران (جستجو و فیلتر ۱،۱۲۳ شهر و تخصیص گروهی زون)، مدیریت زون‌های تابش خورشیدی و پالت رنگی، و تب ابزار ایمپورت و همگام‌سازی اکسل.
9. `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`:
   - تجهیز ماشین حساب عمومی به فیلد انتخاب مستند استان/شهر ایران و PSH اتوماتیک، بدون شکستن فرمول‌ها و حفظ رفتار سابق.
10. `abr-energy-frontend/src/__tests__/admin/appliances-crud.test.tsx`:
    - آزمون‌های Vitest کامپوننت مدیریت مصرف‌کننده‌ها.
11. `abr-energy-frontend/src/__tests__/admin/zones-crud.test.tsx`:
    - آزمون‌های Vitest کامپوننت مدیریت شهرها و زون‌ها.
12. `abr-energy-frontend/e2e/phase-14-capture-evidence.spec.ts`:
    - سناریوهای آزمون انتها به انتها و ثبت شواهد تصویری با Playwright.

---

## ۳. آمار داده‌های ایمپورت‌شده در پایگاه داده

| موجودیت (Entity) | تعداد رکوردها | وضعیت سلامت داده‌ها |
| :--- | :--- | :--- |
| **شهرهای ایران (Cities)** | ۱،۱۲۳ رکورد | ۱۰۰٪ معتبر — بدون ردیف ناقص یا تکراری |
| **استان‌های کشور (Provinces)** | ۳۱ استان | کامل مطابق تقسیمات کشوری |
| **زون‌های تابش خورشیدی (Solar Zones)** | ۴ زون اولیه | ایجاد شده مطابق مرجع دست‌نویس با PSH و کد رنگی |
| **دسته‌بندی‌های لوازم برقی (Categories)** | ۷ دسته اصلی | روشنایی، سرمایشی، گرمایشی، برودتی، صوتی‌تصویری، پمپ، لوازم خانگی |
| **مصرف‌کننده‌های برقی پایه (Appliances)** | ۹ دستگاه مرجع | لامپ، یخچال، تلویزیون، پمپ، کولر آبی، اسپلیت، رایانه و ... |
| **گونه‌های مصرف‌کننده (Variants)** | ۱۶ گونه معتبر | لامپ‌های ۱۵، ۴۰، ۶۰، ۱۰۰ وات؛ اسپلیت‌های ۹، ۱۲، ۱۸، ۲۴ هزار و ... |

---

## ۴. نتایج آزمون‌ها و اعتبارسنجی‌ها (Test Verification Summary)

| حوزه آزمون | ابزار تست | تعداد تست‌ها | نتیجه و کد خروجی |
| :--- | :--- | :--- | :--- |
| **بک‌اند جنگو (Pytest)** | pytest 8.4.2 | ۴۰ از ۴۰ آزمون | **PASS (Exit Code: 0)** |
| **فرانت‌اند (Vitest)** | vitest 3.2.7 | ۸۱۱ از ۸۱۱ آزمون در ۱۱۰ فایل | **PASS (Exit Code: 0)** |
| **بررسی انواع تایپ‌اسکریپت** | `tsc --noEmit` | کل مخزن فرانت‌اند | **PASS (0 Errors, Exit Code: 0)** |
| **لینتر پروژه (ESLint)** | `eslint` | کل مخزن فرانت‌اند | **PASS (0 Errors, Exit Code: 0)** |
| **بیلد پروداکشن نکست** | `next build` | کل روت‌ها و صفحات استاتیک/داینامیک | **PASS (Exit Code: 0)** |
| **شواهد تصویری و E2E** | Playwright 1.65.0 | ۶ سناریوی تصویری کامل | **PASS (Exit Code: 0)** |

---

## ۵. شواهد تصویری و لاگ‌های خام (Evidence Inventory)

فایل‌های مستندات و شواهد در مسیرهای زیر ذخیره شده و موجودیت فیزیکی آن‌ها تایید گردید:

* لاگ آزمون‌های بک‌اند: [backend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/backend-tests.log)
* لاگ آزمون‌های فرانت‌اند: [frontend-tests.log](file:///E:/Ilia Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/frontend-tests.log)
* لاگ ایمپورت تکرارپذیر شهرهای ایران: [city-import-summary.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/city-import-summary.log)
* تصویر پنل ادمین کاتالوگ مصرف‌کننده‌ها: [admin-appliances-catalog.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/admin-appliances-catalog.png)
* تصویر پنل ادمین فهرست ۱،۱۲۳ شهر ایران: [admin-zones-cities.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/admin-zones-cities.png)
* تصویر پنل ادمین تنظیمات زون‌های تابش و پالت رنگی: [admin-zones-config.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/admin-zones-config.png)
* تصویر پنل ادمین ابزار ایمپورت و همگام‌سازی اکسل: [admin-zones-import-tool.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/admin-zones-import-tool.png)
* تصویر ماشین حساب عمومی با انتخاب شهر و PSH: [public-calculator-phase14.png](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-14/evidence/public-calculator-phase14.png)

---

## ۶. تصمیمات باز و نیازمند تایید کارفرما (Unresolved Owner Decisions)

1. **قاعده قطعی مرزبندی زون‌ها به شهرها:**
   - فایل اکسل فاقد ستون زون‌بندی است و در دست‌نویس مرجع نیز زون شهرها مشخص نشده است.
   - پیشنهاد فنی: تایید استفاده از بازه‌بندی عددی بر مبنای PSH اعشاری دقیق هر شهر (با قابلیت ویرایش دستی توسط ادمین در پنل ساخته شده).
2. **یکسان بودن عدد PSH در زون‌های ۳ و ۴ دست‌نویس (مقدار ۶.۵):**
   - تعیین تفاوت اقلیمی یا تصحیح مقدار PSH برای یکی از این دو زون.
3. **تصاویر تجهیزات برای شماتیک ایزومتریک فاز بعدی:**
   - مدل داده و فیلد آپلود تصویر تجهیزات آماده است؛ تصاویر گرافیکی وکتور ایزومتریک باید توسط تیم دیزاین جهت بارگذاری در کاتالوگ آماده گردند.

---

## ۷. نتیجه‌گیری و وضعیت گیت

فاز ۱۴ با موفقیت کامل و رعایت دقیق خط‌مشی‌های پروژه به اتمام رسید. تغییرات در مخزن محلی ذخیره شده، هیچ کامیتی در گیت ثبت نشده و فاز ۱۵ آغاز نخواهد شد تا تاییدیه کارفرما دریافت گردد.
