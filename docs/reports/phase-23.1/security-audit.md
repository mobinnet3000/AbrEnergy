# ممیزی امنیت و کنترل دسترسی — Phase 23.1

## ۱. احراز هویت و نشست‌ها
- **JWT + HttpOnly Cookie:** پیاده‌سازی‌شده در `apps.users.authentication.CookieJWTAuthentication`؛ توکن‌ها در کوکی HttpOnly ذخیره می‌شوند.
- **CSRF:** `CSRF_COOKIE_HTTPONLY = True`, `CSRF_COOKIE_SAMESITE = "Lax"`, `CSRF_COOKIE_SECURE = not DEBUG`, و `CSRF_TRUSTED_ORIGINS` از متغیر محیطی.
- **Token Revocation & Password Change:** مدل `User` دارای فیلد `token_version` (`users.0003_user_token_version`) برای باطل‌سازی توکن‌های قبلی پس از تغییر رمز عبور است؛ تست‌های `test_phase18_4_2_2_2_auth_hardening.py` و `test_phase18_4_2_2_auth_security.py` در pytest پاس شدند.
- **Rate Limiting:** در `config/settings/base.py` کلاس‌های Throttling پیش‌فرض DRF فعال‌اند و در تولید (`production.py`) کش مشترک Redis پیکربندی شده است. خروجی Excel آنالیتیکس دارای `AnalyticsExportRateThrottle` است.

## ۲. کنترل دسترسی (RBAC) و مالکیت داده
- ۹ نقش تعریف‌شده در `apps/users/choices.py` با کلاس‌های مجوز صریح در `apps/users/api/v1/permissions.py`:
  - `IsSuperAdmin`, `IsAdminUser`, `IsContentManager`, `IsEngineer`, `IsProductManager`, `IsSupportManager`, `IsSEOManager`, `IsStaffOrAnalyst`, `IsActivityLogViewer`, `IsAnalyticsViewer`, `IsOwner`.
- **بررسی نشت پیش‌نویس مقالات/خدمات/پروژه‌ها (سابقه DISC-04):** در `article.py` (خطوط ۳۸-۴۰ و ۷۷) بررسی شد که اکنون `IsContentManager().has_permission(...)` چک می‌شود و کاربران عادی فقط `status="published"` را می‌بینند.
- **مالکیت سشن مهمان و اشتراک عمومی:** محاسبات بدون ورود با `X-Session-ID` ایزوله می‌شوند و Energy Card عمومی از توکن اختصاصی غیرقابل‌حدس استفاده می‌کند.
- **محدودیت CORS توسعه:** مطابق گزارش فاز ۲۲.۴، اگر Frontend روی پورتی غیر از `CORS_ALLOWED_ORIGINS` (مثلاً `3005` در برابر `3000`) اجرا شود، مرورگر درخواست‌های API به `localhost:8000` را مسدود می‌کند.

## ۳. جمع‌بندی امنیتی Phase 23.1
هیچ آسیب‌پذیری Critical یا تضعیف محافظت امنیتی در کد فعلی مشاهده نشد. تست‌های امنیتی و RBAC بک‌اند (شامل تست‌های فاز ۱۲.۲۷، ۱۲.۲۸، ۱۲.۳۵، ۱۲.۳۷، ۱۸.۳، ۱۸.۴) همگی در pytest پاس شده‌اند.
