# گزارش نهایی فاز ۱۲.۴۲ — تجربه محیطی صفحه اصلی، هویت برند و بنیاد راه‌اندازی چندزبانه

**وضعیت نهایی:** `COMPLETE`  
**پروژه:** ابر انرژی (`AbrEnergy` / `AbarEnergy`)  
**شاخه Git:** `master`  
**تاریخ اجرا:** ۲۱ آبان ۱۴۰۵ (`2026-11-12`)

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز ۱۲.۴۲، صفحه اصلی وب‌سایت عمومی ابر انرژی (`/[locale]`) بدون دست‌کاری در صفحات مدیریت، داشبورد مشتری، منطق بک‌اند یا موتور محاسبه‌گر خورشیدی، در سه محور اصلی ارتقا یافت:
1. **هویت برند برگرفته از لوگوی واقعی ابر انرژی:** پالت سبز رسمی لوگو (`#086634`)، سبز مهندسی عمیق (`#064B2B`)، سیاه فنی (`#080B09`) و سطوح سبز بسیار ملایم (`#EAF4EE`، `#F4F8F5`) در قالب اسکوپ انحصاری `.homepage-experience` اعمال شد.
2. **تجربه محیطی و تعاملی انحصاری صفحه اصلی:** لایه جدید `HomepageAmbientLayer` شامل هاله نور چندلایه سبز، موج و ریپل‌های مینیمال واکنش‌گرا به توقف و حرکت اشاره‌گر روی بوم `<canvas>`، پارالاکس اسکرول مبتنی بر متغیر CSS (`--hp-scroll-y` بدون ریرندر React)، ذرات نوری ملایم و بازطراحی ویترین شناور هیرو (`HomepageShowcase`) پیاده‌سازی شد.
3. **راه‌اندازی واقعی نسخه سه‌زبانه صفحه اصلی (`fa` / `en` / `ar`):** سوئیچر زبان برای هر سه زبان فعال شد، نشت متون تک‌زبانه فارسی CMS به نسخه‌های انگلیسی و عربی برطرف شد، متادیتای سئو و جهت `RTL/LTR` برای هر سه زبان تنظیم و در مرورگر واقعی راستی‌آزمایی شد.

---

## ۲. وضعیت اولیه گیت (Initial Git State)

- **شاخه فعال:** `master` (همگام با `origin/master`)
- **آخرین کامیت پیش از فاز:** `161bec0 chore(branding): finalize brand favicon icons and remove next placeholders`
- **تغییرات پیشین کاربر:** تمامی تغییرات ثبت‌نشده قبلی در بک‌اند، فرانت‌اند و گزارش‌های فازهای قبل دست‌نخورده حفظ شدند و هیچ دستور مخرب، `commit` یا `push` اجرا نشد.
- **اسناد خام:** [git-status.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/git-status.txt) و [git-log.txt](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/git-log.txt)

---

## ۳. محدوده و جزئیات پیاده‌سازی (Scope & Implementation Details)

- بازرسی تاریخچه گیت نشان داد کامپوننت‌های قبلی (`MouseRipple`، `CursorGlow`، `GradientMesh`، `FloatingParticles`، `ParallaxSection` و `FloatingVisuals`) در فاز ۱۲.۳۹ از `homepage-client.tsx` جدا شده بودند، اما به جای بازگرداندن پیاده‌سازی پرهزینه قبلی (ساخت DOM در `setInterval` و `elementFromPoint` در هر فریم)، معماری یکپارچه و بهینه `HomepageAmbientLayer` طراحی و جایگزین شد.
- تمامی افکت‌های محیطی، اسکرول پارالاکس و پالت اسکوپ‌شده دقیقاً به ریشه صفحه اصلی (`[data-testid="homepage-experience-root"]`) محدود شدند و هیچ تأثیری بر `/admin`، `/dashboard`، `/login`، `/calculator` و سایر صفحات عمومی ندارند.

---

## ۴. پالت برند برگرفته از لوگو (Logo-Driven Brand Palette)

بر اساس لوگوی رسمی (`abr-energy-frontend/public/abar-energy-logo.png`):
- سبز اصلی برند: `#086634` (`--hp-brand-green`)
- سبز مهندسی عمیق: `#064B2B` (`--hp-brand-deep`)
- سبز تیره: `#033A22` (`--hp-brand-dark`)
- سطح سبز ملایم: `#EAF4EE` (`--hp-brand-soft`)
- سطح روشن سبز: `#F4F8F5` (`--hp-brand-surface`)
- سیاه فنی: `#080B09` (`--hp-tech-black`)
- زغالی خنثی: `#202923` و خاکستری خنثی: `#68736C`
- در حالت تاریک (`.dark .homepage-experience`) از سبز زمردی `#10B981` در کنار `#086634` و `#0F1A14` با کنتراست بالا استفاده شد.

---

## ۵. معماری پس‌زمینه محیطی صفحه اصلی (Homepage Background Architecture)

- کامپوننت [HomepageAmbientLayer.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/HomepageAmbientLayer.tsx) با ویژگی‌های `aria-hidden="true"` و `pointer-events-none` در لایه `z-[1]` درون `homepage-experience-root` قرار دارد و تمام بخش‌های صفحه اصلی در لایه `z-[2]` با پس‌زمینه نیمه‌شفاف (`bg-background/55`، `bg-background/60` و `bg-surface-subtle/75`) روی آن می‌نشینند.
- سه گوی نورانی سبز با فیلتر محو نرم (`.hp-ambient-orb-1` تا `.hp-ambient-orb-3`) و ۲۲ ذره نوری کم‌شدت همراه با خط افق مهندسی، حس عمق و اتمسفر اختصاصی AbrEnergy را بدون ایجاد شلوغی بصری فراهم می‌کنند.

---

## ۶. تعامل موج واکنش‌گرا به اشاره‌گر (Pointer-Reactive Minimal Wave)

- در دسکتاپ دارای اشاره‌گر دقیق (`pointer: fine` و عرض `>= 768px` و غیرفعال بودن `prefers-reduced-motion`):
  - یک هاله نوری سبز نرم (`240px`) با حرکت نرم (`lerp`) اشاره‌گر را دنبال می‌کند.
  - پس از توقف اشاره‌گر در یک نقطه (`> 340ms`)، حلقه‌های موجی هم‌مرکز ظریف (`.arc` دوحلقه هماهنگ با `lineWidth` بین `0.75` تا `1.1px` و محوشدن تدریجی تا شعاع `68px`) تولید می‌شوند.
  - در مرورگر واقعی وجود `42,567` پیکسل غیرصفر روی `<canvas>` در زمان توقف اشاره‌گر ثبت شد.
- در موبایل/دستگاه‌های لمسی (`data-motion-mode="touch"`) و حالت کاهش حرکت (`data-motion-mode="reduced"`) بوم تعاملی غیرفعال شده و هاله ایستا نمایش داده می‌شود.

---

## ۷. رفتار واکنش‌گرا به اسکرول (Scroll-Responsive Behavior)

- شنودگر `scroll` با حالت `passive: true` و زمان‌بندی `requestAnimationFrame` مقدار اسکرول را مستقیماً به متغیر CSS `--hp-scroll-y` روی ریشه صفحه اصلی منتقل می‌کند (بدون هیچ‌گونه ریرندر React).
- لایه‌های نوری با ضرایب متفاوت (`-0.055`، `+0.04`، `-0.03`) جابه‌جایی بسیار آرام دارند؛ در آزمون مرورگر تغییر `--hp-scroll-y` از `0px` به `1200px` بدون هیچ‌گونه پرش چیدمان ثبت شد.

---

## ۸. ارتقای ویترین شناور هیرو (Hero Visual Improvements)

در [HomepageShowcase.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/home/HomepageShowcase.tsx):
- افزودن هاله نوری سبز و خورشیدی `.hp-hero-showcase-aura` در پشت ویترین.
- افزودن قاب مختصات مهندسی (`ABRENERGY • PV / EPC` و `SOLAR ARCHITECTURE`)، نوار گرادیان سبز-سیاه لوگو در لبه بالایی کارت، گوشه‌های علامت‌گذاری دقیق و سایه چندلایه سبز-سیاه.
- حرکت شناور آرام (`.hp-hero-float`، غیرفعال در `prefers-reduced-motion`) و تیلت سه‌بعدی ظریف هنگام هاور اشاره‌گر در دسکتاپ.
- پشتیبانی از نمایش تصاویر واقعی محصولات/ویژوال‌های CMS و فالبک شماتیک مهندسی `TechnicalBlueprintPlaceholder` روی سطح گرادیان سبز روشن.

---

## ۹ تا ۱۱. نتایج صفحه اصلی به تفکیک زبان (`fa` / `en` / `ar`)

- **فارسی (`fa` — `RTL`):** عنوان `طلوع آفتاب، از خانه شماست`، دکمه‌های سبز برند `#086634`، برچسب‌های بومی‌سازی‌شده `فرآیند EPC` / `۴ مرحله` در بخش درباره ما، و نمایش فوتر سه‌زبانه.
- **انگلیسی (`en` — `LTR`):** عنوان `Sunrise starts at your home`، دکمه‌های `Browse products` و `Calculate Solar System`، عنوان بخش‌ها و فرآیند `End-to-End EPC Delivery` (`4 STAGES`)، و متادیتای `en_US` بدون هیچ‌گونه عبارت فارسی جامانده از CMS تک‌زبانه.
- **عربی (`ar` — `RTL`):** عنوان `شروق الشمس، من منزلك`، دکمه‌های `عرض المنتجات` و `احسب نظامك الشمسي`، عنوان بخش‌ها و فرآیند `سير العمل الهندسي والتنفيذي` (`4 مراحل`)، و متادیتای `ar_SA` با چیدمان راست‌به‌چپ تمیز.

---

## ۱۲. راستی‌آزمایی RTL/LTR و سوئیچر زبان

- اسکریپت inline در [layout.tsx](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/layout.tsx) مسیر URL را پیش از هیدراتاسیون بررسی می‌کند تا در ورود مستقیم به `/en` یا `/ar` نیز `lang` و `dir` بلافاصله بدون پرش تنظیم شوند.
- در تست واقعی مرورگر، تغییر زبان از `/fa` به `/en` (`dir="ltr"`, `lang="en"`) و سپس به `/ar` (`dir="rtl"`, `lang="ar"`) با موفقیت انجام شد.

---

## ۱۳ و ۱۴. کنترل کیفی واکنش‌گرا و مقایسه قبل/بعد

- تمام ۹ ترکیب زبان × ابعاد (`1440px`، `768px`، `390px`) در مرورگر واقعی با `horizontalOverflow: false` ثبت و بررسی شدند.
- مهم‌ترین تفاوت قبل و بعد: در تصاویر `before/home-en-desktop-hero.png` نسخه انگلیسی به اشتباه متون فارسی CMS («طلوع آفتاب، از خانه شماست»، «مشاهده محصولات») را نمایش می‌داد، پس‌زمینه کاملاً تخت بود و ویترین هیرو فاقد هاله و عمق بود؛ در `after/` تمام متون سه‌زبانه، هاله سبز برند، ویترین شناور و تعامل موجی اشاره‌گر به‌وضوح مشاهده و تأیید شدند.
- فهرست کامل تصاویر: [screenshot-inventory.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/screenshot-inventory.md) و متریک‌ها: [browser-qa-metrics.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/browser-qa-metrics.json).

---

## ۱۵. فهرست کامل فایل‌های تغییریافته و ایجادشده

### فایل‌های ایجادشده:
1. `abr-energy-frontend/src/components/home/HomepageAmbientLayer.tsx`
2. `abr-energy-frontend/src/components/home/phase-12-42-homepage-ambient-multilingual.test.tsx`
3. `docs/reports/phase-12.42/final-report-fa.md`
4. `docs/reports/phase-12.42/evidence/localization-backlog-fa.md`
5. `docs/reports/phase-12.42/evidence/screenshot-inventory.md`
6. `docs/reports/phase-12.42/evidence/browser-qa-metrics.json` و لاگ‌های `vitest.log`، `typecheck.log`، `eslint.log`، `next-build.log`، `git-status.txt`، `git-log.txt`
7. ۱۸ اسکرین‌شات قبل در `docs/reports/phase-12.42/before/` و ۲۱ اسکرین‌شات بعد در `docs/reports/phase-12.42/after/`

### فایل‌های ویرایش‌شده:
1. `abr-energy-frontend/src/app/globals.css`
2. `abr-energy-frontend/src/app/layout.tsx`
3. `abr-energy-frontend/src/app/[locale]/(public)/page.tsx`
4. `abr-energy-frontend/src/app/[locale]/(public)/homepage-client.tsx`
5. `abr-energy-frontend/src/i18n/config.ts`
6. `abr-energy-frontend/src/lib/homepage.ts`
7. `abr-energy-frontend/src/components/home/index.ts`
8. `abr-energy-frontend/src/components/home/HomepageShowcase.tsx`
9. `abr-energy-frontend/src/components/home/HeroSection.tsx`
10. `abr-energy-frontend/src/components/home/FeaturedProductsSection.tsx`
11. `abr-energy-frontend/src/components/home/ProductRailSection.tsx`
12. `abr-energy-frontend/src/components/home/AboutSection.tsx`
13. `abr-energy-frontend/src/components/home/ServicesSection.tsx`
14. `abr-energy-frontend/src/components/home/CalculatorSection.tsx`
15. `abr-energy-frontend/src/components/home/ProjectsSection.tsx`
16. `abr-energy-frontend/src/components/home/ArticlesSection.tsx`
17. `abr-energy-frontend/src/components/home/ContactSection.tsx`
18. `abr-energy-frontend/src/components/layout/footer.tsx`
19. `abr-energy-frontend/src/components/home/homepage.test.tsx`
20. `abr-energy-frontend/src/config/navigation-cms.test.ts`
21. `abr-energy-frontend/src/lib/public-catalog-locale.test.ts`

---

## ۱۶ و ۱۷. نتایج تست‌های خودکار و لاگ‌های خام

| بررسی | نتیجه | جزئیات | لاگ خام |
| :--- | :--- | :--- | :--- |
| **Vitest** | `PASS` (کد خروج `0`) | **۱۰۶ فایل تست، ۷۸۸ تست پاس‌شده** (شامل ۸ تست جدید فاز ۱۲.۴۲) | [vitest.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/vitest.log) |
| **TypeScript (`tsc --noEmit`)** | `PASS` (کد خروج `0`) | بدون خطای تایپ | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/typecheck.log) |
| **ESLint** | `PASS` (کد خروج `0`) | بدون خطای لینت | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/eslint.log) |
| **Next.js Production Build** | `PASS` (کد خروج `0`) | بیلد تولیدی کامل بدون خطا | [next-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/next-build.log) |
| **Playwright Browser QA** | `PASS` (کد خروج `0`) | ۹ ترکیب viewport/زبان + تست dwell، اسکرول، کلیک، کاهش حرکت و جداسازی | [browser-qa-metrics.json](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/browser-qa-metrics.json) |

---

## ۱۸. مسائل شناخته‌شده و محدودیت‌ها (Known Issues & Limitations)

- **داده موجودیت‌های پویا در بک‌اند Django:** رکوردهای پویا در دیتابیس (مانند عنوان محصولات، خدمات، پروژه‌ها و مقالات) در حال حاضر در مدل‌های بک‌اند به‌صورت تک‌زبانه فارسی ذخیره می‌شوند؛ بنابراین در صورت وجود رکوردهای فارسی در دیتابیس، عنوان همان آیتم‌های پویا در `/en` و `/ar` نیز فارسی نمایش داده می‌شود تا زمانی که فیلدهای چندزبانه در Django یا پنل مدیریت اضافه شوند.

---

## ۱۹. بک‌لاگ باقیمانده چندزبانه‌سازی (Remaining Multilingual Backlog)

جزئیات کامل اولویت‌بندی‌شده (صفحات عمومی اصلی، محاسبه‌گر و احراز هویت، صفحات محتوا، داشبورد مشتری و پنل مدیریت) در فایل [localization-backlog-fa.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.42/evidence/localization-backlog-fa.md) مستند شده است.

---

## ۲۰. حکم نهایی تکمیل (Final Completion Verdict)

**وضعیت: `COMPLETE`** — تمام معیارهای Definition of Done شامل بازسازی تجربه محیطی انحصاری صفحه اصلی، افکت موج اشاره‌گر، هاله سبز برند برگرفته از لوگو، حرکت اسکرول پارالاکس، ارتقای ویترین شناور هیرو، پیاده‌سازی سه‌زبانه صفحه اصلی (`fa`/`en`/`ar`)، شواهد مرورگر واقعی، تست‌های خودکار و بیلد تولیدی با موفقیت تأیید شدند.
