# نتایج بررسی و اجرای تست‌ها — فاز ۱۸.۲ (Test Results & Coverage Audit)

این سند نتایج اجرای واقعی تست‌های ایمن و ایزوله در فاز ۱۸.۲ و همچنین تحلیل کیفیت پوشش تست‌های موجود را ثبت می‌کند.

---

## ۱. نتایج اجرای تست‌ها در فاز ۱۸.۲

| مجموعه تست | دستور اجراشده | محیط | نتیجه | تعداد | Exit Code | لاگ خام |
|---|---|---|---|---|---|---|
| Backend Pytest | `cd AbrEnergy; python -m pytest -q` | تست ایزوله (`config.settings.test`) | **PASS** | **472 passed** (0 failed, 0 skipped) | `0` | [backend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.2/evidence/backend-tests.log) |
| Frontend Vitest | `cd abr-energy-frontend; npm run test` | jsdom ایزوله | **PASS** | **116 files / 834 passed** (0 failed) | `0` | [frontend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.2/evidence/frontend-tests.log) |
| Frontend Typecheck | `cd abr-energy-frontend; npm run typecheck` | استاتیک (`tsc --noEmit`) | **PASS** | 0 errors | `0` | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.2/evidence/typecheck.log) |
| Migration Isolated Test | اسکریپت پایتون روی SQLite موقت | `%TEMP%\abarenergy_mig_audit.sqlite3` | **PASS** | بررسی `0007 -> 0008 -> 0007` | `0` | [migration-isolated-check.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.2/evidence/migration-isolated-check.log) |
| Playwright E2E (فاز ۱۷ و ۱۸) | **اجرا نشد** | محیط توسعه زنده (`localhost:3000/8000`) | **SKIPPED (محدودیت ممیزی)** | — | — | — |

### توضیح محدودیت اجرای Playwright
بررسی فایل `abr-energy-frontend/e2e/playwright.phase18.config.ts` و `e2e/phase-18-energy-card.spec.ts` نشان می‌دهد:
- تست Playwright مستقیماً به سرور زنده (`http://localhost:3000` و `http://localhost:8000/api/v1`) متصل می‌شود (**Mock نشده است** و Backend و دیتابیس واقعی را درگیر می‌کند).
- اجرای آن رکوردهای جدید `CalculationHistory`, `EnergyCard`, `EnergyCardShareToken`, `UserProgress` در دیتابیس اصلی پروژه ایجاد کرده و اسکرین‌شات‌های `docs/reports/phase-18.1/evidence/` را بازنویسی می‌کند.
- بر اساس قوانین ممیزی فاز ۱۸.۲ (ممنوعیت تغییر دیتابیس اصلی و فایل‌های خارج از `docs/reports/phase-18.2/`)، اجرای Playwright در این فاز عمداً انجام نشد.

---

## ۲. تحلیل کیفیت پوشش تست‌های امنیت و حریم خصوصی

بررسی مستقیم `AbrEnergy/apps/calculator/tests/test_phase18_energy_card_gamification.py` و `e2e/phase-18-energy-card.spec.ts`:

### نقاط قوت تاییدشده (`Verified`):
- **تست‌های منفی وجود دارند**:
  - دسترسی کاربر B به کارت کاربر A (`403 Forbidden`)
  - ایزوله‌سازی `X-Session-ID` بین دو نشست ناشناس (`403 Forbidden`)
  - رد شدن `X-Session-ID` ضعیف (`"weak"`) در `create_energy_card` (`403 Forbidden`)
  - رد شدن رضایت `False` یا شماره موبایل نامعتبر (`400 Bad Request`)
  - برگرداندن `404` پس از `revoke` و برای توکن قدیمی پس از `regenerate-token`
  - عدم افشای فیلدهای خصوصی در `PublicEnergyCardSerializer`
  - تست Rate Limit عمومی (`test_public_endpoint_rate_limiting_enforced`) برای کاربر ناشناس (`60/minute` -> `429`)

### شکاف‌های پوشش تست (`Technical Gap` — شناسه `TEST-01` | سطح: `Medium`):
1. **عدم تست Rate Limiting برای کاربران احرازشده (Authenticated)**: تست `test_public_endpoint_rate_limiting_enforced` فقط با کلاینت ناشناس اجرا شده و به همین دلیل معافیت کاربران احرازشده از `CardActionAnonRateThrottle` و `CardPublicAnonRateThrottle` (`SEC-01`) کشف نشده بود.
2. **تست `CardActionAnonRateThrottle` وجود ندارد**: فقط `CardPublicAnonRateThrottle` در pytest تست شده است.
3. **عدم وجود تست‌های همزمانی (Concurrency Tests)**: هیچ تستی برای درخواست‌های موازی به `publish`, `regenerate-token`, `evaluate_calculation_achievements` یا `unlock_achievement` وجود ندارد (`SEC-03`, `GAM-01`).
4. **تست منفی `off_grid_calculate` و `CalculationHistoryView` با `X-Session-ID` ضعیف**: این دو Endpoint از `_get_session_id` استفاده نمی‌کنند و تستی برای آن‌ها در فاز ۱۸.۱ نوشته نشده است (`SEC-02`).
5. **تست منفی `export_calculation_pdf` با `history_id` کاربر دیگر**: مالکیت `history_id` در خروجی PDF تست نشده است (`SEC-04`).
6. **تست Playwright در فاز ۱۸.۱**: جریان کامل را با Backend واقعی تست می‌کند، اما فقط با کاربر ناشناس اجرا می‌شود و سناریوی کاربر احرازشده (Authenticated) را در مرورگر پوشش نمی‌دهد.
