# گزارش نهایی فاز 18.4.2.2.2 — سخت‌سازی CSRF احراز هویت و ابطال کامل نشست‌ها

**پروژه:** AbarEnergy  
**وضعیت نهایی:** **PASS (تایید شده)**  
**تاریخ:** 2026-11-25

---

## ۱. خلاصه اجرایی
در این فاز هر دو یافته امنیتی باقیمانده از فاز 18.4.2.2.1 (`FIND-01` و `FIND-02`) به‌صورت کامل برطرف و با آزمون‌های HTTP واقعی، آزمون‌های هم‌زمانی و آزمون مرورگر ایزوله Playwright تایید شدند:

1. **رفع کامل Login/Register CSRF (`FIND-01`):**
   - در `CustomTokenObtainPairView.post()` و `RegisterView.create()` اعتبارسنجی صریح `enforce_csrf(request)` پیش از بررسی اطلاعات کاربری، ساخت کاربر یا صدور کوکی اعمال شد.
   - درخواست‌های فاقد `X-CSRFToken` یا دارای توکن نامعتبر با کد `403 Forbidden` رد می‌شوند و هیچ کاربر یا کوکی احراز هویتی ایجاد نمی‌شود.
   - به `csrf_token_view` (`GET /api/v1/auth/csrf/`) دکوراتور `@authentication_classes([])` اضافه شد تا حتی با کوکی منقضی یا باطل‌شده نیز دریافت توکن CSRF ممکن باشد.

2. **جلوگیری از Session Fixation:**
   - در زمان ورود و ثبت‌نام موفق (`_cleanup_pre_auth_sessions`)، هر `AnonymousSession` قبلی در سمت سرور ابطال (`is_revoked=True`) و کوکی `abarenergy_anon_session` پاک می‌شود، و در صورت وجود `sessionid` جنگو، flush انجام می‌گیرد.
   - هیچ ادغام خودکاری بین داده‌های ناشناس و حساب کاربری احراز هویت‌شده انجام نمی‌شود.

3. **ابطال کامل توکن‌های Refresh و Access پس از تغییر رمز عبور (`FIND-02`):**
   - فیلد `token_version` به مدل `User` اضافه شد (`0003_user_token_version.py`) و در تمام توکن‌های صادره قرار می‌گیرد.
   - در `ChangePasswordView` (با پشتیبانی از `POST`، `PUT` و `PATCH`)، درون `transaction.atomic()` و با قفل سطری `select_for_update()`، رمز عبور تغییر یافته، `token_version` افزایش می‌یابد، تمام `OutstandingToken`های کاربر در `BlacklistedToken` ثبت می‌شوند و کوکی‌های احراز هویت پاک می‌گردند.
   - `CookieJWTAuthentication` مقدار `token_version` را با رکورد `User` (بدون کوئری اضافی) تطبیق می‌دهد و توکن‌های Access قدیمی فوراً با `401` رد می‌شوند.
   - `CookieTokenRefreshView` نیز با `select_for_update()` در برابر رقابت هم‌زمان (race condition) با تغییر رمز عبور ایمن شده است.
   - در فرانت‌اند (`authApi.changePassword` و `useAuthStore.clearAuth`) وضعیت کاربر بلافاصله به `unauthenticated` منتقل می‌شود.

4. **ممیزی بازیابی رمز عبور و سیاست حریم خصوصی:**
   - مسیر `POST /api/v1/auth/password-reset/` صرفاً یک stub غیرتغییردهنده است (هیچ تغییری در رمز یا `token_version` ایجاد نمی‌کند).
   - سیاست نگهداری `ContactRequest` و `ProjectInquiry` همچنان **DEFERRED** باقی می‌ماند.

---

## ۲. خلاصه نتایج آزمون‌ها و گیت‌های پذیرش
- **آزمون‌های هدفمند امنیتی (`pytest`):** 21 passed, 0 failed (خروجی `0`)
- **کل مجموعه آزمون‌های بک‌اند (`pytest`):** 521 passed, 0 failed (خروجی `0`)
- **آزمون‌های فرانت‌اند (`vitest`):** 839 passed در 117 فایل (خروجی `0`)
- **TypeScript (`tsc --noEmit`):** 0 errors (خروجی `0`)
- **ESLint (`npm run lint`):** 0 errors (خروجی `0`)
- **بیلد تولید (`npm run build`):** موفق (خروجی `0`)
- **آزمون مرورگر ایزوله Playwright (پورت‌های 8001 و 3001، دیتابیس `abrenv_e2e_test`):** 1 suite passed (خروجی `0`)
