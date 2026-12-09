# راهنمای API و یکپارچه‌سازی (API & Integration Reference)

این سند قراردادهای کلی API نسخه ۱ (`/api/v1/`) را شرح می‌دهد. فهرست کامل و جدول‌محور تمام نقاط پایانی در [مرجع نقاط پایانی API](../reference/api-endpoints-reference-fa.md) آمده است.

---

## ۱. قراردادهای پایه API
- **پیشوند پایه:** `/api/v1/` (پیکربندی‌شده در `AbrEnergy/config/api_v1.py`).
- **فرمت داده:** `application/json` (به‌جز آپلود رسانه `multipart/form-data`، دانلود PDF `application/pdf`، دانلود کارت انرژی `image/png`، خروجی اکسل `.xlsx` و CSV سئو).
- **مستندات تعاملی:** `/api/schema/`، `/api/docs/` (Swagger UI) و `/api/redoc/`.
- **بررسی سلامت (`Health Check`):** `GET /api/v1/health/` (`AllowAny`، بدون Throttling، فقط بررسی اتصال دیتابیس).

---

## ۲. احراز هویت، CSRF و سشن مهمان
- **دریافت توکن CSRF:** `GET /api/v1/auth/csrf/` (بدون احراز هویت).
- **ورود / ثبت‌نام / تمدید / خروج:** `POST /api/v1/auth/login/`، `/register/`، `/refresh/`، `/logout/`.
- **تنظیم کوکی:** توکن‌های `access` (۱۵ دقیقه) و `refresh` (۷ روز) در کوکی `HttpOnly` قرار می‌گیرند.
- **سشن مهمان ماشین‌حساب:** برای کاربران احرازهویت‌نشده، سرور کوکی امضاشده `abarenergy_anon_session` (TTL پیش‌فرض ۳۰ روز) صادر می‌کند و مالکیت رکوردهای `CalculationHistory` و `EnergyCard` مهمان را با هش `SHA-256` آن تطبیق می‌دهد.

---

## ۳. محدودیت نرخ درخواست (Throttling)
تنظیمات پیش‌فرض DRF در `config/settings/base.py` (در محیط تست `test.py` غیرفعال است):
- **عمومی پیش‌فرض:** `AnonRateThrottle`: `100/hour`، `UserRateThrottle`: `1000/hour`.
- **احراز هویت مهمان (`AuthAnonRateThrottle`):** `10/minute` (`login`, `register`, `refresh`, `password-reset`).
- **عملیات کاربری (`AuthUserRateThrottle`):** `30/minute` (`password-change`, `users/me/`).
- **فرم تماس و استعلام (`InquiryAnonRateThrottle`):** `5/minute`.
- **کارت انرژی (عملیات تغییر/دانلود `CardAction*`):** `15/minute`.
- **کارت انرژی (خواندن/پیشرفت `CardRead*`, `CardPublic*`):** `60/minute`.
- **خروجی اکسل آنالیتیکس (`AnalyticsExportRateThrottle`):** `10/minute`.

---

## ۴. کدهای خطای متداول
- `400 Bad Request`: خطای اعتبارسنجی ورودی یا تلاش برای تغییر/حذف آخرین `super_admin`.
- `401 Unauthorized`: نبود کوکی احراز هویت معتبر یا ابطال توکن پس از تغییر رمز (`token_version`).
- `403 Forbidden`: عدم تطابق نقش با کلاس مجوز یا نبود مالکیت رکورد.
- `404 Not Found`: نبود رکورد یا فیلتر شدن پیش‌نویس/محصول غیرفعال در نمای عمومی.
- `409 Conflict`: تلاش برای حذف `Appliance`, `ApplianceVariant`, `ApplianceCategory` یا `SolarPanel` دارای سابقه در `CalculationHistory`.
- `429 Too Many Requests`: عبور از سقف Throttling.
- `501 Not Implemented`: اندپوینت `POST /api/v1/auth/password-reset/` (فقط لاگ ثبت می‌کند).
