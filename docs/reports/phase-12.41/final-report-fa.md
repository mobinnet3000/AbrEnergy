# گزارش نهایی فاز ۱۲.۴۱ — تحول داشبورد سازمانی و بصری‌سازی داده‌ها (AbrEnergy)

**وضعیت نهایی:** `COMPLETE`  
**پروژه:** ابر انرژی (`AbrEnergy`)  
**شاخه Git:** `master`  
**تاریخ اجرا:** ۲۱ آبان ۱۴۰۵ (`2026-11-12`)

---

## ۱. خلاصه اجرایی

در فاز ۱۲.۴۱، تجربه کاربری و معماری اطلاعات دو محیط **پنل مدیریت** (`/[locale]/admin`) و **داشبورد مشتری** (`/[locale]/dashboard`) با تداوم زبان طراحی **Precision Engineering & Industrial Clarity** (فازهای ۱۲.۳۹ و ۱۲.۴۰) به‌صورت کامل بازطراحی و ارتقا یافت.  
تمرکز اصلی این فاز بر **بصری‌سازی واقعی داده‌ها (Data Visualization)** با کتابخانه `recharts` (نسخه `3.10.0` نصب‌شده در پروژه)، شفافیت کامل در استفاده انحصاری از **داده‌های واقعی بک‌اند بدون هیچ‌گونه داده ساختگی**، ارتقای پوسته و ناوبری جمع‌شونده، بهبود جداول داده (`DataTable` و `Table`) در RTL/LTR، و راستی‌آزمایی واقعی در مرورگر در ابعاد دسکتاپ (`1440px`)، تبلت (`768px`) و موبایل (`390px`) بود.

---

## ۲. وضعیت اولیه Git

- **شاخه فعال:** `master`
- **آخرین کامیت قبل از فاز:** `161bec0 chore(branding): finalize brand favicon icons and remove next placeholders`
- **تغییرات از پیش موجود:** تغییرات قبلی کاربر در فایل‌های بک‌اند و فرانت‌اند به‌طور کامل حفظ شدند و هیچ دستور مخرب (`reset`, `clean`, `checkout --`)، `commit` یا `push` اجرا نشد.
- **شواهد خام:** [git-status.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/git-status.txt) و [git-diff-summary.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/git-diff-summary.txt)

---

## ۳. محدوده فاز

- بازطراحی پوسته و سایدبار پنل مدیریت با قابلیت جمع‌شدن (Collapse/Expand) و Breadcrumb پویا
- بازطراحی کامل صفحه داشبورد مدیریت با کارت‌های KPI جدید و ۴ کامپوننت نموداری مبتنی بر داده‌های واقعی `/api/v1/admin/dashboard/overview/`
- بهبود تجربه جداول داده (`Table` و `DataTable`) با پشتیبانی کامل RTL/LTR
- افزودن نوار ناوبری چسبان بخش‌ها در استودیو صفحه اصلی (`/admin/content/homepage`) بدون حذف هیچ فیلد
- بازطراحی کامل پوسته و صفحات داشبورد مشتری (`/dashboard`, `/dashboard/calculations`, `/dashboard/profile`, `/dashboard/notifications`) با نمودارهای واقعی تاریخچه محاسبات
- حفظ کامل RBAC، امنیت، قوانین دسترسی و موتور محاسبه‌گر خورشیدی (`PENDING CLIENT INPUT`)

---

## ۴. معماری داشبورد قبلی

در وضعیت قبلی:
- کتابخانه `recharts` در `package.json` نصب بود اما در هیچ کامپوننتی استفاده نمی‌شد.
- داشبورد مدیریت تنها از کارت‌های ساده متنی و نوارهای پیشرفت CSS (`StatusBreakdown`) تشکیل شده بود.
- داشبورد مشتری فاقد نمای تحلیلی، نمودار مصرف/بازگشت سرمایه، مودال جزئیات محاسبه و لینک مستقیم نمای کلی در سایدبار بود.
- کامپوننت پایه `TableHead` از `text-left` و `DataTable` از برچسب‌های انگلیسی هاردکد و `left-3` استفاده می‌کردند.

---

## ۵. طراحی جدید داشبورد مدیریت

داشبورد مدیریت (`abr-energy-frontend/src/app/[locale]/admin/page.tsx`) با حفظ کامل قراردادهای درخواست API (تنها ۴ درخواست در بارگذاری سرد: ۱ تجمیعی `/admin/dashboard/overview/` + ۳ لیست اخیر محصولات، مقالات و خدمات) به ۶ لایه ساختاریافته تقسیم شد:
1. **سربرگ شخصی‌سازی‌شده:** خوش‌آمدگویی با نام کاربر و نمایش زمان واقعی آخرین بروزرسانی (`generated_at`)
2. **نوار اقدامات سریع (Quick Actions):** فیلترشده بر اساس سطح دسترسی (RBAC)
3. **نوار شاخص‌های کلیدی (KPI Strip):** ۵ کارت `KpiCard` برای محصولات، دسته‌بندی‌ها، مقالات، خدمات و پروژه‌ها با آیکون، شمارنده‌های `font-mono tabular-nums` و لینک مستقیم
4. **بخش تحلیل و آمار پلتفرم:** چیدمان ۱۲ ستونی شامل نمودار اصلی ترکیب موجودی (`ContentInventoryChart`) و دو نمودار دونات وضعیت انتشار محصولات و مقالات (`StatusDonutChart`)
5. **بخش کیفیت محتوا و رسانه:** نمودار سلامت متادیتا (`ContentHealthChart`) و نمودار دارایی‌های رسانه (`MediaInventoryChart`) در کنار کارت‌های قابل کلیک
6. **بخش نیازمند توجه و موارد اخیر:** کارت‌های هشدار با لینک مستقیم فیلترشده + لیست آخرین محصولات، مقالات و خدمات

---

## ۶. طراحی جدید نمودارها و Data Visualization

تمام نمودارها در مسیر `abr-energy-frontend/src/components/dashboard/charts/` با پالت تاییدشده (`#065F46` سبز مهندسی، `#0F172A` سرمه‌ای فنی، `#D97706` کهربایی، `#64748B` خاکستری خنثی) ساخته شدند:
- `ChartCard.tsx`: قاب یکپارچه نمودار با اسکلت بارگذاری، وضعیت خطا با دکمه تلاش مجدد و Empty State صادقانه
- `ChartTooltip.tsx`: تولتیپ سفارشی با پشتیبانی RTL/LTR و فرمت عددی محلی‌سازی‌شده
- `ContentInventoryChart.tsx`: نمودار ستونی انباشته (Stacked Bar) با قابلیت **روشن/خاموش کردن تعاملی سری‌ها (Legend Toggling)**
- `StatusDonutChart.tsx`: نمودار دونات با برچسب مجموع مرکزی و درصد هر وضعیت
- `ContentHealthChart.tsx`: نمودار میله‌ای افقی برای مقایسه موارد تکمیل‌شده در برابر موارد فاقد تصویر/سند/سئو/کاور
- `MediaInventoryChart.tsx`: نمودار میله‌ای موجودی فایل‌های رسانه، گالری و اسناد فنی
- `CustomerCalculationsChart.tsx`: نمودار مساحتی (Area Chart) برای روند مصرف روزانه (`kWh`) و دوره بازگشت سرمایه (`roi_years`) در محاسبات مشتری

---

## ۷. KPIها و منابع داده واقعی آنها

هیچ عدد ساختگی، رشد درصدی جعلی یا سری زمانی تخیلی ایجاد نشده است. مستند کامل منابع داده در [chart-data-sources.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/chart-data-sources.md) ذخیره شده است.  
- تمام شاخص‌های مدیریتی از `GET /api/v1/admin/dashboard/overview/` و لیست‌های اخیر استخراج می‌شوند.
- تمام شاخص‌های مشتری از `GET /api/v1/calculator/history/` و `GET /api/v1/notifications/unread-count/` استخراج می‌شوند.

---

## ۸. طراحی Sidebar و Navigation

- **سایدبار مدیریت (`admin/layout.tsx`):** پشتیبانی از حالت جمع‌شونده در دسکتاپ (`w-64` / `w-[72px]`)، منوی کشویی موبایل، گروه‌بندی بخش‌ها بر اساس `adminNavSections` و RBAC، نشانگر مسیر فعال (`border-s-2 border-primary`)، شمارنده اعلان‌های خوانده‌نشده، کارت پروفایل کاربر در فوتر سایدبار و Breadcrumb پویا در نوار بالا.
- **سایدبار مشتری (`dashboard/layout.tsx`):** افزودن مسیر نمای کلی (`/dashboard`)، نشانگر اعلان‌های خوانده‌نشده، دکمه فراخوان محاسبه‌گر خورشیدی، کارت پروفایل و Breadcrumb پویا.

---

## ۹. تغییرات DataTableها

- در `src/components/ui/table.tsx`: اصلاح `text-left` به `text-start` برای تراز صحیح سرستون‌ها در RTL و ارتقای حاشیه و تایپوگرافی سرجدول (`TableHeader`, `TableHead`, `TableCell`).
- در `src/components/shared/data-table.tsx`: اصلاح `left-3` / `pl-9` به `start-3` / `ps-9`، محلی‌سازی متن جستجو، حالت خالی و صفحه‌بندی (`common.search_placeholder`, `common.no_data_found`, `common.page_of`)، و چرخش خودکار آیکون‌های صفحه‌بندی در RTL (`rtl:rotate-180`).

---

## ۱۰. تغییرات صفحات مدیریت

- صفحه `/admin/content/homepage` به نوار ناوبری چسبان (`sticky top-14`) برای پرش سریع بین ۱۰ بخش استودیو صفحه اصلی مجهز شد بدون آنکه هیچ فیلد ویرایشی یا منطق ذخیره‌سازی تغییر کند.
- سایر صفحات مدیریت از بهبودهای پوسته، Breadcrumb، `PageHeader` و `Table` بهره‌مند شدند.

---

## ۱۱. طراحی جدید داشبورد مشتری

صفحه `/[locale]/dashboard` به یک پرتال اختصاصی مشتری تبدیل شد:
- خوش‌آمدگویی شخصی‌سازی‌شده با دکمه مستقیم «محاسبه جدید خورشیدی»
- ۴ کارت KPI واقعی: تعداد محاسبات ذخیره‌شده، میانگین مصرف روزانه، میانگین دوره بازگشت سرمایه و اعلان‌های خوانده‌نشده
- نمودار روند مصرف و ROI (`CustomerCalculationsChart`) + دونات توزیع نوع سیستم‌ها (`StatusDonutChart`)
- لیست محاسبات اخیر، خلاصه حساب کاربری و پیش‌نمایش اعلان‌ها
- صفحات `/dashboard/profile` و `/dashboard/notifications` با فرم دو‌ستونه، فید اعلان‌ها و پیام‌های خطا/موفقیت محلی‌سازی‌شده بازطراحی شدند.

---

## ۱۲. تاریخچه محاسبات مشتری

در صفحه `/[locale]/dashboard/calculations`:
- هیچ تغییری در موتور محاسبه‌گر خورشیدی (`PENDING CLIENT INPUT`) یا مقادیر ذخیره‌شده داده نشد.
- رشته‌های `Decimal` دریافتی از Django در نمودار به‌درستی به عدد تبدیل شدند تا تمام رکوردهای واقعی رسم شوند.
- نمای جدول دسکتاپ + نمای کارتی موبایل (`md:hidden`) برای حذف اسکرول افقی و مودال «جزئیات محاسبه» پیاده‌سازی شد.

---

## ۱۳. RTL/LTR

- بررسی خودکار `dir="rtl"` در `/fa` و `dir="ltr"` در `/en` در تمام صفحات مدیریت و مشتری
- حفظ جهت محورها و مقادیر عددی نمودارها و اعمال `reversed={isRTL}` برای محور افقی دسته‌ها
- ترجمه کامل تمام کلیدهای جدید در `fa.json`، `en.json` و `ar.json` بدون هیچ کلید خام ترجمه

---

## ۱۴. Responsive QA

تست و ثبت تصویر در سه عرض استاندارد:
- **دسکتاپ (`1440px`):** سایدبار کامل/جمع‌شونده، گرید تحلیلی ۱۲ ستونی و جداول خوانا
- **تبلت (`768px`):** منوی کشویی و بازچینی گرید KPI
- **موبایل (`390px`):** منوی کشویی، پشته شدن کارت‌ها، نمایش کارتی جدول محاسبات و عدم وجود سرریز افقی (`scrollWidth <= innerWidth`)

---

## ۱۵. حفظ RBAC و امنیت

- تمام تست‌های `phase-12-37-rbac-consistency.test.tsx` (۵ تست) و `dashboard-hub.test.tsx` (۲۵ تست) بدون کاهش یا حذف هیچ Assertion با موفقیت پاس شدند.
- دسترسی نقش‌ها در سایدبار و اقدامات سریع دست‌نخورده باقی ماند.

---

## ۱۶. نتایج Vitest

- **فایل‌های تست:** `105 passed (105)`
- **تعداد کل تست‌ها:** `780 passed (780)` (شامل ۷ تست جدید در `phase-12-41-dashboard.test.tsx`)
- **لاگ خام:** [vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/vitest.log)

---

## ۱۷. نتایج TypeScript

- دستور `npm run typecheck` (`tsc --noEmit`) با کد خروج `0` و صفر خطا به پایان رسید.
- **لاگ خام:** [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/typecheck.log)

---

## ۱۸. نتایج ESLint

- دستور `npm run lint` با کد خروج `0` و صفر خطا به پایان رسید.
- **لاگ خام:** [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/eslint.log)

---

## ۱۹. نتایج Production Build

- دستور `npm run build` با کد خروج `0` بدون خطا بیلد تولید را ایجاد کرد.
- **لاگ خام:** [build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/build.log)

---

## ۲۰. نتایج Playwright

- مجموعه `e2e/phase-12.41-visual-qa.spec.ts` روی دیتای واقعی بک‌اند Django و بیلد تولیدی با نتیجه `3 passed` (کد خروج `0`) اجرا شد.
- **لاگ خام:** [playwright.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/playwright.log)

---

## ۲۱. مقایسه Before/After

در نتیجه بررسی اسکرین‌شات‌های واقعی:
- داشبورد مدیریت از کارت‌های ساده و نوارهای متنی به یک داشبورد تحلیلی چندلایه با ۴ نوع نمودار واقعی و سایدبار جمع‌شونده تبدیل شد.
- باگ واقعی عدم نمایش نمودار محاسبات مشتری ناشی از رشته بودن `DecimalField` در پاسخ Django و انیمیشن ناتمام دونات‌ها در حین اسکرین‌شات شناسایی، اصلاح و در اسکرین‌شات‌های نهایی تایید شدند.
- فهرست ۲۴ اسکرین‌شات ثبت‌شده در [screenshot-inventory.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.41/evidence/screenshot-inventory.txt) و پوشه `docs/reports/phase-12.41/after/` موجود است.

---

## ۲۲. فهرست کامل فایل‌های تغییرکرده و ایجادشده

- `abr-energy-frontend/locales/{fa,en,ar}.json`
- `abr-energy-frontend/src/components/dashboard/KpiCard.tsx` (جدید)
- `abr-energy-frontend/src/components/dashboard/charts/{ChartCard,ChartTooltip,ContentInventoryChart,StatusDonutChart,ContentHealthChart,MediaInventoryChart,CustomerCalculationsChart,index}.tsx` (جدید)
- `abr-energy-frontend/src/components/dashboard/phase-12-41-dashboard.test.tsx` (جدید)
- `abr-energy-frontend/src/app/[locale]/admin/layout.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/page.tsx`
- `abr-energy-frontend/src/app/[locale]/admin/content/homepage/page.tsx`
- `abr-energy-frontend/src/app/[locale]/dashboard/{layout,page}.tsx`
- `abr-energy-frontend/src/app/[locale]/dashboard/{calculations,profile,notifications}/page.tsx`
- `abr-energy-frontend/src/components/ui/table.tsx`
- `abr-energy-frontend/src/components/shared/data-table.tsx`
- `abr-energy-frontend/e2e/phase-12.41-visual-qa.spec.ts` و `e2e/playwright.phase1241.config.ts` (جدید)

---

## ۲۳. محدودیت‌ها

- بک‌اند `/api/v1/admin/dashboard/overview/` فقط آمار لحظه‌ای (Point-in-time COUNT) برمی‌گرداند و سری زمانی تاریخی برای نمودارهای روند مدیریت در دیتابیس وجود ندارد؛ از این رو هیچ روند تاریخی ساختگی اضافه نشد.
- سرور موقت QA روی پورت `3005` با `NEXT_DIST_DIR=.next-qa` و پل CORS در Playwright اجرا شد تا تداخلی با سرور قبلی پورت `3000` ایجاد نشود.

---

## ۲۴. مشکلات باقیمانده

- مورد بحرانی یا مسدودکننده‌ای در تست‌های واحد، تایپ‌چک، لینت، بیلد یا QA مرورگر باقی نمانده است.

---

## ۲۵. نتیجه نهایی

فاز ۱۲.۴۱ با وضعیت **`COMPLETE`** و تایید فیزیکی تمام شواهد، تست‌ها و اسکرین‌شات‌ها به پایان رسید.

---

## ۲۶. پیشنهاد فاز بعدی

در صورت نیاز کارفرما به تحلیل روندهای زمانی در پنل مدیریت (مانند رشد ماهانه محصولات، مقالات و استعلام‌های مشتریان)، افزودن یک اندپوینت تجمیعی سری زمانی در بک‌اند Django و اتصال آن به نمودار مساحتی داشبورد مدیریت به‌عنوان فاز بعدی پیشنهاد می‌شود.
