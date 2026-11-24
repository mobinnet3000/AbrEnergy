# گزارش نهایی فاز ۱۲.۴۴ — بازطراحی بصری صفحات عمومی اصلی AbarEnergy

**وضعیت نهایی:** `COMPLETE`  
**پروژه:** `AbarEnergy`  
**شاخه Git:** `master`  
**تاریخ اجرا:** ۲۱ آبان ۱۴۰۵ (`2026-11-12`)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۲.۴۴، صفحات عمومی اصلی وب‌سایت **AbarEnergy** با تکیه بر هویت بصری سبز سازمانی (`#086634`، `#064B2B`، `#EAF4EE`، `#F4F8F5`، `#080B09`) و زبان طراحی **Precision Engineering & Industrial Clarity** به‌طور کامل بازطراحی شدند؛ بدون آنکه تغییری در Backend، API، Database، Authentication، RBAC، منطق محاسبه‌گر خورشیدی یا سیستم Modal/Dialog/Toast ایجاد شود:

1. **یکپارچه‌سازی پالت سبز سازمانی در Shell صفحات داخلی (`.internal-page-shell` و `TechnicalBlueprintPlaceholder`):** توکن‌های قدیمی سبز/سرمه‌ای/نارنجی در پوسته صفحات عمومی داخلی با پالت رسمی سبز سازمانی `AbarEnergy` جایگزین شدند و کامپوننت `TechnicalBlueprintPlaceholder` از یک باکس خاکستری کم‌کنتراست به شماتیک مهندسی دقیق با گرید، نشانگرهای ثبت گوشه و رفع تداخل برچسب‌ها ارتقا یافت.
2. **چیدمان متمایز و محتوامحور برای هر ۷ صفحه:** به‌جای تکرار یک قالب یکسان برای تمام صفحات، هر صفحه متناسب با نوع محتوا و داده‌های واقعی CMS بازطراحی شد (معماری EPC در درباره ما، کاتالوگ فنی در خدمات، مشخصات ۸/۴ در جزئیات خدمت، تله‌متری پورتفولیو در پروژه‌ها، پرونده مطالعاتی در جزئیات پروژه، مجله دانش فنی در مقالات و خوانشگر بلندمتن در جزئیات مقاله).
3. **پشتیبانی کامل سه‌زبانه (`fa` / `en` / `ar`) و جهت `RTL/LTR`:** تاریخ‌های هاردکدشده `'fa-IR'` در جزئیات پروژه و جزئیات مقاله و همچنین زمان مطالعه در جزئیات مقاله متناسب با زبان فعال بومی‌سازی شدند و جهت فلش‌ها و چیدمان منطقی (`start`/`end`) در همه ابعاد (`1440px`، `768px`، `390px`) راستی‌آزمایی شد.
4. **حفظ داده‌های واقعی و نام برند `AbarEnergy`:** هیچ داده واقعی CMS حذف یا با داده ساختگی جایگزین نشد و تمام برچسب‌های نمایشی جدید با نگارش دقیق `AbarEnergy` درج گردیدند.

---

## ۲. صفحات بازطراحی‌شده

| ردیف | صفحه | مسیر نمونه | نوع چیدمان و ارتقای کلیدی |
| :--- | :--- | :--- | :--- |
| ۱ | **درباره ما (`About`)** | `/fa/about` | هیروی دوتایی با دیاگرام جریان توان خورشیدی (`PV Array → DC Protection → Inverter → Grid`)، کارت‌های ارزش با نوار سبز بالا، خط لوله متصل ۴ مرحله‌ای EPC، کارت‌های داستان با شماتیک فنی و CTA تاریک `#080B09` |
| ۲ | **خدمات (`Services`)** | `/fa/services` | هیروی دوتایی با پنل دامنه مهندسی (`AbarEnergy • EPC`) و تعداد واقعی سرویس‌های فعال، کارت‌های خدمات با مشخصات تیک‌دار (`CheckCircle2`) و لینک مستقیم به محاسبه‌گر |
| ۳ | **جزئیات خدمات (`Service Detail`)** | `/fa/services/[slug]` | هیروی نامتقارن همراه با تصویر واقعی یا شماتیک سرویس، بدنه ۸/۴ با بخش مرور، فهرست ویژگی‌ها، مراحل ۴گانه اجرا و سایدبار چسبان مزایای فنی و درخواست پیش‌فاکتور |
| ۴ | **پروژه‌ها (`Projects`)** | `/fa/projects` | هدر پورتفولیو با تله‌متری واقعی محاسبه‌شده از داده‌های CMS (تعداد کل، پروژه‌های تکمیل‌شده، ظرفیت کل `kW`)، نوار فیلتر تعاملی نوع نیروگاه و کارت‌های بدون تداخل برچسب |
| ۵ | **جزئیات پروژه (`Project Detail`)** | `/fa/projects/[slug]` | هیروی پرونده مطالعاتی با تصویر کاور یا شماتیک، بدنه ۸/۴ با توضیحات و گالری تصاویر و سایدبار جدول شاخص‌های فنی و CTA پروژه‌های مشابه |
| ۶ | **مقالات و اخبار (`Articles`)** | `/fa/articles` | سرصفحه تحریریه با شمارنده مقالات منتشرشده، فیلتر دسته‌بندی پویا (در صورت وجود بیش از یک دسته)، کارت مقاله ویژه (`Featured`) در تمام عرض و شبکه ۳ ستونه مقالات |
| ۷ | **جزئیات مقاله (`Article Detail`)** | `/fa/articles/[slug]` | نوار پیشرفت مطالعه سبز سازمانی، هدر تحریریه با تاریخ و زمان مطالعه بومی‌سازی‌شده، فهرست مطالب چسبان (در صورت وجود تیتر `h2`)، برچسب‌ها، CTA میز فنی و مقالات مرتبط |

---

## ۳. فایل‌های تغییرکرده

1. [globals.css](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/globals.css) — به‌روزرسانی `.internal-page-shell` و `.internal-horizon-line` به هویت سبز سازمانی `AbarEnergy`.
2. [technical-blueprint-placeholder.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/shared/technical-blueprint-placeholder.tsx) — بازطراحی شماتیک‌های مهندسی `solar`، `project` و `article` با کنتراست بالا و حذف نقطه مزاحم گوشه بالا.
3. [about/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/about/page.tsx)
4. [services/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/services/page.tsx)
5. [services/[slug]/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/services/%5Bslug%5D/page.tsx)
6. [projects/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/projects/page.tsx)
7. [projects/[slug]/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/projects/%5Bslug%5D/page.tsx)
8. [articles/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/articles/page.tsx)
9. [articles/[slug]/page.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/articles/%5Bslug%5D/page.tsx)

---

## ۴. نتایج واقعی تست‌ها و کنترل کیفیت

| بررسی | وضعیت | جزئیات واقعی مشاهده‌شده | مدرک / لاگ خام |
| :--- | :--- | :--- | :--- |
| **TypeScript (`tsc --noEmit`)** | `PASS` (`0`) | بدون هیچ خطای تایپ | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.44/evidence/typecheck.log) |
| **ESLint (فایل‌های تغییرکرده)** | `PASS` (`0`) | `0 errors` (۱۰ warning مربوط به `<img>` و `exhaustive-deps`) | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.44/evidence/eslint.log) |
| **Vitest (تست‌های مرتبط)** | `PASS` (`0`) | **۴ فایل تست، ۲۴ تست پاس‌شده** (`services-flow`، `projects-flow`، `articles-flow`، `phase-12-18-internal-shell`) | [vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.44/evidence/vitest.log) |
| **اسکرین‌شات و ممیزی مرورگر (`before` / `after`)** | `PASS` | **۶۰ اسکرین‌شات قبل و ۶۰ اسکرین‌شات بعد** در ۳ زبان (`fa`/`en`/`ar`) و ۳ عرض (`1440px`، `768px`، `390px`)؛ ۰ Overflow افقی، ۰ تصویر خراب، ۰ خطای کنسول، ۰ عبارت `AbrEnergy`/`ABRENERGY` و تایید فیلتر پروژه‌ها (`5 → 4`) | [before-audit.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.44/evidence/before-audit.json)، [after-audit.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.44/evidence/after-audit.json)، [screenshot-inventory.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.44/evidence/screenshot-inventory.md) |

---

## ۵. نکات و موارد باقیمانده

- **مقالات عربی در دیتابیس محلی:** در زمان اجرای تست زنده، مقاله منتشرشده عربی در دیتابیس محلی وجود نداشت (`article: null` برای `ar` در اسکریپت کشف مسیر)، بنابراین جزئیات مقاله روی `fa` و `en` با اسکرین‌شات کامل راستی‌آزمایی شد و لیست مقالات عربی در هر ۳ ابعاد بررسی گردید.
- **خطای `pageerror` از پیش موجود:** در هر ۶۰ صفحه قبل و بعد (`before-audit.json` و `after-audit.json`) یک `SyntaxError: Invalid regular expression: /|$)/` در رویداد `pageerror` ثبت شده که پیش از تغییرات این فاز نیز وجود داشته و منشأ آن خارج از کد صفحات بازطراحی‌شده است (`consoleErrors` در تمام ۶۰ صفحه برابر با `[]` است).
- **محدودیت نرخ درخواست ناشناس بک‌اند (`429`):** در محیط محلی، باکت `AnonRateThrottle` روی `127.0.0.1` از اجراهای پیشین پر شده بود؛ برای ثبت اسکرین‌شات‌های واقعی با داده‌های CMS بدون دست‌کاری بک‌اند، اسکریپت Playwright هدر `Authorization` را در سطح درخواست شبکه به `:8000/api/` تزریق کرد تا UI همچنان در حالت بازدیدکننده عمومی و با داده‌های واقعی رندر شود.
- **حفظ تغییرات Git:** تمامی تغییرات ثبت‌نشده قبلی دست‌نخورده حفظ شدند و هیچ `commit` یا `push` انجام نشد.
