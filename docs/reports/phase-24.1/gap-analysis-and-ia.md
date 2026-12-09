# تحلیل شکاف (Gap Analysis) و معماری اطلاعات نهایی (`docs/`) — Phase 24.1

**تاریخ:** 2026-12-08  
**مبنای استخراج:** بررسی مستقیم `AbrEnergy/` (Backend) و `abr-energy-frontend/` (Frontend) و گزارش‌های `docs/reports/phase-23*` و `phase-23.5/`.

---

## ۱. حقیقت استخراج‌شده از پیاده‌سازی فعلی کد

### ۱.۱ نقش‌های واقعی سامانه (`AbrEnergy/apps/users/choices.py`)
سامانه دقیقاً دارای **۹ نقش ثبت‌شده** (+ بازدیدکننده مهمان `Anonymous`) است و هیچ نقش پنهان یا اضافه‌ای در کد وجود ندارد:
1. `super_admin` — مدیر ارشد سیستم
2. `website_admin` — مدیر وب‌سایت
3. `content_manager` — مدیر محتوا
4. `product_manager` — مدیر محصولات
5. `support_manager` — مدیر پشتیبانی
6. `seo_manager` — مدیر سئو
7. `engineer` — مهندس فنی
8. `analyst` — تحلیل‌گر داده (فقط‌خواندنی)
9. `customer` — مشتری / کاربر عادی (پیش‌فرض ثبت‌نام)

### ۱.۲ کلاس‌های مجوز Backend (`permissions.py`, `catalog.py`, `seo.py`)
۱۳ کلاس مجوز تاییدشده از کد:
- `IsSuperAdmin`, `IsAdminUser`, `IsContentManager`, `IsEngineer`, `IsProductManager`, `IsSupportManager`, `IsSEOManager`, `IsStaffOrAnalyst`, `IsActivityLogViewer`, `IsAnalyticsViewer`, `IsOwner`, `IsCalculatorAdmin`, `IsCalculatorCatalogAdmin`, و `IsSeoAccess` (در `apps/core/api/v1/views/seo.py`).

### ۱.۳ مسیرهای واقعی Frontend (`abr-energy-frontend/src/app/[locale]/`)
- **زبان‌های فعال (`src/i18n/config.ts`):** `fa` (پیش‌فرض، RTL)، `ar` (RTL)، `en` (LTR).
- **مسیرهای عمومی (`(public)`):**
  `/`, `/about`, `/articles`, `/articles/[slug]`, `/calculator`, `/calculator/results/[id]`, `/contact`, `/downloads`, `/energy-card/[token]`, `/gallery`, `/products`, `/products/category`, `/products/category/[slug]`, `/products/[slug]`, `/projects`, `/projects/[slug]`, `/services`, `/services/[slug]`.
- **مسیرهای احراز هویت (`(auth)`):**
  `/login`, `/register`, `/forgot-password`.
- **پورتال کاربر (`dashboard/`):**
  `/dashboard`, `/dashboard/calculations`, `/dashboard/notifications`, `/dashboard/profile`.
- **پنل مدیریت (`admin/`):**
  `/admin`, `/admin/analytics`, `/admin/products` (+ `new`, `[id]/edit`, `categories`, `categories/new`, `categories/[id]/edit`), `/admin/appliances`, `/admin/zones`, `/admin/panels`, `/admin/achievements`, `/admin/content/homepage`, `/admin/articles` (+ `new`, `[id]`, `[id]/edit`), `/admin/services` (+ `new`, `[id]`, `[id]/edit`), `/admin/projects` (+ `new`, `[id]`, `[id]/edit`), `/admin/gallery`, `/admin/media`, `/admin/categories`, `/admin/tags`, `/admin/seo`, `/admin/contacts` (+ `[id]`), `/admin/inquiries` (+ `[id]`), `/admin/notifications`, `/admin/users`, `/admin/activity-log`, `/admin/settings`.
  *(توجه: مسیر `/admin/products/attributes` در `navigation.ts` با `disabled: true` غیرفعال است و صفحه ندارد.)*
- **پیش‌نمایش (`preview/`):**
  `/preview/homepage`, `/preview/products/[id]`, `/preview/products/category/[id]`.
- **مسیر مخفی (`creator/`):**
  `/creator/ilia-jamali` (Easter Egg؛ فقط با ۱۰ کلیک متوالی روی Home، مسدود در ورود مستقیم/Refresh و `noindex, nofollow`).

### ۱.۴ موارد دارای محدودیت یا تاییدنشده (از فاز ۲۳.۵)
این موارد باید در مستندات جدید با شفافیت کامل ثبت شوند:
1. **`/admin/seo` (`PASS WITH LIMITATIONS`):** ناوبری، RBAC (`IsSeoAccess`) و جهت RTL/LTR در `fa/ar/en` کار می‌کنند، اما متن‌های داخلی صفحه همچنان فارسی Hardcoded هستند.
2. **`StatusDonutChart` (`PASS WITH LIMITATIONS`):** قالب‌بندی عدد با `en-US` ثابت است (مطابق قرارداد تست‌های فعلی).
3. **`POST /api/v1/auth/password-reset/`:** فقط درخواست را در `ActivityLog` ثبت می‌کند و ایمیل بازیابی ارسال نمی‌کند.
4. **حذف حساب کاربری (`ProfileView.destroy`):** اندپوینت `DELETE /api/v1/users/me/` با تایید رمز عبور در Backend وجود دارد؛ وضعیت وجود یا نبود دکمه UI در `/dashboard/profile` در فاز ۲۴.۳ بررسی و دقیقاً مستند خواهد شد.
5. **Docker / Linux و رندر PDF در Linux (`NOT VERIFIED`):** به دلیل نبود `docker`/Linux در محیط توسعه ویندوز، بیلد ایمیج و رندر PDF با فونت `Vazirmatn` در لینوکس تست نشده است.
6. **کانتینر Frontend (`BLOCKED`):** پوشه `abr-energy-frontend/` فاقد `Dockerfile` است و در `docker-compose.prod.yml` تعریف نشده است.
7. **محیط Production/Staging (`NOT VERIFIED`):** تنظیم `.env` واقعی، اجرای `migrate` روی سرور هدف و تست Backup/Restore انجام نشده است.

---

## ۲. تحلیل شکاف مستندات (Gap Analysis)

| حوزه | وضعیت فعلی | شکاف شناسایی‌شده (آنچه کم است یا غلط است) | اولویت |
|---|---|---|---|
| **مرکز مستندات (`docs/README.fa.md`)** | فایل ریشه `docs/README.fa.md` وجود ندارد؛ `user-guides/README.md` قدیمی است. | نبود نقطه ورود یکپارچه و نقش‌محور/نیازمحور برای تمام کاربران و مدیران. | بالا |
| **راهنمای ۹ نقش (`roles/`)** | ۹ راهنما در `role-guides/` و ۹ راهنمای قدیمی در `admin-guides/` وجود دارد. | تناقض بین دو مجموعه، نبود صفحات فاز ۱۵–۲۳ (`analytics`, `appliances`, `zones`, `panels`, `achievements`, `results`, `energy-card`, `gamification`), نبود بخش‌های استاندارد الزامی (محدودیت API در برابر UI، عیب‌یابی تخصصی، چک‌لیست). | بالا |
| **ماشین‌حساب، نتایج و Energy Card** | در اسناد فعلی «معوق / PENDING CLIENT INPUT» معرفی شده! | کل گردش‌کار واقعی (انتخاب استان/شهر و زون PSH، کاتالوگ لوازم و واریانت‌ها، دستگاه سفارشی، نمای ایزومتریک، تنظیمات باتری/سیستم، صفحه نتایج، ویرایش `?edit=<id>`، PDF، Energy Card و حریم خصوصی لینک عمومی) فاقد راهنماست. | بحرانی |
| **داشبورد کاربر و Gamification** | راهنمای داشبورد بسیار خلاصه است و Gamification اصلاً مستند نیست. | نبود راهنمای XP، Level، Achievementها، اعلان‌ها و نمودارهای داشبورد مشتری. | بالا |
| **پنل مدیریت و BI Analytics** | `/admin/analytics` و صفحات کاتالوگ ماشین‌حساب اصلاً مستند نشده‌اند. | نبود مستندات برای ۱۲ KPI آنالیتیکس، شاخص‌های `UNAVAILABLE`، ۱۰ فیلتر، خروجی اکسل، مدیریت پنل‌ها، لوازم خانگی، زون‌ها/شهرها و دستاوردها. | بالا |
| **SEO و Localization** | سئو مختصر است؛ Localization در `general-user-guide` فقط `fa` ذکر شده. | نبود توضیح صادقانه محدودیت `/admin/seo`، پشتیبانی سه‌زبانه `fa/ar/en`، جهت RTL/LTR و سیاست نام لاتین زون‌های PSH. | متوسط |
| **راهنمای عیب‌یابی (`troubleshooting/`)** | پراکنده در FAQ قدیمی | نبود راهنمای اختصاصی و ساختاریافته برای مشکلات حساب، ماشین‌حساب، نتایج/PDF، داشبورد و خطاهای دسترسی. | متوسط |
| **مستندات فنی (`developer-guides/`)** | یک فایل `technical-documentation-fa.md` قدیمی | نبود مستندات مجزا و به‌روز برای معماری، Backend، Frontend، DB/Migrations، Auth/RBAC، تست‌ها (Pytest/Vitest/Playwright)، PDF/فونت‌ها، Deployment و وضعیت `NOT VERIFIED` فاز ۲۳.۵. | بالا |
| **ماتریس‌های پوشش (`reference/`)** | فقط `role-matrix-fa.md` به‌روز است. | نبود `role-guide-coverage-fa.md`، `feature-guide-coverage-fa.md`، `navigation-reference-fa.md`، `permissions-reference-fa.md` و `documentation-changelog-fa.md`. | متوسط |

---

## ۳. معماری اطلاعات نهایی (Target Information Architecture)

ساختار زیر برای اجرا در فازهای **۲۴.۲** تا **۲۴.۴** نهایی می‌شود (گزارش‌های `docs/reports/` و فایل مرجع `docs/user-guides/role-matrix-fa.md` حفظ می‌شوند):

```text
docs/
├── README.fa.md                                 # مرکز اصلی مستندات (نقطه ورود یکپارچه)
├── assets/                                      # اسکرین‌شات‌های جدید فاز ۲۴ (به‌همراه استفاده از docs/user-guides/assets/screenshots/)
├── user-guides/
│   ├── README.fa.md                             # فهرست راهنماهای کاربران
│   ├── role-matrix-fa.md                        # مرجع تاییدشده فاز ۲۳.۳ (حفظ و لینک‌دهی)
│   ├── roles/                                   # [Phase 24.2]
│   │   ├── README.fa.md
│   │   ├── super-admin-fa.md
│   │   ├── website-admin-fa.md
│   │   ├── content-manager-fa.md
│   │   ├── product-manager-fa.md
│   │   ├── support-manager-fa.md
│   │   ├── seo-manager-fa.md
│   │   ├── engineer-fa.md
│   │   ├── analyst-fa.md
│   │   └── customer-fa.md
│   ├── features/                                # [Phase 24.3]
│   │   ├── README.fa.md
│   │   ├── account-and-authentication-fa.md
│   │   ├── solar-calculator-fa.md
│   │   ├── calculation-results-fa.md
│   │   ├── energy-card-fa.md
│   │   ├── customer-dashboard-fa.md
│   │   ├── gamification-fa.md
│   │   ├── equipment-catalog-fa.md
│   │   ├── admin-dashboard-fa.md
│   │   ├── analytics-and-reports-fa.md
│   │   ├── seo-management-fa.md
│   │   └── localization-fa.md
│   ├── administration/                          # [Phase 24.3]
│   │   ├── README.fa.md
│   │   ├── user-and-role-management-fa.md
│   │   ├── catalog-management-fa.md
│   │   ├── zones-and-cities-fa.md
│   │   ├── content-management-fa.md
│   │   ├── support-operations-fa.md
│   │   ├── analytics-operations-fa.md
│   │   └── security-and-privacy-fa.md
│   └── troubleshooting/                         # [Phase 24.3]
│       ├── README.fa.md
│       ├── account-problems-fa.md
│       ├── calculator-problems-fa.md
│       ├── results-and-pdf-fa.md
│       ├── dashboard-problems-fa.md
│       └── access-and-permission-problems-fa.md
├── developer-guides/                            # [Phase 24.3]
│   ├── README.fa.md
│   ├── architecture-fa.md
│   ├── backend-development-fa.md
│   ├── frontend-development-fa.md
│   ├── database-and-migrations-fa.md
│   ├── authentication-and-rbac-fa.md
│   ├── testing-and-e2e-fa.md
│   ├── localization-development-fa.md
│   ├── pdf-and-fonts-fa.md
│   ├── deployment-and-operations-fa.md
│   ├── backup-and-recovery-fa.md
│   └── troubleshooting-fa.md
├── reference/                                   # [Phase 24.2 - 24.4]
│   ├── role-guide-coverage-fa.md
│   ├── feature-guide-coverage-fa.md
│   ├── navigation-reference-fa.md
│   ├── permissions-reference-fa.md
│   └── documentation-changelog-fa.md
└── reports/
    ├── phase-24.1/
    ├── phase-24.2/
    ├── phase-24.3/
    ├── phase-24.4/
    └── phase-24/final-documentation-report-fa.md
```

**نکته درباره فایل‌های قدیمی (`admin-guides/` و فایل‌های منسوخ `user-guides/`):** در این مرحله (۲۴.۱) هیچ فایلی حذف نشده است. پس از تکمیل راهنماهای جایگزین در ۲۴.۲ و ۲۴.۳، وضعیت نهایی فایل‌های قدیمی (بایگانی یا علامت‌گذاری به‌عنوان منسوخ) با تایید مالک انجام خواهد شد.
