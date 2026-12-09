# گزارش نهایی فاز ۲۳.۵ — بستن موانع انتشار و راستی‌آزمایی نهایی (AbarEnergy)

**پروژه:** AbarEnergy (`E:\Ilia Jamali\prog\abar\AbrEnergy`)  
**شاخه:** `master`  
**تاریخ:** 2026-12-08  
**تصمیم نهایی Release Gate:** **`BLOCKED ON INFRASTRUCTURE VERIFICATION`** (آماده در سطح کد، تست‌های واحد و E2E زنده محلی؛ استقرار Production تا زمان تایید موارد `NOT VERIFIED` روی سرور/رانر Linux واقعی مجاز نیست.)

---

## ۱. اصلاحات تاییدشده انجام‌شده در فاز ۲۳.۵
1. **رفع نقص وابستگی Production (`AbrEnergy/requirements/production.txt`):**
   - پکیج `bleach>=6.0,<7.0` که در `base.txt` موجود بود و توسط `apps/core/sanitizer.py` در سطح ماژول import می‌شود، در `production.txt` جا افتاده بود و به آن اضافه شد.
2. **رفع خطای واقعی SVG در مرورگر (`abr-energy-frontend/src/components/calculator/isometric/IsometricApplianceSvgs.tsx`):**
   - در خطوط ۲۹۰ و ۲۹۱، به جای مختصات عددی `iso(...)[0]` از `isoPt(...)` (رشته `"x,y"`) برای `x1` و `x2` استفاده شده بود که در تست زنده Playwright باعث خطای کنسول مرورگر می‌شد و اصلاح گردید.

---

## ۲. خلاصه نتایج تست‌ها (پس از آخرین ویرایش)
- **Backend:**
  - `python manage.py check`: **PASS** (`0` issues, Exit `0`)
  - `python manage.py makemigrations --check --dry-run`: **PASS** (`No changes detected`, Exit `0`)
  - `python -m pytest -q`: **PASS** (`660 passed, 1 warning`, Exit `0`)
- **Frontend:**
  - `npx tsc --noEmit`: **PASS** (`0` errors, Exit `0`)
  - `npm run lint`: **PASS** (`0` errors, `54` warnings, Exit `0`)
  - `npm test -- --run --maxWorkers=2`: **PASS** (`126` files, `883` passed, Exit `0`)
  - `npm run build`: **PASS** (Next.js `15.5.21`, Exit `0`)
- **Playwright E2E زنده (Django `:8000` + Next.js `:3000`):**
  - `phase-23-2-portfolio-and-cleanup.spec.ts` و `phase-22-1-isometric-edit.spec.ts`: **6 passed** (Exit `0`)
  - `phase-19-4-calculator-e2e.spec.ts`: **3 passed** (Exit `0`, شامل محاسبه، صفحه نتایج، دانلود PDF و داشبورد)
  - `phase-19-analytics.spec.ts`: **1 passed** (Exit `0`, شامل KPIها، ۱۰ فیلتر، خروجی اکسل، موبایل `390px` و `403` مشتری)
  - راستی‌آزمایی زنده `verify_live.mjs`: ریسپانسیو `1440/768/390` در `fa/ar/en` (`18/18`)، کارت انرژی و حریم خصوصی لینک عمومی (`ENERGY_CARD_AND_PRIVACY_OK`) و دسترسی/RBAC صفحه `/admin/seo` در ۳ زبان (`ADMIN_SEO_FA_AR_EN_OK`, `ADMIN_SEO_RBAC_OK`) همگی **PASS** شدند.

---

## ۳. موارد `PASS WITH LIMITATIONS` و `NOT VERIFIED` (موانع پیش از Go-Live)
- **`/admin/seo` (`PASS WITH LIMITATIONS`):** دسترسی، مجوز API (`IsSeoAccess`)، ناوبری و جهت RTL/LTR پوسته تایید شدند؛ متن‌های داخلی صفحه همچنان فارسی هستند (بدون اختراع ترجمه جدید).
- **Docker / Linux و رندر PDF در Linux (`NOT VERIFIED`):** به دلیل نبود `docker` و توزیع Linux در محیط Windows، ساخت ایمیج Backend و اجرای `docker-compose.prod.yml` و بررسی بصری PDF در کانتینر Linux انجام نشده است.
- **کانتینر Frontend (`BLOCKED`):** پوشه `abr-energy-frontend/` فاقد `Dockerfile` است و در `docker-compose.prod.yml` تعریف نشده است.
- **محیط Production/Staging (`NOT VERIFIED`):** تنظیم `.env` واقعی (`SECRET_KEY`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`), اجرای `migrate` روی Production و تست بکاپ/بازیابی روی سرور واقعی باقی مانده‌اند.

---

## ۴. فایل‌های گزارش فاز ۲۳.۵
تمامی ۱۰ گزارش مورد نیاز در `docs/reports/phase-23.5/` ایجاد و تایید شدند. هیچ Commit، Push، Merge یا Deploy انجام نشده است.
