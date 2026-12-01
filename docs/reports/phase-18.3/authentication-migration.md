# گزارش مهاجرت احراز هویت به Secure HttpOnly Cookie — فاز ۱۸.۳

## ۱. نتیجه بررسی معماری و تصمیم اجرایی
در فاز ۱۸.۳، مهاجرت کامل و سازگار احراز هویت JWT به **Secure HttpOnly Cookies** با حفاظت واقعی **CSRF** پیاده‌سازی و تست شد (بدون حذف سازگاری کلاینت‌های API دارای هدر `Authorization: Bearer`).

## ۲. معماری پیاده‌سازی‌شده

### Backend (`AbrEnergy/apps/users/`)
1. **`CookieJWTAuthentication`** (`AbrEnergy/apps/users/authentication.py`):
   - ابتدا هدر `Authorization: Bearer <token>` را بررسی می‌کند (سازگاری کامل با ابزارها و تست‌های API).
   - در نبود هدر، توکن دسترسی را از کوکی `abarenergy_access_token` (`HttpOnly`) می‌خواند و برای تمام درخواست‌های تغییر وضعیت (`POST`, `PUT`, `PATCH`, `DELETE`) بررسی CSRF را با `enforce_csrf(request)` اجرا می‌کند.
2. **صدور کوکی در ورود و ثبت‌نام** (`RegisterView`, `CustomTokenObtainPairView`):
   - `abarenergy_access_token`: `httponly=True`, `secure=not settings.DEBUG`, `samesite="Lax"`, `path="/api/v1/"`.
   - `abarenergy_refresh_token`: `httponly=True`, `secure=not settings.DEBUG`, `samesite="Lax"`, `path="/api/v1/auth/"`.
3. **چرخش Refresh Token با کوکی و CSRF** (`CookieTokenRefreshView` در `POST /api/v1/auth/refresh/`):
   - توکن Refresh را از کوکی `abarenergy_refresh_token` می‌خواند، CSRF را الزامی می‌کند، توکن جدید صادر و توکن قبلی را Blacklist می‌کند (`ROTATE_REFRESH_TOKENS=True`, `BLACKLIST_AFTER_ROTATION=True`) و کوکی‌های جدید را تنظیم می‌کند.
4. **Endpoint دریافت CSRF** (`GET /api/v1/auth/csrf/`):
   - با `@ensure_csrf_cookie` و `get_token(request)` توکن CSRF را برای کلاینت SPA ارسال می‌کند تا `CSRF_COOKIE_HTTPONLY = True` همچنان حفظ بماند.
5. **خروج امن** (`LogoutView` در `POST /api/v1/auth/logout/`):
   - با بررسی CSRF، توکن Refresh موجود در کوکی را Blacklist کرده و هر دو کوکی را حذف می‌کند.

### Frontend (`abr-energy-frontend/src/`)
1. **`axios.ts`**:
   - `withCredentials: true` فعال شد.
   - توکن‌های `access_token` و `refresh_token` دیگر از `localStorage` خوانده یا در آن ذخیره نمی‌شوند.
   - برای درخواست‌های `POST/PUT/PATCH/DELETE` توکن CSRF از `/auth/csrf/` در حافظه گرفته شده و در هدر `X-CSRFToken` ارسال می‌شود.
   - هنگام دریافت `401`، درخواست `POST /auth/refresh/` با کوکی `HttpOnly` و `X-CSRFToken` (بدون ارسال `refresh` در بدنه) انجام می‌شود.
2. **`auth-store.ts`**:
   - هیچ JWT در `localStorage` ذخیره نمی‌شود (`abarenergy_has_session` صرفاً پرچم غیرحساس برای تشخیص نیاز به فراخوانی `/users/me/` است).

## ۳. محدودیت‌ها و نکات استقرار Production
- در Production، باید Frontend و API زیر یک Site مشترک باشند (مثلاً `abarenergy.ir` و `api.abarenergy.ir` با `SameSite=Lax` و در صورت نیاز `CSRF_COOKIE_DOMAIN`/`SESSION_COOKIE_DOMAIN` یا Reverse Proxy هم‌دامنه `/api/v1`).
- نشست ناشناس ماشین‌حساب همچنان از `X-Session-ID` استفاده می‌کند و برای جلوگیری از سرقت آن در XSS، مهاجرت آن به یک Signed `HttpOnly` Cookie در فاز بعدی پیشنهاد می‌شود.
