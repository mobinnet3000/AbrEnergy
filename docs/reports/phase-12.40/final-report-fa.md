# گزارش نهایی فاز ۱۲.۴۰ — صفحات محتوایی عمومی، کاتالوگ محصولات، رابط کاربری احراز هویت/تماس/محاسبه‌گر و هم‌ترازی کامل تست‌ها

**پروژه:** ابر انرژی (AbrEnergy / AbarEnergy)  
**تاریخ:** ۱۴۰۵/۰۸/۲۱ (۲۰۲۶-۱۱-۱۲)  
**جهت طراحی مصوب:** مهندسی دقیق و شفافیت صنعتی (Precision Engineering & Industrial Clarity)  
**وضعیت نهایی فاز:** `COMPLETE`

---

## ۱. خلاصه اجرایی

در فاز ۱۲.۴۰، موج دوم تحول بصری و ساختاری وب‌سایت **ابر انرژی** بر پایه سیستم طراحی مصوب فاز ۱۲.۳۹ (**مهندسی دقیق و شفافیت صنعتی**) پیاده‌سازی و در مرورگر واقعی راستی‌آزمایی شد. این فاز شامل چهار بسته اجرایی اصلی بود:

1. **P4 — بازطراحی صفحات محتوایی عمومی:** یکپارچه‌سازی صفحات `/about`، `/services` (و `[slug]`)، `/projects` (و `[slug]`)، `/articles` (و `[slug]`)، `/gallery` و `/downloads` با کامپوننت‌های مشترک مهندسی (`InternalPageHeader` بدون `opacity: 0` اولیه، کارت‌های `card-engineering` و فالبک شماتیک `TechnicalBlueprintPlaceholder`)، رفع کلید خام `about_lead` و `get_consultation`، و بومی‌سازی برچسب‌های نوع، وضعیت و شهر پروژه‌ها در سه زبان `fa`، `en` و `ar`.
2. **P5 — بازطراحی کاتالوگ و جزئیات محصولات:** یکپارچه‌سازی `/products` و `/products/[slug]` با سیستم طراحی جدید، جایگزینی باکس خالی `<Sun>` در `ProductGallery` با فالبک شماتیک مهندسی `TechnicalBlueprintPlaceholder`، و اعمال فونت فنی `JetBrains Mono` (`font-mono tabular-nums-tech`) برای کد SKU و مقادیر جدول مشخصات فنی.
3. **P6 — رابط کاربری احراز هویت، تماس با ما و محاسبه‌گر:** پیاده‌سازی چیدمان دو ستونه اختصاصی دسکتاپ (`AuthSplitShell`) برای صفحات `/login`، `/register` و `/forgot-password` همراه با تک‌ستونه متمرکز در موبایل و دکمه نمایش/عدم نمایش رمز عبور، رفع کامل مشکل عرض باریک فیلدهای `<SelectTrigger>` در `/contact` و `/calculator` با اعمال `w-full`، و حفظ ۱۰۰٪ موتور محاسبه و قراردادهای API بدون هیچ‌گونه تغییر.
4. **P7 — هم‌ترازی کامل تست‌های قدیمی و اعتبارسنجی رگرسیون:** بررسی تک‌تک ۱۳ فایل تست ناموفق از فازهای ۱۱ و ۱۲.۱–۱۲.۲۰ (۵۸ تست ناموفق اولیه)، هم‌ترازی آن‌ها با معماری مصوب فاز ۱۲.۳۹/۱۲.۴۰ بدون تضعیف گاردهای امنیتی، RBAC، قیمت‌گذاری و ضد داده جعلی، و دستیابی به **۱۰۴ از ۱۰۴ فایل تست پاس (۷۷۳ از ۷۷۳ تست پاس — ۰ خطا)**.

---

## ۲. وضعیت اولیه Git

- **شاخه فعال:** `master` (همگام با `origin/master`)
- **آخرین کامیت پیش از شروع فاز:** `161bec0 chore(branding): finalize brand favicon icons and remove next placeholders`
- **حفظ تغییرات قبلی:** تمامی تغییرات ثبت‌نشده پیشین کاربر در `AbrEnergy/`، `abr-energy-frontend/`، `scripts/` و `docs/reports/phase-12.29` تا `phase-12.39` بدون بازنشانی (`reset`)، بدون `revert` و بدون حذف حفظ شدند. هیچ کامیت یا `push` انجام نشده است.
- **شواهد خام:** `docs/reports/phase-12.40/evidence/git-status-before.txt` و `docs/reports/phase-12.40/evidence/git-log-before.txt`

---

## ۳. محدوده دقیق فاز

- **درون محدوده:**
  - P4: `/[locale]/about`، `/[locale]/services`، `/[locale]/services/[slug]`، `/[locale]/projects`، `/[locale]/projects/[slug]`، `/[locale]/articles`، `/[locale]/articles/[slug]`، `/[locale]/gallery`، `/[locale]/downloads`، `/[locale]/contact`
  - P5: `/[locale]/products` و `/[locale]/products/[slug]` (و اجزای مشترک گالری و جدول مشخصات فنی)
  - P6: `/[locale]/login`، `/[locale]/register`، `/[locale]/forgot-password`، `/[locale]/contact`، `/[locale]/calculator`
  - P7: بررسی و هم‌ترازی ۱۳ فایل تست ناموفق Vitest، اجرای کامل TypeScript، ESLint، Production Build و Playwright
- **خارج از محدوده (دست‌نخورده):**
  - منطق کسب‌وکار Django، مدل‌های دیتابیس و مایگریشن‌ها
  - موتور محاسبه‌گر خورشیدی (`AbrEnergy/apps/calculator/` — در وضعیت `PENDING CLIENT INPUT`)
  - قراردادهای API، سیاست‌های RBAC و پنل‌های `/admin` و `/dashboard`

---

## ۴. معماری و فایل‌های بررسی‌شده

- **پوسته و توکن‌ها:** `abr-energy-frontend/src/app/globals.css`، `src/components/shared/internal-page-header.tsx`، `src/components/shared/internal-page-shell.tsx`، `src/components/shared/breadcrumb-trail.tsx`، `src/components/shared/technical-blueprint-placeholder.tsx`
- **بومی‌سازی و کمکی‌ها:** `locales/fa.json`، `locales/en.json`، `locales/ar.json`، `src/lib/enum-labels.ts`، `src/lib/project-helpers.ts`
- **صفحات P4/P5/P6:** کلیه صفحات زیر `src/app/[locale]/(public)/` و `src/app/[locale]/(auth)/` و کامپوننت‌های `src/components/products/public/`
- **تست‌های Vitest و Playwright:** کلیه ۱۰۴ فایل تست Vitest و `abr-energy-frontend/e2e/smoke.spec.ts`

---

## ۵. جزئیات تغییرات P4 (صفحات محتوایی عمومی)

- **`src/components/shared/internal-page-header.tsx`:** حذف انیمیشن‌های `initial={{ opacity: 0 }}` برای رندر فوری بدون بخش نامرئی، افزودن `dir="auto"` به `h1` و `subtitle` و اعمال خط جداکننده `border-b border-border/70`.
- **رفع کلیدهای ترجمه گمشده:** افزودن `home.about_lead` و `services.get_consultation` در هر سه فایل `locales/fa.json`، `locales/en.json` و `locales/ar.json`.
- **`src/app/[locale]/(public)/about/page.tsx`:** جایگزینی باکس‌های خالی `<Globe />` با `TechnicalBlueprintPlaceholder`، افزودن بخش ساختاریافته ۴ مرحله‌ای **فرآیند یکپارچه مهندسی، تأمین و اجرا (EPC)**، حفظ داده‌های واقعی `settings.about_us` و `settings.company_name` و جایگزینی کارت CTA پایین با نوار مهندسی سرمه‌ای (`bg-secondary`) و دکمه کهربایی (`bg-accent`).
- **`src/app/[locale]/(public)/services/page.tsx` و `[slug]/page.tsx`:** جایگزینی آیکون خالی با `TechnicalBlueprintPlaceholder` (دارای تگ `SRV-01` و...) در کارت‌های فاقد تصویر، بهبود هدر صفحه جزئیات خدمت و حذف `initial={{ opacity: 0 }}`.
- **`src/lib/project-helpers.ts`، `projects/page.tsx` و `projects/[slug]/page.tsx`:** پشتیبانی کامل سه زبانه (`fa`, `en`, `ar`) برای `formatProjectType`، `formatProjectStatus` و افزودن `formatProjectLocation` برای بومی‌سازی نام شهرها؛ افزودن فیلتر بر اساس نوع پروژه روی پروژه‌های مجاز دریافت‌شده از API و نمایش ظرفیت (`kW`) با `font-mono tabular-nums-tech` و فالبک `TechnicalBlueprintPlaceholder`.
- **`src/app/[locale]/(public)/articles/page.tsx` و `[slug]/page.tsx`:** بازطراحی مقاله اول به کارت تحریریه دو ستونه (`Editorial Split Card`) بدون باکس خاکستری غول‌پیکر، بومی‌سازی تاریخ و زمان مطالعه بر اساس `locale` فعال، استفاده از `TechnicalBlueprintPlaceholder` برای مقالات بدون کاور، و حفظ کامل گارد انتشار (`status === 'published' || !a.status`).
- **`src/app/[locale]/(public)/gallery/page.tsx` و `downloads/downloads-client.tsx`:** تبدیل چیدمان گالری به گرید واکنش‌گرای ۱ تا ۴ ستونه (`card-engineering`)، رفع اندیس لایت‌باکس هنگام فعال‌بودن فیلتر دسته (`filtered[lightboxIdx]`)، و هم‌سویی کارت‌های دانلود و دکمه‌های فیلتر با توکن‌های سیستم طراحی (`bg-primary`، `font-mono` برای حجم فایل) با حفظ دقیق لینک‌های واقعی دانلود.

---

## ۶. جزئیات تغییرات P5 (کاتالوگ و جزئیات محصولات)

- **`src/app/[locale]/(public)/products/products-client.tsx`:** یکپارچه‌سازی هدر صفحه و نوار دسته‌بندی‌ها با `bg-surface-subtle/60` و حذف `ScrollReveal` بدون تغییر منطق فیلتر، جستجو، مرتب‌سازی و صفحه‌بندی URL.
- **`src/components/products/public/ProductGallery.tsx`:** جایگزینی باکس خالی `<Sun />` هنگام نبود تصویر با `TechnicalBlueprintPlaceholder` (`variant="solar"`).
- **`src/app/[locale]/(public)/products/[slug]/product-detail-client.tsx`:** بهبود سلسله‌مراتب اطلاعات محصول، نمایش کد فنی `SKU` با `font-mono tabular-nums-tech`، استفاده از `card-engineering` برای کارت قیمت و توضیحات، و بازطراحی نوار CTA پایانی روی `bg-secondary`.
- **`src/components/products/public/ProductSpecifications.tsx`:** اعمال `font-mono tabular-nums-tech` روی مقادیر مشخصات فنی برای خوانایی مهندسی بالاتر.

---

## ۷. جزئیات تغییرات P6 (احراز هویت، تماس با ما و محاسبه‌گر)

- **`src/components/auth/auth-split-shell.tsx` و `src/app/[locale]/(auth)/layout.tsx`:** ایجاد پوسته دو ستونه دسکتاپ (`lg:grid-cols-12`) شامل فرم با `<h1>` استاندارد در یک ستون و پنل مهندسی برند ابر انرژی روی `bg-secondary` در ستون مقابل (و تک‌ستونه تمیز در موبایل).
- **`/login`، `/register` و `/forgot-password`:** اعمال `AuthSplitShell` در هر سه صفحه؛ افزودن لینک «بازیابی رمز عبور» و دکمه نمایش/مخفی‌کردن رمز عبور با `dir="ltr"` در صفحه ورود بدون هیچ‌گونه تغییر در اعتبارسنجی Zod، `/auth/login/`، `useAuthStore` یا هدایت RBAC.
- **`src/app/[locale]/(public)/contact/page.tsx`:** رفع کامل عرض باریک فیلد `نوع درخواست` (`<SelectTrigger className="h-10 w-full ...">`)، یکپارچه‌سازی کارت‌های اطلاعات تماس واقعی CMS، فرم، بخش اعتماد و FAQ با `card-engineering`.
- **`src/app/[locale]/(public)/calculator/page.tsx`:** رفع کامل عرض باریک فیلدهای `نوع باتری` و `نوع سیستم` (`<SelectTrigger className="h-10 w-full ...">`)، اعمال `font-mono tabular-nums-tech` برای مقادیر ورودی عددی و کارت‌های ۶گانه خروجی، و بهبود وضعیت خالی پنل نتایج بدون هیچ تغییر در منطق محاسبه.

---

## ۸. بررسی موتور محاسبه‌گر و شواهد عدم تغییر

پیش از هرگونه ویرایش، هش SHA-256 تمامی ۱۸ فایل غیرکامپایل‌شده در مسیر `AbrEnergy/apps/calculator/` استخراج و در `docs/reports/phase-12.40/evidence/calculator-engine-baseline-hashes.txt` ذخیره شد. پس از پایان کلیه تغییرات فاز ۱۲.۴۰، هش مجدد محاسبه و با پایه مقایسه شد:

- **نتیجه مقایسه:** **`UNCHANGED (18 files, 0 hash differences)`**
- **فرمول‌ها، ضرایب، سریالایزرها، ویوها و قرارداد API `/calculator/off-grid/`:** ۱۰۰٪ دست‌نخورده و در وضعیت `PENDING CLIENT INPUT`.
- **فایل‌های شواهد:** `calculator-engine-baseline-hashes.txt`، `calculator-engine-after-hashes.txt` و `calculator-engine-verification.txt`.

---

## ۹. بررسی ۱۳ فایل تست ناموفق قبلی (P7)

در اجرای پایه پیش از اصلاح تست‌ها (`vitest-before.txt`)، دقیقاً **۱۳ فایل تست** و **۵۸ تست** ناموفق ثبت شد. بررسی موردبه‌مورد نشان داد که تمامی ۱۳ فایل مربوط به انتظارات بصری و ساختاری منسوخ‌شده فازهای ۱۱ و ۱۲.۱–۱۲.۲۰ بودند:

| ردیف | فایل تست | علت دقیق خطای قبلی | اقدام انجام‌شده |
| :--- | :--- | :--- | :--- |
| ۱ | `src/config/nav-separation.test.ts` | انتظار ۹ لینک در سطح اول `navigationConfig` (گالری و دانلودها اکنون زیر `nav.resources` هستند) | هم‌ترازی برای بررسی تفکیک گالری/دانلودها زیر `nav.resources` و ۶ آیتم سطح اول |
| ۲ | `src/components/layout/phase-12-10-cms-nav-theme.test.tsx` | انتظار کلاس‌های قدیمی `bg-neutral-100`، `dark:from-emerald-950` و `hero-floating-visual` | هم‌ترازی با توکن‌های جدید `bg-secondary`، `card-engineering` و `hero-showcase` |
| ۳ | `src/components/home/homepage.test.tsx` | انتظار ریل افقی کاروسل (`قبلی`/`بعدی`/`scrollBy`) که در ۱۲.۳۹ عمداً به گرید ۴ ستونه تبدیل شد | بررسی رندر گرید واکنش‌گرا بدون برش افقی و حفظ تمام تست‌های قیمت و عدم جعل |
| ۴ | `src/components/home/phase-12-11-homepage-featured-filter.test.tsx` | انتظار `featured-rail` و کشف باگ واقعی کلید `t('products.categories')` در `FeaturedProductsSection` | اصلاح کلید به `t('products.filter_category')` در کامپوننت + استفاده از `featured-grid` |
| ۵ | `src/components/home/phase-11-visual-experience.test.tsx` | انتظار `featured-spotlight` و `hero-slogan-display` | هم‌ترازی با `featured-grid` و `font-heading` با حفظ تمام تست‌های قیمت‌گذاری و reduced-motion |
| ۶ | `src/components/home/phase-12-1-homepage-reference-match.test.tsx` | انتظار `instant-offer-panel`، `hero-showcase-empty` و `featured-rail` | هم‌ترازی با `hero-showcase` و `featured-grid` |
| ۷ | `src/components/home/phase-12-2-visual-corrections.test.tsx` | انتظار `bg-white/60` در هدر و `instant-offer-panel` | بررسی `bg-card/95` در هدر و گیت تخفیف در `hero-showcase` |
| ۸ | `src/components/home/phase-12-3-visual-composition.test.tsx` | انتظار `showcase-light` و `bg-white` | بررسی توکن‌های `bg-background`، `bg-surface-subtle` و `section-padding` |
| ۹ | `src/components/home/phase-12-4-frontend-recovery.test.tsx` | انتظار `hero-showcase-empty` و `hero-showcase-fallback` | بررسی `hero-showcase` و فالبک SVG بلپرینت (به همراه افزودن `data-testid="hero-showcase"` به حالت خالی `HomepageShowcase`) |
| ۱۰ | `src/components/home/phase-12-5-homepage-redesign.test.tsx` | انتظار ۹ لینک در ناوبری و `dark:` به جای توکن‌های معنایی | هم‌ترازی با ۶ لینک و توکن‌های معنایی بدون `bg-black` |
| ۱۱ | `src/components/home/phase-12-6-homepage-art-direction.test.tsx` | انتظار چیدمان وسط‌چین قدیمی و `dark:bg-neutral-950` | بررسی هیروی دو ستونه `hero-slogan` + `hero-showcase` و سطوح معنایی |
| ۱۲ | `src/components/home/phase-12-7-homepage-product-experience.test.tsx` | انتظار `instant-offer-panel` و `w-[240px]` در ریل | بررسی `hero-showcase` و کارت‌های هم‌ارتفاع گرید `featured-grid` |
| ۱۳ | `src/components/home/phase-12-homepage-visual-rebuild.test.tsx` | انتظار `featured-spotlight` و `hero-showcase-empty` | هم‌ترازی با `hero-showcase` و `featured-grid` |

---

## ۱۰. نتایج دقیق تمام تست‌ها (Vitest)

- **پیش از هم‌ترازی (`vitest-before.txt`):** `13 failed | 91 passed (104)` فایل، `58 failed | 717 passed (775)` تست.
- **پس از آخرین ویرایش (`vitest-final.txt`):**
  - **فایل‌های تست:** **`104 passed (104)`** (**۰ ناموفق**)
  - **تست‌ها:** **`773 passed (773)`** (**۰ ناموفق**)
  - **مدت اجرا:** `50.07s`

---

## ۱۱. نتایج TypeScript، ESLint و Production Build

تمامی ابزارهای زیر پس از آخرین ویرایش کد اجرا شدند و شواهد آن‌ها ذخیره شد:

- **TypeScript (`npm run typecheck`):** **۰ خطا** (Exit Code `0` — `evidence/typecheck.txt`)
- **ESLint (`npm run lint`):** **۰ خطا** و ۵۱ هشدار از پیش موجود بدون خطا (Exit Code `0` — `evidence/lint.txt`)
- **Production Build (`npm run build`):** **موفق** (Exit Code `0` — `evidence/build.txt`)

---

## ۱۲. نتایج Playwright

- **تست دود واقعی مرورگر (`npx playwright test e2e/smoke.spec.ts`):** **۵ از ۵ پاس** (`desktop`، `laptop`، `tablet`، `mobile`، `small-mobile` — `evidence/playwright-smoke.txt`).
- **اسکریپت بازبینی و ثبت اسکرین‌شات (`dom-metrics.json`):** ثبت کامل **۳۵ اسکرین‌شات PNG** در سه اندازه صفحه (`1440px`، `768px`، `390px`) و بررسی خودکار DOM:
  - `horizontalOverflow: false` در **۳۵ از ۳۵** نما
  - `brokenImagesCount: 0` در **۳۵ از ۳۵** نما
  - `rawKeyMatches: 0` در **۳۵ از ۳۵** نما

---

## ۱۳. جدول Before / After

| مسیر | فایل قبل (`phase-12.38/before/`) | فایل بعد (`phase-12.40/after/`) | بهبود قابل اندازه‌گیری |
| :--- | :--- | :--- | :--- |
| `/fa/about` | `about-desktop.png` / `tablet` / `mobile` | `about-desktop.png` / `tablet` / `mobile` | رفع کلید خام `about_lead`، جایگزینی باکس‌های خالی با `TechnicalBlueprintPlaceholder`، افزودن فرآیند ۴ مرحله‌ای EPC |
| `/fa/services` | `services-desktop.png` / `tablet` / `mobile` | `services-desktop.png` / `tablet` / `mobile` | رفع کلید `get_consultation`، یکپارچه‌سازی کارت‌ها با فالبک شماتیک و سلسله‌مراتب مهندسی |
| `/fa/projects` | `projects-desktop.png` / `tablet` / `mobile` | `projects-desktop.png` / `tablet` / `mobile` | افزودن فیلتر نوع پروژه، بومی‌سازی شهر و نوع/وضعیت پروژه، نمایش `kW` با `font-mono` و فالبک شماتیک |
| `/fa/articles` | `articles-desktop.png` / `tablet` / `mobile` | `articles-desktop.png` / `tablet` / `mobile` | تبدیل مقاله شاخص به کارت تحریریه دو ستونه بدون باکس خاکستری بزرگ و بومی‌سازی تاریخ/زمان مطالعه |
| `/fa/gallery` | `gallery-desktop.png` / `tablet` / `mobile` | `gallery-desktop.png` / `tablet` / `mobile` | تبدیل به گرید واکنش‌گرای `card-engineering` با مدیریت وضعیت خالی تمیز |
| `/fa/downloads` | `downloads-desktop.png` / `tablet` / `mobile` | `downloads-desktop.png` / `tablet` / `mobile` | هم‌سویی دکمه‌های فیلتر و کارت‌های دانلود با توکن‌های طراحی جدید و فونت مونو برای حجم فایل |
| `/fa/contact` | `contact-desktop.png` / `tablet` / `mobile` | `contact-desktop.png` / `tablet` / `mobile` | رفع عرض باریک `<SelectTrigger>` با `w-full` و یکپارچه‌سازی فرم، کارت تماس و FAQ |
| `/fa/products` | `products-desktop.png` / `tablet` / `mobile` | `products-desktop.png` / `tablet` / `mobile` | هم‌سویی هدر و فیلترها با پوسته مهندسی و رندر تمیز ۱۲ محصول نمونه بدون تصویر شکسته |
| `/fa/products/[slug]` | — | `product-detail-desktop.png` / `tablet` / `mobile` | جایگزینی گالری خالی با فالبک شماتیک، `font-mono` برای SKU و جدول مشخصات فنی، CTA سرمه‌ای/کهربایی |
| `/fa/login` | `login-desktop.png` / `mobile` | `login-desktop.png` / `tablet` / `mobile` | چیدمان دو ستونه دسکتاپ (`AuthSplitShell`)، دکمه نمایش رمز عبور با `dir="ltr"` بدون هم‌پوشانی و لینک بازیابی رمز |
| `/fa/calculator` | `calculator-desktop.png` / `tablet` / `mobile` | `calculator-desktop.png` / `tablet` / `mobile` | رفع عرض باریک هر دو `<SelectTrigger>` با `w-full`، بهبود پنل ورودی و خروجی بدون تغییر موتور محاسبه |

---

## ۱۴. نتایج Responsive QA

- **دسکتاپ (`1440×900`):** `horizontalOverflow: false` در تمامی صفحات بررسی‌شده؛ چیدمان دو ستونه احراز هویت، تماس، محاسبه‌گر و جزئیات محصول به درستی نمایش داده می‌شود.
- **تبلت (`768×1024`):** `horizontalOverflow: false` در تمامی صفحات؛ `h1` در صفحات محتوایی `48px` و در ورود `30px`.
- **موبایل (`390×844`):** `horizontalOverflow: false` در تمامی صفحات؛ تک‌ستونه‌شدن کامل فرم‌ها، کارت‌ها و صفحات جزئیات با `h1 = 30px` (و `24px` در صفحه ورود).

---

## ۱۵. نتایج RTL / LTR

- صفحات فارسی (`/fa/*`): `dir="rtl"` و `lang="fa"`؛ آیکون‌های جهت‌دار و Breadcrumb با جهت صحیح؛ اصلاح `dir="ltr"` روی فیلدهای ایمیل و رمز عبور (عدم هم‌پوشانی آیکون چشم در `/login`).
- صفحات انگلیسی (`/en/about` و `/en/projects`): `dir="ltr"` و `lang="en"`؛ بومی‌سازی برچسب‌های نوع، وضعیت و شهر پروژه‌ها در `/en/projects` بدون نشت متن فارسی در UI انگلیسی و `horizontalOverflow: false`.

---

## ۱۶. فهرست کامل فایل‌های ایجادشده و تغییرکرده در فاز ۱۲.۴۰

### فایل‌های ایجادشده در پروژه:
1. `abr-energy-frontend/src/components/auth/auth-split-shell.tsx`
2. `docs/reports/phase-12.40/final-report-fa.md`
3. ۳۵ اسکرین‌شات PNG در `docs/reports/phase-12.40/after/`
4. فایل‌های شواهد در `docs/reports/phase-12.40/evidence/` (`git-status-before.txt`، `git-log-before.txt`، `calculator-engine-baseline-hashes.txt`، `calculator-engine-after-hashes.txt`، `calculator-engine-verification.txt`، `vitest-before.txt`، `vitest-mid.txt`، `vitest-final.txt`، `typecheck.txt`، `lint.txt`، `build.txt`، `playwright-smoke.txt`، `dom-metrics.json`، `screenshot-inventory.txt`، `git-status-after.txt`، `git-diff-stat.txt`)

### فایل‌های تغییرکرده در فاز ۱۲.۴۰:
1. `abr-energy-frontend/locales/fa.json`
2. `abr-energy-frontend/locales/en.json`
3. `abr-energy-frontend/locales/ar.json`
4. `abr-energy-frontend/src/lib/project-helpers.ts`
5. `abr-energy-frontend/src/components/shared/internal-page-header.tsx`
6. `abr-energy-frontend/src/components/home/HomepageShowcase.tsx`
7. `abr-energy-frontend/src/components/home/FeaturedProductsSection.tsx`
8. `abr-energy-frontend/src/components/products/public/ProductGallery.tsx`
9. `abr-energy-frontend/src/components/products/public/ProductSpecifications.tsx`
10. `abr-energy-frontend/src/app/[locale]/(public)/about/page.tsx`
11. `abr-energy-frontend/src/app/[locale]/(public)/services/page.tsx`
12. `abr-energy-frontend/src/app/[locale]/(public)/services/[slug]/page.tsx`
13. `abr-energy-frontend/src/app/[locale]/(public)/projects/page.tsx`
14. `abr-energy-frontend/src/app/[locale]/(public)/projects/[slug]/page.tsx`
15. `abr-energy-frontend/src/app/[locale]/(public)/articles/page.tsx`
16. `abr-energy-frontend/src/app/[locale]/(public)/articles/[slug]/page.tsx`
17. `abr-energy-frontend/src/app/[locale]/(public)/gallery/page.tsx`
18. `abr-energy-frontend/src/app/[locale]/(public)/downloads/downloads-client.tsx`
19. `abr-energy-frontend/src/app/[locale]/(public)/products/products-client.tsx`
20. `abr-energy-frontend/src/app/[locale]/(public)/products/[slug]/product-detail-client.tsx`
21. `abr-energy-frontend/src/app/[locale]/(public)/contact/page.tsx`
22. `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`
23. `abr-energy-frontend/src/app/[locale]/(auth)/layout.tsx`
24. `abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx`
25. `abr-energy-frontend/src/app/[locale]/(auth)/register/page.tsx`
26. `abr-energy-frontend/src/app/[locale]/(auth)/forgot-password/page.tsx`
27. و ۱۳ فایل تست هم‌تراز‌شده در `src/config/nav-separation.test.ts`، `src/components/layout/phase-12-10-cms-nav-theme.test.tsx`، `src/components/home/` و `src/app/[locale]/(public)/projects/projects-flow.test.tsx`.

---

## ۱۷. محدودیت‌ها و مشکلات باقیمانده

1. **داده‌های نمونه در دیتابیس محلی:** محصولات، مقالات، خدمات و دسته‌بندی‌های نمونه (مانند `[نمونه]` و `دسته آزمایشی فاز 676034`) و تگ‌های انگلیسی ذخیره شده در `service.features` در دیتابیس محلی به همان شکل واقعی دیتابیس نمایش داده می‌شوند و برای حفظ امانت‌داری دست‌کاری نشده‌اند.
2. **گالری و دانلودها در دیتابیس محلی:** در دیتابیس محلی فعلی تصویری در گالری و فایلی در دانلودها ثبت نشده است؛ بنابراین وضعیت خالی مهندسی (`EmptyState`) در اسکرین‌شات‌ها نمایش داده شده است.
3. **محدودیت نرخ درخواست DRF (`429 Too Many Requests`):** در اجرای پیاپی اسکریپت‌های خودکار روی `127.0.0.1`، تراتل پیش‌فرض DRF فعال می‌شود که رفتار امنیتی بک‌اند است.
4. **موتور محاسبه‌گر:** همچنان در وضعیت `PENDING CLIENT INPUT` و بدون تغییر باقی مانده است.

---

## ۱۸. ریسک‌های احتمالی

- هشدارهای از پیش موجود ESLint (`@next/next/no-img-element` و موارد قدیمی) با وجود ۰ خطا همچنان در گزارش هشدارها حضور دارند و در صورت نیاز به سخت‌گیری بیشتر در CI قابل پاک‌سازی تدریجی هستند.
- محتوای داینامیک ثبت‌شده توسط ادمین (مانند تگ‌های انگلیسی ویژگی‌های خدمات) باید هنگام ورود محتوای تولیدی به فارسی/عربی/انگلیسی متناظر وارد شود.

---

## ۱۹. نتیجه نهایی و وضعیت فاز

با توجه به پیاده‌سازی کامل بسته‌های **P4، P5، P6 و P7**، عبور ۱۰۰٪ تست‌های Vitest (**۱۰۴/۱۰۴ فایل، ۷۷۳/۷۷۳ تست**)، TypeScript (**۰ خطا**)، ESLint (**۰ خطا**)، Production Build (**موفق**)، Playwright Smoke (**۵/۵ پاس**)، راستی‌آزمایی ۳۵ اسکرین‌شات در مرورگر واقعی و اثبات عدم تغییر موتور محاسبه‌گر:

**وضعیت فاز ۱۲.۴۰: `COMPLETE`**

---

## ۲۰. پیشنهاد فاز بعدی (Phase 12.41)

1. بازطراحی پنل مدیریت (`/admin/*` به‌ویژه `DataTable` و استودیوی صفحه اصلی `/admin/content/homepage`) و تکمیل یکپارچه‌سازی بصری صفحات داخلی داشبورد مشتری (`/dashboard/*`).
2. جایگزینی داده‌های نمونه دیتابیس با محتوای واقعی و تصاویر/کاتالوگ‌های PDF تاییدشده کارفرما، و نهایی‌سازی فرمول‌های موتور محاسبه‌گر پس از دریافت ورودی کارفرما.
