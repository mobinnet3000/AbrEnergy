# بررسی امنیت و نتایج Regression (Security & Regression Results) — Phase 26

**تاریخ:** 2026-12-08 | **شاخه:** `master`

---

## ۱. بررسی کنترل‌های امنیتی (حفظ کامل امنیت هسته)

در فاز ۲۶ هیچ مکانیزم امنیتی غیرفعال یا تضعیف نشد و تمامی کنترل‌های زیر در کد و تست‌ها تایید شدند:

- **کوکی `HttpOnly` JWT و عدم افشای توکن خام:** در `AbrEnergy/apps/users/api/v1/views/auth.py` کوکی‌های Access/Refresh با `httponly=True` تنظیم می‌شوند و Refresh Token در بدنه JSON پذیرفته نمی‌شود.
- **حفاظت CSRF:** اعمال `enforce_csrf(request)` روی مسیرهای ورود، ثبت‌نام، تمدید و خروج و وجود اندپوینت `/api/v1/auth/csrf/`.
- **ابطال توکن و `token_version`:** ابطال Refresh Token در خروج و افزایش `token_version` هنگام تغییر رمز عبور.
- **نشست مهمان و مالکیت (`CalculationHistory` / `EnergyCard`):** جداسازی نشست مهمان در `apps/calculator/session.py`، بررسی مالکیت رکوردها و جلوگیری از IDOR؛ توکن اشتراک‌گذاری عمومی کارت انرژی.
- **Rate Limiting:** استفاده از `AuthAnonRateThrottle` در `auth.py` و Cache مشترک Redis در `config/settings/production.py`.
- **RBAC و هم‌ترازی UI/Backend:** مجوزهای ۹ نقش در `permissions.py` حفظ شدند؛ در فاز ۲۶ دکمه‌های افزودن/حذف کلمه کلیدی در `/admin/seo` برای نقش `analyst` مخفی شدند (`UX-02`) تا UI با رفتار `403` سمت Backend (`IsSeoAccess`) هم‌تراز شود.
- **Sanitization، اعتبارسنجی ورودی و آپلود:** استفاده از `bleach` و `dompurify` برای پاک‌سازی HTML، و `python-magic` برای بررسی نوع واقعی فایل‌های آپلودی؛ نبود افشای Secret یا PII در لاگ‌ها (از جمله ثبت `object_id="redacted"` در `password_reset_request`).
- **بازیابی رمز عبور (`FUNC-01`):** اندپوینت `501` بدون افشای وجود حساب کاربری و بدون نمایش رمز عبور در پنل ادمین حفظ شد.

---

## ۲. نتایج تست‌های Regression پس از اصلاحات فاز ۲۶

### ۲.۱. Backend (`AbrEnergy/`)
| بررسی | دستور | نتیجه فاز ۲۶ | مقایسه با Baseline فاز ۲۵ |
|---|---|---|---|
| Django System Check | `python manage.py check` | `PASS` (۰ خطا) | برابر (`PASS`) |
| Migration Consistency | `python manage.py makemigrations --check --dry-run` | `PASS` (`No changes detected`) | برابر (`PASS`) |
| Full Pytest Suite | `python -m pytest --tb=short -q` (`config.settings.test`) | **`660 passed`, `0 failed`, `0 skipped`**, 1 warning (`openpyxl`) در **25.28s** | برابر (`660 passed`) |

*(تمامی تست‌های امنیت، RBAC، Auth Hardening، Calculator و PDF در مجموعه ۶۶۰ تستی با موفقیت پاس شدند.)*

### ۲.۲. Frontend (`abr-energy-frontend/`)
| بررسی | دستور | نتیجه فاز ۲۶ | مقایسه با Baseline فاز ۲۵ |
|---|---|---|---|
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | `PASS` (**0 errors**) | برابر |
| ESLint | `npm run lint` (`eslint`) | `PASS` (**0 errors**, 54 warnings) | برابر |
| Unit/Component Tests | `npm test` (`vitest run`) | **`126 test files passed`, `885 tests passed`** در **45.02s** | **+2 تست جدید** در `seo-dashboard.test.tsx` برای `UX-02` |
| Production Build | `npm run build` (`next build`) | **`PASS`** (بیلد کامل App Router بدون خطا) | برابر (`PASS`) |
