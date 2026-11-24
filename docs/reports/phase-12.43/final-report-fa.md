# گزارش نهایی فاز ۱۲.۴۳ — بهینه‌سازی ناوبری سراسری، هدر، فوتر و تفکیک Shellهای سایت

**وضعیت نهایی:** `COMPLETE`  
**پروژه:** `AbarEnergy`  
**شاخه Git:** `master`  
**تاریخ اجرا:** ۲۱ آبان ۱۴۰۵ (`2026-11-12`)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۲.۴۳، تمرکز به‌صورت انحصاری بر هدر عمومی، ناوبری دسکتاپ و موبایل، فوتر، تفکیک Shellهای سایت (عمومی، داشبورد مشتری، پنل مدیریت و احراز هویت) و یکسان‌سازی نام نمایشی برند به **`AbarEnergy`** قرار گرفت، بدون تغییر در مسیرها، مجوزهای دسترسی، API، پایگاه‌داده یا منطق تجاری:

1. **بازطراحی هدر عمومی و ناوبری:** هماهنگ با هویت سبز سازمانی تثبیت‌شده در فاز ۱۲.۴۲ (`#086634`، `#064B2B`، `#EAF4EE`، `#F4F8F5`، `#080B09`) در هدر، لینک‌های ناوبری دسکتاپ، پنل‌های زیرمنو، دکمه محاسبه‌گر، دکمه ورود و کشوی ناوبری موبایل.
2. **رفع مشکل واقعی واکنش‌گرایی موبایل در زبان عربی (`390px`):** در تست مرورگر واقعی مشخص شد دکمه `mobile-menu-toggle` در هدر عربی موبایل به دلیل عرض دکمه «تسجيل دخول» به بیرون از viewport رانده می‌شد؛ با فشرده‌سازی هدفمند کنترل‌های موبایل (`h-8 w-8`، `whitespace-nowrap`، تنظیم عرض لوگو در `< sm`)، تمام دکمه‌ها در `390px` بدون Overflow افقی در دسترس قرار گرفتند.
3. **بازطراحی فوتر یکپارچه:** جایگزینی پس‌زمینه سرمه‌ای قبلی با سطح سیاه فنی (`#080B09`) و نوار/هاله سبز سازمانی (`#086634`)، حفظ کامل لینک‌های واقعی، اطلاعات تماس و آدرس ساختاریافته از `useSiteSettings()` و سوئیچر زبان سه‌گانه.
4. **یکسان‌سازی نام برند به `AbarEnergy`:** لوگوتکست در `BrandLogo` برای تمام زبان‌ها (`fa`/`en`/`ar`) و برچسب‌های نمایشی رابط کاربری (`HeroSection`، `HeroShowcase`، `HomepageShowcase`) به نگارش دقیق `AbarEnergy` اصلاح شدند و موارد فنی/بک‌اند خارج از محدوده به‌طور شفاف مستند گردیدند.
5. **تفکیک کامل Shellها:** `public-shell`، `admin-shell`، `dashboard-shell` و `auth-shell` به‌صورت کامل از یکدیگر جدا هستند و هدر و فوتر عمومی در پنل مدیریت و داشبورد مشتری رندر نمی‌شوند.

---

## ۲. وضعیت Git و حفظ تغییرات قبلی

- تمامی تغییرات ثبت‌نشده قبلی کاربر در بک‌اند، فرانت‌اند و گزارش‌های پیشین دست‌نخورده حفظ شدند و هیچ `commit` یا `push` انجام نشد.
- اسناد خام: [git-status-before.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/git-status-before.txt)، [git-status-after.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/git-status-after.txt) و [git-log.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/git-log.txt).

---

## ۳. اقدامات انجام‌شده به تفکیک بخش

### ۳.۱. هدر عمومی و ناوبری (`header.tsx`، `header-nav.tsx`، `NavLink.tsx`، `shell-controls.tsx`)
- نوار باریک مهندسی بالای هدر با گرادیان سبز سازمانی (`#086634` → `#064B2B` → `#080B09`) و پس‌زمینه خوانای `bg-card/95 backdrop-blur-xl`.
- دکمه محاسبه‌گر در دسکتاپ با پالت سبز ملایم `#EAF4EE` / `#064B2B` (و حالت فعال `#086634`) هماهنگ‌سازی شد.
- لینک‌های ناوبری دسکتاپ (`NavLinkDesktop`) با `whitespace-nowrap`، رنگ فعال `#086634` و پس‌زمینه `#EAF4EE` بازطراحی شدند؛ پنل‌های زیرمنو با حاشیه `#086634/15` و `start-0` برای حفظ جهت `RTL/LTR` بدون بیرون‌زدگی تنظیم شدند.
- منوی موبایل (`MobileNav` و کشوی موبایل در `header.tsx`) با دکمه‌های فشرده و خوانا در عرض `390px` (فارسی، انگلیسی و عربی)، دکمه محاسبه‌گر سبز سازمانی و سوئیچر سه‌زبانه بازطراحی شد.

### ۳.۲. لوگو و نام برند (`brand-logo.tsx`)
- کامپوننت [brand-logo.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/brand-logo.tsx) در هر سه زبان `fa`، `en` و `ar` نام نمایشی دقیق **`AbarEnergy`** (`dir="ltr"`) را در کنار نشان رسمی برند (`/abar-energy-logo.png`) نمایش می‌دهد.

### ۳.۳. فوتر (`footer.tsx`)
- کامپوننت [footer.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/footer.tsx) با سطح `#080B09`، نوار بالایی گرادیان `#086634`، هاله ملایم سبز، ستون برند (`AbarEnergy`)، لینک‌های واقعی شرکت و خدمات، کارت آدرس و تماس مبتنی بر `useSiteSettings()` و سوئیچر سه‌زبانه بازطراحی شد.

### ۳.۴. تفکیک Shellهای سایت
- **Shell عمومی:** `data-testid="public-shell"` در [layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/layout.tsx) شامل `Header` و `Footer`.
- **Shell پنل مدیریت:** `data-testid="admin-shell"` در [layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/admin/layout.tsx) با نوار کناری و تاپ‌بار اختصاصی، کاملاً بدون `site-header` و `site-footer`.
- **Shell داشبورد مشتری:** `data-testid="dashboard-shell"` در [layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/dashboard/layout.tsx) با نوار کناری و تاپ‌بار اختصاصی، کاملاً بدون `site-header` و `site-footer`.
- **Shell احراز هویت:** `data-testid="auth-shell"` در [layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(auth)/layout.tsx) با دکمه بازگشت سازگار با `RTL/LTR`.

---

## ۴. گزارش اصلاح سراسری نام برند (`AbrEnergy` / `ABRENERGY` → `AbarEnergy`)

### ۴.۱. موارد اصلاح‌شده در رابط کاربری
1. `abr-energy-frontend/src/components/layout/brand-logo.tsx`: نمایش یکپارچه `AbarEnergy` در همه زبان‌ها.
2. `abr-energy-frontend/src/components/home/HeroSection.tsx`: نرمال‌سازی `company_name_en` (در صورتی که از CMS مقدار `AbrEnergy` بیاید) به `AbarEnergy`.
3. `abr-energy-frontend/src/components/home/HeroShowcase.tsx`: تغییر `ABRENERGY / SOLAR` به `AbarEnergy / SOLAR`.
4. `abr-energy-frontend/src/components/home/HomepageShowcase.tsx`: تغییر `ABRENERGY • PV / EPC` به `AbarEnergy • PV / EPC` (با `normal-case` برای حفظ نگارش دقیق) و `ABRENERGY • PV` به `AbarEnergy • PV`.
5. `abr-energy-frontend/src/components/layout/footer.tsx`: افزودن نشان فنی `AbarEnergy • PV / EPC` در ردیف کپی‌رایت.
6. `abr-energy-frontend/src/app/globals.css`: به‌روزرسانی کامنت هدر فایل به `AbarEnergy Design System`.

### ۴.۲. موارد باقیمانده (با دلیل حفظ‌شده)
| دسته | فایل / مسیر نمونه | دلیل عدم تغییر |
| :--- | :--- | :--- |
| **بک‌اند Django (ممنوعیت دست‌کاری Backend/DB)** | `AbrEnergy/apps/core/admin_site.py`، `AbrEnergy/templates/admin/base_site.html`، `AbrEnergy/apps/core/migrations/0001_initial.py`، `AbrEnergy/config/settings/base.py` | طبق محدودیت فاز، دست‌کاری Backend، Database و API مجاز نیست. |
| **شناسه‌های فنی، دیتابیس، ایمیل و دامنه** | `abrenv_db`، `admin@abrenv.com`، `https://abrenv.com`، `abrenergy-preview-v1`، `abrenergy:duplicate:*`، `https://abrenergy.example` | شناسه‌های فنی، کلیدهای کش/نمک رمزنگاری، ایمیل‌های seed و دامنه‌های تست که تغییر آن‌ها بدون مهاجرت می‌تواند اثر جانبی ایجاد کند. |
| **مستندات مخزن و گزارش‌های تاریخی** | `README.md`، `README.fa.md`، `README.ar.md`، `CONTRIBUTING.md`، `LICENSE`، `CHANGELOG.md`، `docs/reports/phase-12.42/*` | مستندات عمومی مخزن، مسیر پوشه ریشه (`AbrEnergy/`) و آرشیو گزارش‌های فازهای پیشین. |
| **متن فارسی/عربی «ابر انرژی» و «أبر إنيرجي» در متون توصیفی** | `locales/fa.json`، `locales/ar.json`، `src/lib/homepage.ts`، `src/lib/content-metadata.ts` | نام بومی برند در جملات فارسی/عربی (عنوان صفحات، توضیحات سئو و کپی‌رایت)، در حالی که لوگوتکست و نگارش لاتین برند در همه جا `AbarEnergy` است. |

---

## ۵. فهرست فایل‌های تغییرکرده و ایجادشده

### فایل‌های ویرایش‌شده:
1. [brand-logo.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/brand-logo.tsx)
2. [header.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/header.tsx)
3. [header-nav.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/header-nav.tsx)
4. [footer.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/footer.tsx)
5. [shell-controls.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/shell-controls.tsx)
6. [NavLink.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/shared/NavLink.tsx)
7. [(public)/layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/layout.tsx)
8. [(auth)/layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(auth)/layout.tsx)
9. [HeroSection.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/HeroSection.tsx)
10. [HeroShowcase.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/HeroShowcase.tsx)
11. [HomepageShowcase.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/HomepageShowcase.tsx)
12. [globals.css](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/globals.css)
13. [phase-12-10-cms-nav-theme.test.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/phase-12-10-cms-nav-theme.test.tsx)
14. [phase-12-2-visual-corrections.test.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/phase-12-2-visual-corrections.test.tsx)

### فایل‌های ایجادشده:
1. [phase-12-43-shell-branding.test.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/layout/phase-12-43-shell-branding.test.tsx)
2. مستندات و شواهد این فاز در `docs/reports/phase-12.43/` (`final-report-fa.md`، `evidence/*`، `before/*`، `after/*`).

---

## ۶. نتایج کنترل کیفیت و تست‌های واقعی

| بررسی | وضعیت | جزئیات واقعی مشاهده‌شده | لاگ / مدرک خام |
| :--- | :--- | :--- | :--- |
| **Vitest (هدفمند: Header/Nav/Footer/Shell/Homepage + ۲ تست تایم‌اوت‌شده)** | `PASS` (`0`) | **۱۲ فایل تست، ۹۶ تست پاس‌شده** (شامل ۷ تست جدید فاز ۱۲.۴۳) | [vitest-targeted.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/vitest-targeted.log) |
| **Vitest (اجرای کامل موازی کل مخزن)** | `PARTIAL` (`1`) | **۱۰۵ فایل از ۱۰۷ فایل (۷۹۳ از ۷۹۵ تست) پاس شدند**؛ ۲ تست در فایل‌های `media-picker-dialog.test.tsx` و `dashboard-hub.test.tsx` زیر بار موازی CPU به تایم‌اوت ۵۰۰۰ میلی‌ثانیه خوردند که در اجرای هدفمند بالا هر دو با موفقیت کامل پاس شدند (`19/19` و `25/25`). | [vitest-full.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/vitest-full.log) |
| **TypeScript (`tsc --noEmit`)** | `PASS` (`0`) | بدون خطای تایپ | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/typecheck.log) |
| **ESLint (`npm run lint`)** | `PASS` (`0`) | ۰ خطا (۵۳ هشدار از پیش موجود در سایر فایل‌ها) | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/eslint.log) |
| **Playwright Real Browser QA** | `PASS` (`0`) | ۱۱ سناریو: صفحات عمومی `fa`/`en`/`ar` در دسکتاپ (`1440×900`) و موبایل (`390×844`)، پنل مدیریت (`/fa/admin`) و داشبورد مشتری (`/fa/dashboard`) در دسکتاپ و موبایل، تست تعاملی تغییر زبان (`fa` → `en` → `ar`)، تأیید `horizontalOverflow: false` در تمام نماها و `hasPublicHeader: false` / `hasPublicFooter: false` در پنل مدیریت و داشبورد. | [metrics-before.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/metrics-before.json) و [metrics-after.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/metrics-after.json) |

---

## ۷. شواهد قبل/بعد و فهرست اسکرین‌شات‌ها

- **۱۹ اسکرین‌شات قبل** در `docs/reports/phase-12.43/before/` و **۱۹ اسکرین‌شات بعد** در `docs/reports/phase-12.43/after/` روی دیسک ذخیره و بررسی شدند.
- فهرست کامل تصاویر و اندازه‌ها: [screenshot-inventory.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.43/evidence/screenshot-inventory.md).
- تفاوت کلیدی قبل و بعد:
  - در `before/` لوگوتکست در فارسی «ابر انرژی» و در عربی «أبر إنيرجي» بود و در `HeroSection` عبارت `AbrEnergy` نمایش داده می‌شد؛ در `after/` در تمام صفحات و Shellها نگارش دقیق `AbarEnergy` نمایش داده می‌شود.
  - در `before/` هدر و فوتر از پالت سرمه‌ای/کهربایی قبلی استفاده می‌کردند؛ در `after/` هدر و فوتر با هویت سبز سازمانی `#086634` و سیاه فنی `#080B09` فاز ۱۲.۴۲ یکپارچه شدند.
  - در `after/public-ar-mobile-header.png` مشکل بیرون‌زدگی دکمه منوی موبایل در عرض `390px` کاملاً برطرف شد و `scrollWidth === 390` تأیید گردید.
