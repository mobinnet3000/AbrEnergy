# گزارش نهایی ممیزی مستقل فاز ۱۸.۴.۲.۱ — دور زدن احراز هویت مرورگر و نگهداری داده‌های شخصی (PII)

**پروژه:** AbarEnergy  
**شاخه:** `master`  
**نوع فاز:** ممیزی امنیتی صرفاً خواندنی (بدون تغییر کد، دیتابیس، تنظیمات یا سرویس‌ها)  
**وضعیت کلی:** **REJECTED / BLOCKED (رد شده / مسدود به دلیل باگ امنیتی BLOCKER)**

---

## ۱. خلاصه تصمیم‌گیری نهایی

| محور ممیزی | وضعیت | گزارش تفصیلی |
|---|---|---|
| **ریسک دور زدن JWT در مرورگر** | **BLOCKER** | [browser-jwt-bypass-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/browser-jwt-bypass-audit.md) |
| **سازگاری کلاینت‌های غیرمرورگر** | **DEFERRED** | [non-browser-compatibility-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/non-browser-compatibility-audit.md) |
| **نگهداری PII در `ContactRequest` و `ProjectInquiry`** | **DEFERRED** | [contact-pii-retention-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/contact-pii-retention-audit.md) |
| **حریم خصوصی در حذف حساب کاربری** | **DEFERRED** | [account-deletion-privacy-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/account-deletion-privacy-audit.md) |
| **راستی‌آزمایی شواهد تست فاز ۱۸.۴.۲** | **VERIFIED** | [phase-18.4.2-evidence-verification.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.2.1/phase-18.4.2-evidence-verification.md) |

---

## ۲. یافته مسدودکننده (BLOCKER): امکان دریافت JWT خام توسط جاوااسکریپت مرورگر

در فاز ۱۸.۴.۲ اندپوینت‌های `/api/v1/auth/login/`، `/api/v1/auth/register/` و حالت کوکی `/api/v1/auth/refresh/` از بازگرداندن JWT خام در JSON پاک‌سازی شدند، اما اندپوینت‌های جدید زیر **بدون هیچ مرز امنیتی واقعی** در دسترس مرورگر قرار دارند:

1. `POST /api/v1/auth/token/` (`BearerTokenObtainPairView` در `AbrEnergy/apps/users/api/v1/views/auth.py:168-183`)
2. `POST /api/v1/auth/token/refresh/` (`BearerTokenRefreshView` در `views/auth.py:186-188`)
3. `POST /api/v1/auth/refresh/` در صورت ارسال `{"refresh": "..."}` در بدنه JSON (`CookieTokenRefreshView` در `views/auth.py:197-218`)

هر اسکریپت هم‌مبدأ (مانند XSS)، افزونه مرورگر یا مبدأ مجاز در `CORS_ALLOWED_ORIGINS` می‌تواند با ایمیل و رمز عبور عادی کاربر به `/api/v1/auth/token/` درخواست بفرستد، توکن‌های خام `access` و `refresh` را دریافت کند و از طریق هدر `Authorization: Bearer` (که در `CookieJWTAuthentication` اولویت اول را دارد) بدون نیاز به کوکی `HttpOnly` یا `CSRF` به تمام اندپوینت‌های محافظت‌شده دسترسی یابد. نام‌گذاری URL یا داکیومنت، مرز امنیتی محسوب نمی‌شود.

**تصمیم مورد نیاز مالک پروژه:** تعیین اینکه آیا کلاینت غیرمرورگر تولیدی که با رمز عبور کاربر JWT خام بگیرد واقعاً وجود دارد یا خیر؛ در غیر این صورت غیرفعال‌سازی `/auth/token/`، `/auth/token/refresh/` و حالت بدنه `/auth/refresh/` امن‌ترین گزینه است (یا جایگزینی با کلید API / اعتبارنامه کلاینت مجزا برای سرویس‌های سرور به سرور).

---

## ۳. وضعیت داده‌های شخصی (PII) در فرم‌های تماس و حذف حساب (DEFERRED)

- در `delete_user_account_and_anonymize` (`AbrEnergy/apps/users/privacy.py:25-96`) تمام رکوردهای دارای مالکیت صریح (`User`، `EnergyCard`، `CalculationHistory`، `ActivityLog`، `OutstandingToken`) به درستی حذف، جدا، ناشناس‌سازی یا مسدود می‌شوند.
- مدل‌های `ContactRequest` و `ProjectInquiry` (`AbrEnergy/apps/contacts/models.py:5-80`) فاقد کلید خارجی `submitted_by` به کاربر هستند و حذف خودکار بر اساس تطبیق ایمیل یا شماره تلفن به درستی انجام نشده تا رکوردهای تجاری یا اشخاص ثالث تخریب نشوند.
- با این حال، هیچ مدت‌زمان نگهداری مصوب (`DATA_RETENTION_POLICY`)، هیچ دستور پاک‌سازی برای `contacts` در `cleanup_expired_data.py` و هیچ مسیر مستقل حذف اطلاعات تماس در پروژه تعریف نشده و این رکوردها به صورت نامحدود نگهداری می‌شوند. این بخش تا تصمیم مالک محصول و حقوقی به وضعیت **DEFERRED** منتقل می‌شود.

---

## ۴. راستی‌آزمایی شواهد فاز ۱۸.۴.۲ (VERIFIED)

تمامی شواهد خام در `docs/reports/phase-18.4.2/evidence/` بررسی و تایید شدند:
- تست‌های هدفمند: **۳۶ از ۳۶ پاس** (`targeted-security-tests.log`)
- مجموعه کامل بک‌اند: **۵۰۰ از ۵۰۰ پاس** (`backend-full-pytest.log`)
- تست‌های فرانت‌اند (`vitest`): **۱۱۷ فایل، ۸۳۷ پاس** (`frontend-vitest.log`)
- بررسی تایپ (`tsc --noEmit`): **۰ خطا** (`frontend-tsc.log`)
- لینتر (`npm run lint`): **۰ خطا، ۵۳ هشدار** (`frontend-lint.log`)
- بیلد تولیدی Next.js: **موفق** (`frontend-next-build.log`)
- Playwright E2E ایزوله (`phase-18-4-2-security-e2e.spec.ts`): **۱ تست پاس** شامل اجرای واقعی و assertion هر ۱۲ سناریو روی پورت `3001` و بک‌اند ایزوله `8001` و دیتابیس تست `abrenv_e2e_test` (`postgres-isolation-proof.txt` و `e2e-sanitized-evidence.json`). شکاف ثبت‌شده: تست E2E سناریوی منفی فراخوانی `/api/v1/auth/token/` از مرورگر را پوشش نداده است.

---

## ۵. فایل‌های گزارش تولیدشده

تمامی ۷ فایل الزامی در `docs/reports/phase-18.4.2.1/` ایجاد شدند:
- `final-report-fa.md`
- `browser-jwt-bypass-audit.md`
- `non-browser-compatibility-audit.md`
- `contact-pii-retention-audit.md`
- `account-deletion-privacy-audit.md`
- `phase-18.4.2-evidence-verification.md`
- `security-findings.md`

**توقف ممیزی:** هیچ تغییری در کد، تست، تنظیمات یا دیتابیس اعمال نشد و منتظر تایید و تصمیم مالک پروژه هستیم.
