# فهرست فایل‌های تغییریافته و ایجادشده — فاز ۱۸.۳

## Backend (`AbrEnergy/`)
- **ایجادشده**:
  - `AbrEnergy/apps/calculator/session.py` — اعتبارسنجی مرکزی `X-Session-ID` و بررسی مالکیت
  - `AbrEnergy/apps/calculator/environmental.py` — سرویس محاسبه CO₂ و معادل بلوط زاگرس ۱۵ ساله با الزام `VERIFIED`
  - `AbrEnergy/apps/calculator/migrations/0009_environmentalfactor_energycard_consent_version_and_more.py` — مایگریشن جدید بدون تغییر مایگریشن‌های قبلی
  - `AbrEnergy/apps/calculator/management/commands/cleanup_expired_data.py` — دستور پاک‌سازی Retention (غیرفعال تا زمان تأیید مدت‌ها)
  - `AbrEnergy/apps/users/authentication.py` — `CookieJWTAuthentication` با اجرای CSRF
  - `AbrEnergy/apps/users/privacy.py` — سرویس حذف حساب و ناشناس‌سازی PII
  - `AbrEnergy/apps/calculator/tests/test_phase18_3_security_privacy_env.py` — مجموعه تست‌های امنیتی، حریم خصوصی، کوکی و زیست‌محیطی
- **ویرایش‌شده**:
  - `AbrEnergy/apps/core/throttles.py` — افزودن `CardPublicUserRateThrottle`, `CardActionUserRateThrottle`, `CardReadAnonRateThrottle`, `CardReadUserRateThrottle`
  - `AbrEnergy/config/settings/base.py` — ثبت `CookieJWTAuthentication` و نرخ‌های Throttle جدید
  - `AbrEnergy/apps/calculator/models.py` — افزودن `EnvironmentalFactor`، `consent_version`, `revoked_consent_at` و `UniqueConstraint` توکن فعال
  - `AbrEnergy/apps/calculator/admin.py` — ثبت `EnvironmentalFactorAdmin`
  - `AbrEnergy/apps/calculator/gamification.py` — رفع Race Condition با savepoint + `IntegrityError` + `select_for_update()`
  - `AbrEnergy/apps/calculator/api/v1/views/calculator.py` — استفاده از `session.py` و اعمال مالکیت `history_id` در `export_calculation_pdf`
  - `AbrEnergy/apps/calculator/api/v1/views/energy_card.py` — اعمال User/Anon Throttles، قفل `select_for_update()`، حذف وابستگی PNG به تلفن، `DELETE /cards/<pk>/`، و Endpointهای Admin ضرایب زیست‌محیطی
  - `AbrEnergy/apps/calculator/api/v1/serializers/energy_card.py` — آزادسازی `EnergyCardDownloadSerializer` از تلفن، افزودن `consent_version` و `EnvironmentalFactorAdminSerializer`
  - `AbrEnergy/apps/calculator/api/v1/urls/__init__.py` — مسیرهای `admin/environmental-factors/`
  - `AbrEnergy/apps/users/api/v1/views/auth.py` — کوکی `HttpOnly` + CSRF در Login/Register/Refresh/Logout، `DELETE /users/me/`، و حذف PII از `ActivityLog`
  - `AbrEnergy/apps/users/api/v1/urls/auth_urls.py` — مسیر `csrf/` و `CookieTokenRefreshView`
  - `AbrEnergy/apps/calculator/tests/test_phase17_1_server_authoritative.py` و `test_phase18_energy_card_gamification.py` — به‌روزرسانی برای مالکیت PDF و PNG بدون تلفن

## Frontend (`abr-energy-frontend/`)
- **ایجادشده**:
  - `abr-energy-frontend/src/components/calculator/ZagrosOakIllustration.tsx` — تصویرسازی اختصاصی بلوط ایرانی زاگرس ۱۵ ساله
  - `abr-energy-frontend/src/components/calculator/EnergyCardVisual.test.tsx` — تست‌های چندزبانه و وضعیت‌های علمی
  - `abr-energy-frontend/e2e/phase-18-3-full.spec.ts` و `e2e/playwright.phase18.3.config.ts` — تست E2E فاز ۱۸.۳
- **ویرایش‌شده**:
  - `abr-energy-frontend/src/api/axios.ts` — `withCredentials: true`, `X-CSRFToken`, حذف `localStorage` برای JWT و حذف fallback ضعیف Session ID
  - `abr-energy-frontend/src/stores/auth-store.ts` و `auth-store.test.ts` — حذف ذخیره JWT در `localStorage`
  - `abr-energy-frontend/src/api/calculator.ts` — تایپ‌های `EnvironmentalMetricsStatus` و اختیاری شدن payload دانلود PNG
  - `abr-energy-frontend/src/components/calculator/EnergyCardModal.tsx` — دانلود PNG خصوصی بدون نیاز به شماره تلفن
  - `abr-energy-frontend/src/components/calculator/EnergyCardVisual.tsx` — بخش «اثر مثبت زیست‌محیطی» با بلوط زاگرس ۱۵ ساله و شفافیت علمی
  - `abr-energy-frontend/locales/fa.json`, `en.json`, `ar.json` — ترجمه‌های سه‌زبانه بخش زیست‌محیطی و کارت خصوصی
