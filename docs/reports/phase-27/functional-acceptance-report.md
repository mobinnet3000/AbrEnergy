# گزارش پذیرش عملکردی (Functional Acceptance Report) — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **Commit:** `9a67c67`

---

## ۱. ماشین‌حساب عمومی (Public Calculator)

| مسیر / قابلیت | وضعیت | شواهد تاییدشده در کد، تست‌ها و E2E |
|---|---|---|
| بارگذاری صفحه ماشین‌حساب و مراحل سه‌گانه | `VERIFIED` | پاس شدن در E2E (`01-calculator-fa-desktop.png`) و `calculator-flow.test.tsx` |
| زبان‌های فارسی (`fa`)، انگلیسی (`en`) و عربی (`ar`) + RTL/LTR | `VERIFIED` | `dir="rtl"` در `/fa/calculator` و `dir="ltr"` در `/en/calculator` در E2E؛ تایید `1,608` کلید و fallback Policy |
| انتخاب تجهیزات کاتالوگ و بار دلخواه | `VERIFIED` | `seed_calculator_foundation` + تست‌های `phase15`/`phase17_1` و E2E |
| انتخاب استان/شهر و PSH | `VERIFIED` | `1,123` شهر و `31` استان؛ انتخاب استان و شهر در E2E و ارسال موفق به `/calculator/calculate/` (`200 OK`) |
| صفحه نتایج و نگهداری تاریخچه محاسبات | `VERIFIED` | انتقال به `/fa/calculator/results/<id>` (`02-results-fa-desktop.png`)، بررسی مالکیت در E2E و `test_phase22_1_edit_snapshot.py` |
| کارت انرژی (Energy Card) و حریم خصوصی | `VERIFIED` | ساخت کارت (`POST /cards/` -> `201`)، دانلود PNG (`POST /cards/<id>/download/` -> `200`, `image/png`)، مسدودیت دسترسی کاربر غیرمالک (`403`/`404`) در E2E |
| تولید گزارش PDF و پشتیبانی RTL/فونت | `VERIFIED` | تایید در `test_phase19_6_pdf_rtl.py`، `test_phase19_9_pdf_fonts.py` و `01-calculator-fa-desktop` در E2E؛ نیاز به بازبینی بصری نهایی روی Linux VPS (`INF-03`) |
| وضعیت‌های خطا، خالی و بارگذاری | `VERIFIED` | اعتبارسنجی کلاینت و سرور (`400`) و نمایش خطاها بدون Crash |

---

## ۲. پنل مدیریت (Admin)

| معیار | وضعیت | شواهد |
|---|---|---|
| احراز هویت و محدودیت نقش‌ها (RBAC) | `VERIFIED` | ورود `super_admin` به `/fa/admin` در E2E (`08-admin-dashboard-superadmin.png`) و تست‌های `test_phase12_27_rbac.py` / `test_phase12_28_rbac_comprehensive.py` |
| محدودیت فقط‌خواندنی نقش `analyst` در `/admin/seo` | `VERIFIED` | تایید در E2E (`06-admin-seo-analyst-readonly.png` بدون دکمه افزودن) در مقابل نقش `seo_manager` (`07-admin-seo-manager.png` با دکمه افزودن) |
| محدودیت دسترسی کاتالوگ و ناوبری ادمین | `VERIFIED` | `IsCalculatorCatalogAdmin` در Backend و غیرفعال‌بودن بخش‌های توسعه نیافته (`attributes` با `disabled: true`) |

---

## ۳. امنیت حساب و تصمیم مالک درباره بازیابی رمز عبور (`FUNC-01`)

- **تصمیم مالک (`FUNC-01` — `DEFERRED TO POST-V1`):**
  - اندپوینت `POST /api/v1/auth/password-reset/` در [auth.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/views/auth.py#L460-L476) همچنان پاسخ `501 Not Implemented` برمی‌گرداند و هیچ سرویس SMTP/OTP اضافه نشده است.
  - صفحه [forgot-password/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/%28auth%29/forgot-password/page.tsx) پیام `password-reset-unavailable` را بدون وعده ایمیلی نمایش می‌دهد.
  - هیچ ادمین یا اپراتوری امکان مشاهده رمز عبور کاربران را ندارد و رمز عبور به‌صورت Plaintext ذخیره یا لاگ نمی‌شود.
