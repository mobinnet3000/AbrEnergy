# گزارش نهایی فاز 12.36 — مستندسازی جامع، آموزش نقش‌ها و پایگاه دانش محصول ابر انرژی

**پروژه:** ابر انرژی (AbrEnergy)  
**شاخه و کامیت پایه:** `master` @ `161bec0`  
**تاریخ گزارش:** ۲۲ آبان ۱۴۰۵ (12 نوامبر 2026)  
**وضعیت نهایی:** **COMPLETE (تکمیل‌شده با شواهد فیزیکی و ممیزی تاییدشده)**

---

## ۱. خلاصه اجرایی (Executive Summary)

در فاز 12.36، بسته کامل مستندات آموزشی، کاربری، عملیاتی و فنی پلتفرم ابر انرژی بر پایه بازرسی مستقیم کد منبع بک‌اند (Django 5.2 / DRF)، فرانت‌اند (Next.js 15 App Router)، مجوزهای واقعی RBAC، مدل‌های دیتابیس PostgreSQL و اسکرین‌شات‌های واقعی مرورگر تولید شد.  
تمامی مستندات به صورت دوزبانه (**فارسی RTL** و **انگلیسی LTR**) و در هر دو قالب **Markdown (`.md`)** و **Microsoft Word (`.docx`)** تحویل داده شده‌اند. موتور محاسبه‌گر خورشیدی مطابق دستور، دست‌نخورده باقی مانده و وضعیت آن به همراه نیازمندی‌های کارفرما به عنوان **PENDING CLIENT INPUT** مستند گردیده است.

---

## ۲. اهداف فاز
1. کشف دقیق ساختار واقعی سامانه، ۹۵ اندپوینت API، ۹ نقش کاربری (`UserRole`) و ناهمخوانی‌های فرانت‌اند/بک‌اند.
2. تولید راهنمای عمومی کاربران، راهنمای عملیات مدیران، ماتریس دسترسی‌ها و ۹ راهنمای اختصاصی برای تمامی ۹ نقش.
3. مستندسازی گردش‌کارهای پایان‌به‌پایان با نمودارهای Mermaid، پایگاه دانش FAQ و مستندات فنی و نگهداری.
4. ثبت اسکرین‌شات‌های واقعی از تمام نقش‌ها و صفحات در مرورگر Chromium بدون دستکاری داده‌های پایدار دیتابیس.
5. ارائه تمامی مستندات در دو زبان انگلیسی و فارسی (RTL) و دو فرمت `.md` و `.docx`.
6. اجرای سوئیت‌های آزمون (Pytest، Vitest، Typecheck، ESLint، Build، Playwright E2E) و ممیزی لینک‌ها و فایل‌ها.

---

## ۳. وضعیت پایه مخزن (Actual Repository Baseline)
- **شاخه فعال:** `master` (کامیت `161bec0` — `chore(branding): finalize brand favicon icons and remove next placeholders`).
- **تغییرات قبلی حفظ‌شده:** تمامی فایل‌های modified و untracked موجود در مخزن پیش از شروع فاز بدون تغییر مخرب یا `git reset` حفظ شده‌اند.
- **پایگاه داده توسعه (`abrenv_db`):** ۴ کاربر پایه (`customer@abrenv.com`، `content@abrenv.com`، `admin@abrenv.com`، `asd@asd.asd`)؛ کاربران موقت ایجادشده در حین تصویربرداری بلافاصله پاکسازی شدند (`Remaining users: 4`).

---

## ۴. نقش‌های کشف‌شده (All Discovered Roles)
در فایل [choices.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/choices.py) دقیقاً **۹ نقش ثبت‌شده** به همراه **بازدیدکننده مهمان (`Anonymous`)** شناسایی شد:
`super_admin`، `website_admin`، `content_manager`، `product_manager`، `support_manager`، `seo_manager`، `engineer`، `analyst` و `customer`.  
*(نقش فرضی `corporate_customer` در کد منبع وجود ندارد).*

---

## ۵. تحلیل نقش‌ها و مجوزها (Role & Permission Analysis)
- مرجع حقیقت بک‌اند: [permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py) و `IsSeoAccess` در [seo.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/core/api/v1/views/seo.py).
- **مغایرت‌های تاییدشده UI در برابر API** (ثبت‌شده در [role-matrix-fa.md](../../user-guides/role-matrix-fa.md) و [ui-ux-findings-fa.md](../../user-guides/technical/ui-ux-findings-fa.md)):
  - اکثر آیتم‌های سایدبار در `navigation.ts` فاقد فیلتر `roles` هستند.
  - `GET` در `ArticleListView`، `ServiceListView` و `ProjectListView` در صورت احراز هویت هر کاربر (حتی `customer`) فیلتر وضعیت منتشرشده را اعمال نمی‌کند.
  - `canManageHomepage` به `seo_manager` و `canWriteContent` در داشبورد به `product_manager` دسترسی UI می‌دهند در حالی که بک‌اند `403` برمی‌گرداند.

---

## ۶. فهرست راهنماهای تولیدشده (`.md` و `.docx` در FA و EN)
- **مرکز مستندات:** `docs/user-guides/README.md`, `README-fa.{md,docx}`, `README-en.{md,docx}`
- **راهنمای عمومی و ماتریس‌ها:** `general-user-guide-{fa,en}.{md,docx}`, `role-matrix-{fa,en}.{md,docx}`, `feature-inventory-{fa,en}.{md,docx}`, `admin-operations-guide-{fa,en}.{md,docx}`
- **۹ راهنمای اختصاصی نقش‌ها (`docs/user-guides/role-guides/`):**
  - `super-admin-guide-{fa,en}.{md,docx}`
  - `website-admin-guide-{fa,en}.{md,docx}`
  - `content-manager-guide-{fa,en}.{md,docx}`
  - `product-manager-guide-{fa,en}.{md,docx}`
  - `support-manager-guide-{fa,en}.{md,docx}`
  - `seo-manager-guide-{fa,en}.{md,docx}`
  - `engineer-guide-{fa,en}.{md,docx}`
  - `analyst-guide-{fa,en}.{md,docx}`
  - `customer-guide-{fa,en}.{md,docx}`
- **پایگاه دانش FAQ:** `docs/user-guides/faq/faq-{fa,en}.{md,docx}`

---

## ۷. گردش‌کارهای مستندشده
۶ گردش‌کار اصلی پایان‌به‌پایان در [workflows-guide-fa.md](../../user-guides/workflows/workflows-guide-fa.md) (و نسخه `-en` + `.docx`) با نمودارهای Mermaid مستند شدند:
`WF-01` (احراز هویت)، `WF-02` (تولید و انتشار محتوا و صفحه اصلی)، `WF-03` (کاتالوگ محصولات و دانلود PDF)، `WF-04` (تماس و ارجاع استعلام پروژه)، `WF-05` (سئو/GEO و ممیزی)، و `WF-06` (ماشین‌حساب موقت).

---

## ۸. مستندات فنی تحویل‌شده
- [technical-documentation-fa.md](../../user-guides/technical/technical-documentation-fa.md) و `-en` + `.docx`
- [calculator-deferred-spec-fa.md](../../user-guides/technical/calculator-deferred-spec-fa.md) و `-en` + `.docx`
- [ui-ux-findings-fa.md](../../user-guides/technical/ui-ux-findings-fa.md) و `-en` + `.docx`

---

## ۹. سیاهه اسکرین‌شات‌ها (Screenshot Inventory)
در مجموع **۵۵ اسکرین‌شات واقعی** با Playwright Chromium روی سرور زنده (`localhost:3000` + `127.0.0.1:8000`) در `docs/user-guides/assets/screenshots/` ثبت شد:
- `general/` (۱۴ فایل: صفحات عمومی دسکتاپ و موبایل + صفحات احراز هویت)
- `customer/` (۵ فایل: داشبورد، پروفایل، اعلان‌ها، محاسبات، نمای موبایل)
- `super_admin/` (۶ فایل)، `website_admin/` (۶ فایل)، `content_manager/` (۶ فایل)، `product_manager/` (۴ فایل)، `support_manager/` (۴ فایل)، `seo_manager/` (۴ فایل)، `engineer/` (۳ فایل)، `analyst/` (۳ فایل).

---

## ۱۰. ماتریس پوشش مستندات
ماتریس کامل ممیزی پوشش نقش‌ها، ماژول‌ها و گردش‌کارها در [coverage-matrix-fa.md](coverage-matrix-fa.md) (و `-en` + `.docx`) ثبت شده است.

---

## ۱۱. دستورات آزمون و نتایج واقعی
| آزمون | دستور اجرا | نتیجه دقیق |
|---|---|---|
| **Backend Pytest** | `python -m pytest` (در `AbrEnergy/`) | **339 passed** in 12.70s (0 failed) |
| **Frontend Vitest** | `npm test` (در `abr-energy-frontend/`) | **102 test files passed, 763 passed** in 73.85s |
| **Playwright E2E** | `npx playwright test --project=desktop e2e/smoke.spec.ts e2e/phase-12.35-admin-e2e.spec.ts e2e/phase-12.35.3-browser-crud.spec.ts` | **18 passed** in 1.1m (0 failed) |

---

## ۱۲. نتایج بیلد و اعتبارسنجی کیفیت
| بررسی | دستور اجرا | نتیجه دقیق |
|---|---|---|
| **TypeScript Typecheck** | `npm run typecheck` | **PASS** (0 errors) |
| **ESLint** | `npm run lint` | **PASS** (0 errors, 43 warnings) |
| **Next.js Production Build** | `npm run build` | **PASS** (Compiled successfully in 29.3s) |
| **تولید و اعتبارسنجی `.docx` و لینک‌ها** | `python scripts/build_bilingual_docx.py` + اسکریپت ممیزی | در بخش ۱۹ با خروجی قطعی تایید شده است |

---

## ۱۳. مشکلات و شکاف‌های کشف‌شده
1. نشت پیش‌نویس در `GET` مقالات، خدمات و پروژه‌ها برای کاربران احرازهویت‌شده عادی (`UX-SEC-01`).
2. نبود فیلتر `roles` در بسیاری از آیتم‌های منوی `navigation.ts` (`UX-RBAC-02`).
3. نمایش علامت `$` در `/dashboard/calculations` برای مبالغ `IRR` (`UX-CALC-03`).
4. ناهمخوانی گاردهای `canManageHomepage` و `canWriteContent` در فرانت‌اند (`UX-RBAC-04`, `UX-RBAC-05`).
5. عدم ارسال ایمیل در اندپوینت `/api/v1/auth/password-reset/` (`UX-AUTH-06`).
6. نبود اسکریپت‌های پشتیبان‌گیری/بازیابی خودکار و نبود سرویس فرانت‌اند/TLS در `docker-compose.prod.yml`.

---

## ۱۴. اصلاحات انجام‌شده در کد محصول
مطابق محدوده فاز، **هیچ تغییری در منطق تجاری، محاسبه‌گر یا سیاست‌های امنیتی کد محصول داده نشد.** تنها اسکریپت تولید خودکار `.docx` دوزبانه (`scripts/build_bilingual_docx.py`) و فایل‌های مستندات تحت `docs/` ایجاد شدند.

---

## ۱۵. محدودیت‌های شناخته‌شده
- **خروجی PDF:** ابزارهای `pandoc` و LibreOffice (`soffice`) در محیط ویندوز نصب نیستند؛ بنابراین مطابق بخش ۱۱ دستورالعمل، برای جلوگیری از تحویل PDF معیوب RTL، فایل‌های قابل ویرایش Markdown (`.md`) و Word با تنظیم کامل RTL (`w:bidi` + `w:bidiVisual` + `Vazirmatn`) به عنوان خروجی قطعی و سالم تحویل شدند.

---

## ۱۶. موارد ماشین‌حساب (صراحتاً معوق — PENDING CLIENT INPUT)
هیچ فرمول یا ضریبی تغییر داده نشد. وضعیت فعلی (`calculate_off_grid` با ثابت‌های آزمایشی) و فهرست ۱۰گانه اقلام مورد نیاز از کارفرما در [calculator-deferred-spec-fa.md](../../user-guides/technical/calculator-deferred-spec-fa.md) مستند گردیده است.

---

## ۱۷. یافته‌های UI/UX برای فاز طراحی آتی
کلیه ۸ مورد یافته‌شده با اولویت‌بندی در [ui-ux-findings-fa.md](../../user-guides/technical/ui-ux-findings-fa.md) ثبت شده است.

---

## ۱۸. کارهای باقی‌مانده (برای فازهای بعدی)
1. دریافت مشخصات رسمی محاسبه‌گر از کارفرما و اجرای فاز اختصاصی موتور محاسبات.
2. رفع موارد `UX-SEC-01` تا `UX-L10N-08` در فاز بهینه‌سازی بصری و دسترسی.
3. پیاده‌سازی سرویس ایمیل بازیابی رمز عبور و تکمیل استقرار/پشتیبان‌گیری پروداکشن.

---

## ۱۹. وضعیت نهایی و شواهد
- **وضعیت فاز 12.36:** **COMPLETE**
- تمامی فایل‌های `.md` و `.docx` (فارسی RTL و انگلیسی LTR)، ۵۵ اسکرین‌شات واقعی، لینک‌های داخلی، و تمام سوئیت‌های آزمون و بیلد به صورت عینی روی دیسک راستی‌آزمایی شدند.
