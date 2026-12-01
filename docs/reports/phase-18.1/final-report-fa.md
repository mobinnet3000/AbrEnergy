# گزارش نهایی فاز ۱۸.۱ — رفع رگرسیون E2E، یکپارچگی اشتراک‌گذاری و سخت‌سازی حریم خصوصی

## ۱. خلاصه اجرایی
فاز ۱۸.۱ با هدف رفع رگرسیون تست Playwright فاز ۱۷، تکمیل پوشش واقعی مرورگر برای کارت انرژی و حریم خصوصی، ممیزی امنیتی توکن و نشست، اصلاح معنای دستاورد انتشار عمومی و مستندسازی تصمیمات باز حریم خصوصی انجام شد. هیچ قابلیت محصولی خارج از محدوده اضافه نشد و فرمول‌های مهندسی فازهای ۱۳ تا ۱۷.۱.۲ بدون تغییر باقی ماندند.

---

## ۲. رفع رگرسیون فاز ۱۷
- **علت ریشه**:
  1. نبود `scroll-padding-top` روی `html` باعث می‌شد اسکرول خودکار به دکمه «غیرفعال کردن تجهیز» آن را زیر هدر ثابت (`fixed top-0 z-40` با ارتفاع 64px) قرار دهد و `<header data-testid="site-header">` کلیک را دریافت کند.
  2. تست در Proof 3 پس از انتخاب گزینه از Base UI `<Select>` منتظر بسته شدن `listbox` نمی‌ماند و پوشش `data-base-ui-inert` در شرایط کندتر کلیک بعدی را مسدود می‌کرد.
- **اصلاحات**:
  - افزودن `scroll-padding-top: 5rem;` در `abr-energy-frontend/src/app/globals.css`.
  - افزودن `await expect(page.getByRole('listbox')).toBeHidden();` در `abr-energy-frontend/e2e/phase-17-interactive-builder.spec.ts`.
- **نتیجه**: اجرای مجدد `npx playwright test -c e2e/playwright.phase17.config.ts --trace on` با **۴ تست موفق در 21.7 ثانیه** و **Exit Code 0** به پایان رسید.
- تحلیل کامل در [regression-analysis.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/regression-analysis.md).

---

## ۳. سخت‌سازی امنیتی توکن، نشست و کنترل دسترسی
- **نگهداری Hash توکن در دیتابیس**: مدل `EnergyCardShareToken` از ستون خام `token` به `token_hash` (SHA-256) مهاجرت داده شد (`0008_energycardsharetoken_token_hash.py`). مقدار خام توکن فقط هنگام `publish` و `regenerate-token` به مالک برگردانده می‌شود و در `GET /cards/<id>/` دیگر بازگردانده نمی‌شود (`has_active_share_token: bool`).
- **اعتبارسنجی Entropy نشست (`X-Session-ID`)**: در سرور الگوی `^[A-Za-z0-9_-]{16,128}$` اعمال شد و در کلاینت fallback از `Math.random()` به `crypto.getRandomValues` ارتقا یافت.
- **Rate Limiting**: کلاس‌های تکراری در `apps/core/throttles.py` حذف و `@throttle_classes([CardActionAnonRateThrottle])` به `revoke` و `regenerate-token` نیز اضافه شد.
- **اصلاح معنای دستاورد**: عنوان `energy_card_shared` به **«انتشار کارت عمومی» (`Public Card Publisher`)** تغییر یافت تا صادقانه فقط انتشار کارت عمومی را بازتاب دهد، نه ادعای اشتراک قطعی در شبکه‌های اجتماعی.
- جزئیات کامل در [security-audit.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/security-audit.md).

---

## ۴. حریم خصوصی شماره موبایل و موارد تصمیم‌گیری باز
- وضعیت `phone_verified=False` در تمام مسیرها حفظ شده و شماره موبایل در `ActivityLog` ثبت نمی‌شود.
- رضایت ثبت شماره و رضایت انتشار عمومی مستقل هستند و کاربر می‌تواند بدون انتشار عمومی، کارت خصوصی خود را ایجاد و پیش‌نمایش کند.
- موارد نیازمند تصمیم محصول/حقوقی (مدت نگهداری داده، endpoint حذف خودکاربر، الزام شماره برای دانلود PNG، انتخاب سرویس OTP و مهاجرت به کوکی HttpOnly) بدون تعیین عدد دلخواه در [privacy-decisions.md](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/privacy-decisions.md) ثبت شده‌اند.

---

## ۵. نتایج دروازه‌های نهایی کیفیت

| دروازه کیفیت | دستور اجراشده | Exit Code | نتیجه و تعداد | مدت زمان | فایل لاگ خام |
|---|---|---|---|---|---|
| Full Backend Pytest | `cd AbrEnergy; python -m pytest` | `0` | 472 passed, 0 failed | 15.54s | [backend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/backend-tests.log) |
| Full Frontend Vitest | `cd abr-energy-frontend; npm run test` | `0` | 116 files, 834 passed, 0 failed | 42.15s | [frontend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/frontend-tests.log) |
| TypeScript Typecheck | `cd abr-energy-frontend; npm run typecheck` | `0` | 0 errors | — | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/typecheck.log) |
| ESLint | `cd abr-energy-frontend; npm run lint` | `0` | 0 errors (53 warnings) | — | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/eslint.log) |
| Next.js Production Build | `cd abr-energy-frontend; npm run build` | `0` | Build succeeded | — | [next-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/next-build.log) |
| Phase 17 Playwright Regression | `npx playwright test -c e2e/playwright.phase17.config.ts --trace on` | `0` | 4 passed, 0 failed | 21.7s | [playwright-phase17-regression.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/playwright-phase17-regression.log) |
| Phase 18 Playwright E2E | `npx playwright test -c e2e/playwright.phase18.config.ts --trace on` | `0` | 1 passed (full journey + negative/privacy checks) | 12.6s | [playwright-phase18.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.1/evidence/playwright-phase18.log) |

---

## ۶. فهرست شواهد فیزیکی در `docs/reports/phase-18.1/evidence/`
- لاگ‌های خام: `backend-tests.log`, `frontend-tests.log`, `typecheck.log`, `eslint.log`, `next-build.log`, `playwright-phase17-regression.log`, `playwright-phase18.log`
- Trace فاز ۱۷: `phase17-repro-trace.zip`, `phase17-fixed-trace.zip`
- اسکرین‌شات‌های فاز ۱۷: `phase17-before.png`, `phase17-after.png`
- اسکرین‌شات‌های جریان کامل فاز ۱۸.۱: `phase18-01-before-calculator-desktop.png` تا `phase18-08-revoked-card-unavailable.png`
