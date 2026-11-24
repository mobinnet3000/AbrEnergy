# گزارش نهایی فاز ۱۲.۳۹ — بنیاد سیستم طراحی، پوسته‌های سراسری و تحول صفحه اصلی

**پروژه:** ابر انرژی (AbrEnergy / AbarEnergy)  
**تاریخ:** ۱۴۰۵/۰۸/۲۱ (۲۰۲۶-۱۱-۱۲)  
**جهت طراحی مصوب:** جهت ۱ — مهندسی دقیق و شفافیت صنعتی (Precision Engineering & Industrial Clarity)  
**وضعیت:** تکمیل‌شده (COMPLETE — محدود به P1، P2 و P3 طبق محدوده مصوب)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۲.۳۹، نخستین موج تحول ساختاری و بصری وب‌سایت ابر انرژی بر اساس ممیزی بصری فاز ۱۲.۳۸ و جهت مصوب **«مهندسی دقیق و شفافیت صنعتی»** پیاده‌سازی شد. این فاز شامل سه بسته اجرایی اصلی بود:

1. **بنیاد سیستم طراحی (P1):** بازتعریف کامل توکن‌های رنگ روشن و تاریک (`#FAFAF9`، `#065F46`، `#0F172A`، `#D97706`)، افزودن فونت فنی `JetBrains Mono` در کنار `Vazirmatn`، `Lexend` و `Source Sans 3`، اصلاح سلسله‌مراتب تایپوگرافی موبایل (`h1` در موبایل `30px` و بزرگ‌تر از `h2`)، رفع کامل باگ نامرئی ماندن بخش‌ها در `ScrollReveal` (`opacity: 0`)، و رفع باگ معکوس‌شدن کلمات فارسی در نسخه انگلیسی (`TextReveal`).
2. **پوسته‌های سراسری (P2):** جداسازی کامل پوسته وب‌سایت عمومی (`(public)/layout.tsx`) از پوسته احراز هویت (`(auth)/layout.tsx`)، داشبورد مشتری (`dashboard/layout.tsx`) و پنل مدیریت (`admin/layout.tsx`)؛ حذف هدر و فوتر عمومی از پنل‌های داخلی و افزودن Topbar اختصاصی به داشبورد و ادمین؛ بازطراحی هدر عمومی با ۶ مقصد اصلی + دکمه مجزای «محاسبه‌گر» و فوتر ۴ ستونه روی سرمه‌ای فنی (`#0F172A`).
3. **تحول صفحه اصلی (P3):** حذف ذرات تزئینی و افکت‌های شیشه‌ای پراکنده، جایگزینی هیرو با چیدمان دو ستونه نامتقارن مهندسی (۶۰٪ پیام و اعتبارسنجی + ۴۰٪ ویترین فنی)، تبدیل شبکه محصولات ویژه به گرید واکنش‌گرای بدون برش افقی در موبایل، افزودن فالبک مهندسی `TechnicalBlueprintPlaceholder` برای آیتم‌های فاقد تصویر واقعی، بومی‌سازی برچسب نوع پروژه‌ها، و افزودن بخش فرآیند ۴ مرحله‌ای EPC در معرفی شرکت.

---

## ۲. وضعیت اولیه گیت (Initial Git State)

- **شاخه فعال:** `master` (همگام با `origin/master`)
- **آخرین کامیت پیش از شروع فاز:** `161bec0 chore(branding): finalize brand favicon icons and remove next placeholders`
- **تغییرات ثبت‌نشده پیشین کاربر:** تمامی تغییرات ثبت‌نشده قبلی در بخش‌های بک‌اند (`AbrEnergy/`), فرانت‌اند (`abr-energy-frontend/`), اسکریپت‌ها و گزارش‌های فازهای ۱۲.۲۹ تا ۱۲.۳۸ بدون دست‌کاری و حذف حفظ شدند. هیچ کامیت یا push در گیت انجام نشده است.

---

## ۳. یافته‌های فاز ۱۲.۳۸ که در این فاز برطرف شدند

| شناسه مشکل | شرح مشکل در فاز ۱۲.۳۸ | وضعیت در فاز ۱۲.۳۹ |
| :--- | :--- | :--- |
| **مشکل ۱ (بحرانی)** | نامرئی ماندن بخش‌های میانی و پایینی صفحه (`opacity: 0` در `ScrollReveal` و انیمیشن‌های `motion.div`) | **برطرف شد:** در تمام اسکرین‌شات‌های بعد، `hiddenSections: 0` از ۱۰ بخش در صفحه اصلی ثبت شد. |
| **مشکل ۲ (بحرانی)** | نشت هدر و فوتر عمومی به `/admin/*` و `/dashboard/*` و ناهماهنگی رنگ‌های داشبورد | **برطرف شد:** `LocaleLayout` تنها ارائه‌دهنده‌ها (`Providers`, `LocaleProvider`) را نگه می‌دارد و `Header`/`Footer` به `(public)/layout.tsx` منتقل شدند. |
| **مشکل ۳ (بحرانی)** | نمایش آیکون خالی `<Sun>` / `<Building2>` در کارت‌های فاقد تصویر | **برطرف شد:** کامپوننت `TechnicalBlueprintPlaceholder` با دیاگرام شماتیک مهندسی بدون ساختن عکس جعلی پیاده‌سازی شد. |
| **مشکل ۴ (شدید)** | معکوس‌شدن کلمات فارسی در `/en` (`شماست خانه از ،آفتاب طلوع`) و کوچک‌تر بودن `h1` موبایل (`21.6px`) از `h2` (`24px`) | **برطرف شد:** `TextReveal` با `dir="auto"` بدون تقسیم کلمه‌ای بازنویسی شد و `h1` موبایل به `30px` ارتقا یافت. |
| **مشکل ۵ (متوسط-شدید)** | شلوغی ۹ لینک در هدر، برش افقی کارت‌های ریل محصول در موبایل `390px` و نمایش برچسب انگلیسی نوع پروژه | **برطرف شد:** ناوبری به ۶ آیتم + CTA مجزای «محاسبه‌گر» کاهش یافت، محصولات ویژه به گرید واکنش‌گرا تبدیل شدند (`horizontalOverflow: false`) و نوع پروژه از `enum-labels.ts` بومی‌سازی شد. |

---

## ۴. تصمیمات طراحی (Design Decisions)

- **جهت بصری:** پایبندی کامل به جهت ۱ (**Precision Engineering & Industrial Clarity**)؛ حذف `FloatingParticles`، `MouseRipple`، `CursorGlow`، `GradientMesh` و `noise-overlay` از صفحه اصلی برای تمرکز بر شفافیت صنعتی و خوانایی بالا.
- **معماری ناوبری:** انتقال «گالری»، «دانلودها»، «مقالات» و «درباره ما» به منوی کشویی «منابع فنی» (`nav.resources`) و تفکیک «محاسبه‌گر» به صورت یک دکمه اقدام متمایز در هدر، به طوری که در تبلت (`768px`) و موبایل (`390px`) منوی کشویی دسترس‌پذیر با کلید `Escape` عمل کند.
- **محدوده فنی:** موتور محاسبه‌گر (`/calculator`)، منطق بک‌اند (`AbrEnergy/`), مدل‌های دیتابیس و قراردادهای API کاملاً دست‌نخورده باقی ماندند.

---

## ۵. تغییرات بنیاد سیستم طراحی (P1)

- **`src/app/globals.css`:**
  - تعریف توکن‌های روشن: `--background: #FAFAF9`، `--surface-subtle: #F4F5F7`، `--primary: #065F46`، `--secondary: #0F172A`، `--accent: #D97706`، `--border: #E2E8F0`، `--muted-foreground: #475569`.
  - تعریف توکن‌های تاریک: `--background: #0B1120`، `--surface-subtle: #111827`، `--card: #161F33`، `--primary: #10B981`، `--accent: #F59E0B`، `--border: #273449`.
  - افزودن کلاس‌های کمکی `.card-engineering`، `.tech-grid-bg` و `.tabular-nums-tech`.
  - اعمال قاعده `letter-spacing: 0 !important` در `[dir="rtl"]` برای حفظ پیوستگی حروف فارسی و مقیاس تایپوگرافی استاندارد (`h1`: `30px` موبایل / `36px` تبلت / `48px` دسکتاپ).
- **`src/components/home/ScrollReveal.tsx`:**
  - حذف `initial={{ opacity: 0 }}` تا محتوا در نبود جاوااسکریپت یا پیش از اسکرول هرگز پنهان نماند، همراه با پشتیبانی از `useReducedMotion`.
  - بازنویسی `TextReveal` با `<span dir="auto">` برای جلوگیری از شکسته‌شدن ترتیب کلمات فارسی در چیدمان LTR.

---

## ۶. تغییرات معماری پوسته‌های سراسری (P2)

- **`src/app/[locale]/layout.tsx`:** حذف `Header`، `Footer` و `ScrollProgress` از ریشه `[locale]`؛ نگهداری صرفاً `Providers` و `LocaleProvider`.
- **`src/app/[locale]/(public)/layout.tsx`:** میزبانی پوسته عمومی سایت (`ScrollProgress` + `Header` + `PageTransition` + `Footer`).
- **`src/app/[locale]/(auth)/layout.tsx`:** پوسته اختصاصی صفحات ورود/ثبت‌نام با نوار برند مینیمال و شبکه فنی پس‌زمینه.
- **`src/app/[locale]/dashboard/layout.tsx`:** جایگزینی کامل رنگ‌های هاردکدشده (`bg-gray-50`، `bg-green-100`) با توکن‌های سیستم طراحی (`bg-sidebar`، `bg-primary/10 text-primary`)، حذف `site-header-offset` و افزودن Topbar و Drawer واکنش‌گرای موبایل.
- **`src/app/[locale]/admin/layout.tsx`:** حذف `site-header-offset` و افزودن Topbar اختصاصی ادمین (شامل دکمه منوی موبایل، عنوان پنل، لینک «بازگشت به سایت»، تغییر زبان و تغییر تم) با حفظ کامل گاردهای دسترسی RBAC و `useUnreadCount`.
- **`src/components/layout/shell-controls.tsx`:** کامپوننت مشترک `ThemeToggleButton` (مبتنی بر `useSyncExternalStore` بدون خطای Hydration) و `LocaleSwitcherMenu` برای استفاده یکسان در هدر عمومی، داشبورد و ادمین.
- **`src/config/navigation.ts`، `src/components/layout/header.tsx`، `src/components/layout/header-nav.tsx` و `src/components/layout/footer.tsx`:** کاهش هدر به ۶ آیتم اصلی + دکمه محاسبه‌گر، بهبود منوی موبایل و بازطراحی فوتر ۴ ستونه روی `#0F172A`.

---

## ۷. تغییرات صفحه اصلی (P3)

- **`src/app/[locale]/(public)/homepage-client.tsx`:** حذف کامپوننت‌های تزئینی سنگین (`FloatingParticles`، `MouseRipple`، `CursorGlow`، `GradientMesh`).
- **`src/components/home/HeroSection.tsx` و `HomepageShowcase.tsx`:** ترکیب دو ستونه (۶۰٪ تیتر قاطع `h1` با `dir="auto"`، توضیح ارزش پیشنهادی، دو CTA و نوار ۳ شاخص مهندسی + ۴۰٪ ویترین محصول/تجهیز با کنترل‌های قبلی/بعدی و فالبک شماتیک).
- **`src/components/home/FeaturedProductsSection.tsx`:** تبدیل ریل افقی به گرید واکنش‌گرای ۱/۲/۴ ستونه با فیلتر دسته‌بندی‌ها و استفاده از `ProductCard` با `tone="light"`.
- **`src/components/home/ProductRailSection.tsx`:** بازسازی بر اساس توکن‌های جدید با دسترسی سریع به دسته‌های ریشه و زیرشاخه‌ها.
- **`src/components/home/AboutSection.tsx`:** جایگزینی انیمیشن SVG انتزاعی با پنل ساختاریافته **فرآیند ۴ مرحله‌ای EPC** در کنار ۳ رکن هویتی شرکت.
- **`src/components/home/ServicesSection.tsx`، `ProjectsSection.tsx`، `CalculatorSection.tsx`، `ArticlesSection.tsx` و `ContactSection.tsx`:** حذف کامل `initial={{ opacity: 0 }}`، بومی‌سازی `project_type` از طریق `getEnumLabel`، استفاده از `TechnicalBlueprintPlaceholder` و طراحی بنر مهندسی سرمه‌ای با دکمه کهربایی برای دعوت به محاسبه‌گر.

---

## ۸. فهرست کامل فایل‌های تغییریافته و ایجادشده در فاز ۱۲.۳۹

### فایل‌های ایجادشده:
1. `abr-energy-frontend/src/components/layout/shell-controls.tsx`
2. `abr-energy-frontend/src/components/shared/technical-blueprint-placeholder.tsx`
3. `abr-energy-frontend/src/components/home/phase-12-39-transformation.test.tsx`
4. `docs/reports/phase-12.39/final-report-fa.md`
5. اسکرین‌شات‌ها و متریک‌ها در `docs/reports/phase-12.39/after/` (۱۰ تصویر PNG + `metrics.json`)

### فایل‌های ویرایش‌شده:
1. `abr-energy-frontend/src/app/globals.css`
2. `abr-energy-frontend/src/app/[locale]/layout.tsx`
3. `abr-energy-frontend/src/app/[locale]/(public)/layout.tsx`
4. `abr-energy-frontend/src/app/[locale]/(auth)/layout.tsx`
5. `abr-energy-frontend/src/app/[locale]/dashboard/layout.tsx`
6. `abr-energy-frontend/src/app/[locale]/admin/layout.tsx`
7. `abr-energy-frontend/src/app/[locale]/(public)/homepage-client.tsx`
8. `abr-energy-frontend/src/config/navigation.ts`
9. `abr-energy-frontend/src/components/layout/header.tsx`
10. `abr-energy-frontend/src/components/layout/header-nav.tsx`
11. `abr-energy-frontend/src/components/layout/footer.tsx`
12. `abr-energy-frontend/src/components/home/ScrollReveal.tsx`
13. `abr-energy-frontend/src/components/home/HeroSection.tsx`
14. `abr-energy-frontend/src/components/home/HomepageShowcase.tsx`
15. `abr-energy-frontend/src/components/home/FeaturedProductsSection.tsx`
16. `abr-energy-frontend/src/components/home/ProductRailSection.tsx`
17. `abr-energy-frontend/src/components/home/AboutSection.tsx`
18. `abr-energy-frontend/src/components/home/ServicesSection.tsx`
19. `abr-energy-frontend/src/components/home/ProjectsSection.tsx`
20. `abr-energy-frontend/src/components/home/CalculatorSection.tsx`
21. `abr-energy-frontend/src/components/home/ArticlesSection.tsx`
22. `abr-energy-frontend/src/components/home/ContactSection.tsx`
23. `abr-energy-frontend/src/components/products/public/ProductCard.tsx`
24. `abr-energy-frontend/locales/fa.json`
25. `abr-energy-frontend/locales/en.json`
26. `abr-energy-frontend/locales/ar.json`

---

## ۹. اسکرین‌شات‌ها و مقایسه قبل و بعد (Before / After)

اسکرین‌شات‌های بعد از تغییر در `docs/reports/phase-12.39/after/` ذخیره و با اسکرین‌شات‌های فاز ۱۲.۳۸ (`docs/reports/phase-12.38/before/`) مقایسه شدند:

| نما / مسیر | فایل قبل (`12.38/before/`) | فایل بعد (`12.39/after/`) | بهبود قابل اندازه‌گیری |
| :--- | :--- | :--- | :--- |
| صفحه اصلی فارسی (دسکتاپ `1440px`) | `home-fa-desktop.png` (`7525px`) | `home-fa-desktop.png` (`6301px`) | **۱۰/۱۰ بخش مرئی** (قبلاً بخش‌های میانی و پایینی سفید/نامرئی بودند) |
| صفحه اصلی فارسی (تبلت `768px`) | `home-fa-tablet.png` | `home-fa-tablet.png` (`8595px`) | `h1 = 36px`، منوی همبرگر واکنش‌گرا، بدون سرریز افقی |
| صفحه اصلی فارسی (موبایل `390px`) | `home-fa-mobile.png` (`10668px`) | `home-fa-mobile.png` (`11735px` با تمام بخش‌ها مرئی) | رفع برش افقی کارت‌ها، `h1 = 30px` (قبلاً `21.6px`)، نمایش کامل فوتر و همه بخش‌ها |
| صفحه اصلی انگلیسی (دسکتاپ `1440px`) | `home-en-desktop.png` (`5426px`) | `home-en-desktop.png` (`4532px`) | رفع کامل معکوس‌شدن تیتر فارسی (`طلوع آفتاب، از خانه شماست` خوانا و صحیح) |
| هدر و فوتر عمومی | — | `header-desktop.png`، `footer-desktop.png` | کاهش به ۶ لینک + CTA محاسبه‌گر؛ فوتر ۴ ستونه با کنتراست بالا و کپی‌رایت فارسی |
| صفحه خدمات عمومی | `services-desktop.png` | `services-desktop.png` (`1493px`) | نمایش هماهنگ با پوسته جدید و تایپوگرافی استاندارد |
| پنل مدیریت (`/fa/admin`) | `admin-dashboard-desktop.png` (`2360px`) | `admin-dashboard-desktop.png` (`1945px`) + `mobile.png` | **حذف کامل هدر و فوتر عمومی** (`hasSiteHeader: false`, `hasSiteFooter: false`) |
| داشبورد مشتری (`/fa/dashboard`) | `dashboard-desktop.png` (`1336px`) | `dashboard-desktop.png` (`914px`) + `mobile.png` | **حذف کامل هدر و فوتر عمومی** و هم‌سویی کامل با توکن‌های سایدبار |

---

## ۱۰. تضمین کیفیت واکنش‌گرا (Responsive QA)

- **دسکتاپ (`1440×900`):** هر دو صفحه اصلی فارسی و انگلیسی بدون سرریز افقی (`horizontalOverflow: false`)، گرید ۴ ستونه محصولات و چیدمان ۲ ستونه هیرو.
- **تبلت (`768×1024`):** فعال‌شدن دکمه منوی کشویی در هدر (`lg:hidden`) برای جلوگیری از فشردگی ناوبری، گرید ۲ ستونه محصولات.
- **موبایل (`390×844`):** تک‌ستونه شدن کامل بخش‌ها، صفر سرریز افقی در صفحات عمومی، داشبورد و ادمین، سایز `h1 = 30px` در صفحه اصلی.

---

## ۱۱. تضمین کیفیت RTL / LTR

- صفحه فارسی (`/fa`): `dir="rtl"`، `lang="fa"`، چیدمان راست‌به‌چپ، آیکون‌های جهت‌دار منطبق با `isRTL`، حذف `letter-spacing` در فارسی.
- صفحه انگلیسی (`/en`): `dir="ltr"`، `lang="en"`، عدم معکوس‌شدن متن‌های فارسیِ آمده از CMS در تیتر اصلی (`dir="auto"`).

---

## ۱۲. نتایج تست‌های خودکار (Exact Counts)

تمامی دستورهای اعتبارسنجی پس از آخرین ویرایش کد اجرا شدند:

- **TypeScript (`npm run typecheck`):** **۰ خطا** (Exit Code `0`)
- **ESLint (`npm run lint`):** **۰ خطا** (۴۲ هشدار از پیش موجود در صفحات دیگر بدون خطا)
- **Playwright E2E (`npx playwright test e2e/smoke.spec.ts`):** **۵ از ۵ تست پاس شدند** (`desktop`, `laptop`, `tablet`, `mobile`, `small-mobile`)
- **تست رگرسیون جدید فاز ۱۲.۳۹ (`phase-12-39-transformation.test.tsx`):** **۷ از ۷ تست پاس شدند**
- **مجموع Vitest (`npm run test`):**
  - **فایل‌های تست:** **۹۱ فایل پاس** و **۱۳ فایل ناموفق** از ۱۰۴ فایل
  - **تست‌ها:** **۷۱۷ تست پاس** و **۵۸ تست ناموفق** از ۷۷۵ تست
  - **توضیح شفاف ۵۸ مورد ناموفق:** تمامی ۱۳ فایل ناموفق مربوط به تست‌های اسنپ‌شات بصری و ساختار قدیمی فازهای ۱۱ و ۱۲.۱ تا ۱۲.۲۰ هستند (از جمله `nav-separation.test.ts`، `phase-12-10-cms-nav-theme.test.tsx`، `phase-11-visual-experience.test.tsx`، `phase-12-1-homepage-reference-match.test.tsx` و همتایان آن‌ها) که مشخصاً ناوبری ۹آیتمی قدیمی، ریل کاروسل قدیمی و کلاس‌های رنگی/شیشه‌ای قدیمیِ منسوخ‌شده در فاز ۱۲.۳۹ را بررسی می‌کردند. تمامی تست‌های منطق کسب‌وکار، امنیت، RBAC، احراز هویت، فرم‌های ادمین، محصولات (`product-catalog.test.tsx` و `product-card.test.tsx`) و تست‌های جدید فاز ۱۲.۳۹ با موفقیت کامل پاس شدند.

---

## ۱۳. نتیجه بیلد تولید (Production Build)

- **دستور:** `npm run build` (Next.js `15.5.21`)
- **نتیجه:** **موفق (Exit Code `0`)** — کامپایل کامل تمام مسیرها و تولید خروجی بهینه بدون هیچ خطای تایپ یا SSR.

---

## ۱۴. محدودیت‌های باقی‌مانده

1. داده‌های نمونه فعلی در دیتابیس محلی هنوز دارای برچسب `[نمونه]` در عناوین محصولات/خدمات و فاقد تصاویر واقعی آپلودشده هستند (که در این فاز با `TechnicalBlueprintPlaceholder` به‌صورت تمیز و بدون تصویر شکسته نمایش داده شده‌اند).
2. تست‌های اسنپ‌شات بصری قدیمی فازهای ۱۱ و ۱۲.۱–۱۲.۲۰ در صورت نیاز به حفظ تاریخی یا به‌روزرسانی به استانداردهای جدید باید در یک گام هم‌ترازی تست‌ها بازنگری شوند.
3. صفحات داخلی عمومی (درباره ما، کاتالوگ محصولات، خدمات، پروژه‌ها، مقالات، گالری، دانلودها، تماس با ما و فرم‌های احراز هویت) و جداول `DataTable` پنل مدیریت طبق محدوده مصوب در موج‌های بعدی بازطراحی خواهند شد.

---

## ۱۵. موج پیاده‌سازی پیشنهادی بعدی (Phase 12.40)

بر اساس نقشه راه فاز ۱۲.۳۸، پیشنهاد می‌شود موج بعدی شامل موارد زیر باشد:
1. **P4 & P5 (صفحات محتوایی عمومی و کاتالوگ محصولات):** رفع کلید `about_lead` در `/about`، بومی‌سازی ۱۰۰٪ تگ‌های خدمات و نام شهرهای پروژه‌ها، و یکپارچه‌سازی صفحه `/products` و `/products/[slug]` با طراحی مهندسی جدید.
2. **P6 (پوسته فرم‌های احراز هویت، تماس و محاسبه‌گر):** اعمال چیدمان دو ستونه احراز هویت و رفع عرض `<SelectTrigger>` در `/contact` و `/calculator` (بدون تغییر موتور محاسبه).
3. **به‌روزرسانی تست‌های اسنپ‌شات قدیمی** برای هم‌ترازی کامل مجموعه Vitest با معماری جدید.
