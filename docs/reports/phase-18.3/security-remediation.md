# گزارش رفع آسیب‌پذیری‌های امنیتی — فاز ۱۸.۳ (Security Remediation)

این سند اصلاحات واقعی امنیتی انجام‌شده در فاز ۱۸.۳ برای رفع یافته‌های ممیزی فاز ۱۸.۲ را مستند می‌کند.

## ۱. جدول تطبیق و رفع یافته‌ها

| شناسه | یافته فاز ۱۸.۲ | وضعیت در فاز ۱۸.۳ | محل اصلاح |
|---|---|---|---|
| `SEC-01` | معافیت کاربران احرازشده از `CardActionAnonRateThrottle` و `CardPublicAnonRateThrottle` | **رفع شد** — افزودن `CardActionUserRateThrottle` (`15/minute`) و `CardPublicUserRateThrottle` (`60/minute`) و اعمال هم‌زمان روی Endpointهای کارت | `AbrEnergy/apps/core/throttles.py`, `AbrEnergy/config/settings/base.py`, `energy_card.py` |
| `SEC-02` | نبود اعتبارسنجی Regex برای `X-Session-ID` در `off_grid_calculate` و `CalculationHistoryView` | **رفع شد** — ایجاد ماژول مرکزی `apps/calculator/session.py` (`get_valid_session_id`) و استفاده در `solar_calculate`, `off_grid_calculate`, `CalculationHistoryView`, `export_calculation_pdf`, `energy_card.py` | `AbrEnergy/apps/calculator/session.py`, `calculator.py`, `energy_card.py` |
| `SEC-03` | نبود `select_for_update` و `UniqueConstraint` برای تک‌تایی توکن فعال یک کارت | **رفع شد** — قفل ردیفی `select_for_update()` در `publish`، `revoke` و `regenerate-token` و افزودن `UniqueConstraint(fields=["card"], condition=Q(is_active=True), name="uniq_active_share_token_per_card")` در مایگریشن `0009` | `AbrEnergy/apps/calculator/models.py`, `energy_card.py`, `0009_*.py` |
| `SEC-04` | نبود بررسی مالکیت هنگام تولید PDF از `history_id` در `export_calculation_pdf` | **رفع شد** — بررسی `check_history_ownership(request, hist)` و برگرداندن `404` بدون افشای وجود رکورد برای کاربران یا نشست‌های غیرمجاز | `AbrEnergy/apps/calculator/api/v1/views/calculator.py` |
| `SEC-05` | نبود `@throttle_classes` اختصاصی روی `get_energy_card`, `gamification_progress` و `password_reset_request` | **رفع شد** — افزودن `CardReadAnonRateThrottle` / `CardReadUserRateThrottle` (`60/minute`) و `AuthAnonRateThrottle` (`10/minute`) | `energy_card.py`, `auth.py` |
| `SEC-06` | Fallback ضعیف `sess-${Date.now()}-fallback-0000` در `axios.ts` | **رفع شد** — حذف کامل fallback قابل پیش‌بینی `Date.now()` | `abr-energy-frontend/src/api/axios.ts` |
| `SEC-07` | وابستگی مالکیت نشست ناشناس به `X-Session-ID` در `localStorage` | **مستندسازی و کاهش ریسک** — `X-Session-ID` معادل هویت احرازشده تلقی نمی‌شود؛ احراز هویت کاربران به کوکی `HttpOnly` منتقل شد و مدل مهاجرت نشست ناشناس به کوکی امضاشده در `authentication-migration.md` ثبت گردید | `session.py`, `authentication-migration.md` |
| `GAM-01` | Race Condition در گیمیفیکیشن همزمان | **رفع شد** — مدیریت `IntegrityError` با savepoint در `unlock_achievement` و `get_or_create_progress` و قفل `select_for_update()` روی `UserProgress` | `AbrEnergy/apps/calculator/gamification.py` |
| `GAM-02` | امکان باز شدن `system_refiner` با تکرار بین ۲ پیکربندی | **ثبت‌شده** — منطق فعلی برای سازگاری با تست‌های فاز ۱۸ حفظ شد و با قفل همزمانی ایمن گردید | `AbrEnergy/apps/calculator/gamification.py` |

## ۲. سیاست Rate Limiting و استخراج مقادیر
- **عملیات حساس کارت (`create`, `publish`, `revoke`, `regenerate-token`, `download`)**: `15/minute` برای `anon` (بر پایه IP با `NUM_PROXIES=1`) و `15/minute` برای `user` (بر پایه `user.pk`). تغییر هدر `X-Session-ID` این محدودیت را دور نمی‌زند.
- **عملیات خواندن و لینک عمومی (`public_energy_card_detail`, `get_energy_card`, `gamification_progress`)**: `60/minute` برای `anon` و `user`.
- **بازنشانی رمز عبور (`password_reset_request`)**: `10/minute` برای `anon`.

## ۳. رفع تناقض‌های گزارش فاز ۱۸.۲
1. **ادعای پوشش Rate Limit در ۱۸.۱ در برابر ۱۸.۲**: تأیید شد که گزارش ۱۸.۱ اشتباهاً `AnonRateThrottle` را کافی دانسته بود و ممیزی ۱۸.۲ درست می‌گفت. در ۱۸.۳ هر دو `Anon` و `User` throttle اعمال و با تست `429` واقعی در `test_phase18_3_security_privacy_env.py` تأیید شدند.
2. **محیط دیتابیس تست در ۱۸.۲**: `config.settings.test` از PostgreSQL (`abrenv_test`) استفاده می‌کند نه SQLite؛ بنابراین `UniqueConstraint` شرطی و `select_for_update()` روی PostgreSQL واقعی تست و تأیید شدند.
