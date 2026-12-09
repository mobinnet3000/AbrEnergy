# نتایج تست‌ها و کنترل کیفیت (Test & Quality Results) — Phase 25

**تاریخ:** 2026-12-08 | **محیط اجرا:** Windows (محیط توسعه محلی ایزوله برای تست‌های واحد/یکپارچه)

---

## ۱. تست‌ها و بررسی‌های Backend (`AbrEnergy/`)

| بررسی | دستور اجراشده | نتیجه واقعی | تعداد / جزئیات |
|---|---|---|---|
| Django System Check | `python manage.py check` | `PASS` | `System check identified no issues (0 silenced).` |
| Migration Consistency | `python manage.py makemigrations --check --dry-run` | `PASS` | `No changes detected` |
| Backend Test Suite (`pytest`) | `python -m pytest --tb=short -q` (با `config.settings.test`) | `PASS` | **660 passed**, **0 failed**, **0 skipped**, **1 warning** (`openpyxl` header/footer) در **25.85s** |

---

## ۲. تست‌ها و بررسی‌های Frontend (`abr-energy-frontend/`)

| بررسی | دستور اجراشده | نتیجه واقعی | تعداد / جزئیات |
|---|---|---|---|
| TypeScript Typecheck | `npm run typecheck` (`tsc --noEmit`) | `PASS` | **0 errors** |
| ESLint | `npm run lint` (`eslint`) | `PASS` | **0 errors**, **54 warnings** |
| Unit / Component Tests (`Vitest`) | `npm test` (`vitest run`) | `PASS` | **126 test files passed**, **883 tests passed**, **0 failed**, **0 skipped** در **56.46s** |
| Production Build | `npm run build` (`next build`) | `PASS` | بیلد موفق در **20.8s**، تمامی مسیرها و App Router بدون خطا کامپایل شدند |
| برابری کلیدهای بومی‌سازی | بررسی Node.js روی `locales/{fa,en,ar}.json` | `PASS` | `fa`: **1,608**, `en`: **1,608**, `ar`: **1,608** کلید (۰ کلید گمشده یا اضافه) |

---

## ۳. وضعیت تست‌های E2E (Playwright)

- **وضعیت:** `NOT EXECUTED (ENVIRONMENT LIMITATION)`
- **علت:** فایل `abr-energy-frontend/playwright.config.ts` برای اجرا به سرور زنده Next.js و Backend متصل به دیتابیس نیاز دارد. بر اساس قوانین غیرقابل مذاکره فاز ۲۵ (عدم تغییر دیتابیس واقعی و عدم اجرای تست‌هایی که ممکن است داده واقعی را تغییر دهند)، تست‌های Playwright در محیط فعلی بدون هارنس دیتابیس ایزوله E2E اجرا نشدند.
- **محدوده نیازمند اجرا در Staging/ایزوله:** جریان کامل ورود/ثبت‌نام، ماشین‌حساب، تاریخچه و ویرایش، خروجی PDF، Energy Card، دسترسی ادمین/RBAC و نمایش `fa`/`ar`/`en` در Viewportهای دسکتاپ/تبلت/موبایل.
