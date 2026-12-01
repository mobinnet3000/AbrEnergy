# نتایج تست‌ها و کنترل کیفیت — فاز ۱۸.۳ (Test Results)

## ۱. خلاصه اجرای تست‌ها پس از آخرین تغییر

| مجموعه تست | دستور اجراشده | نتیجه | تعداد / جزئیات | Exit Code | لاگ خام |
|---|---|---|---|---|---|
| Backend Pytest (PostgreSQL `abrenv_test`) | `cd AbrEnergy; python -m pytest -q` | **PASS** | **483 passed** (0 failed, 0 skipped) | `0` | [backend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/backend-tests.log) |
| Frontend TypeScript | `cd abr-energy-frontend; npm run typecheck` | **PASS** | **0 errors** | `0` | [typecheck.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/typecheck.log) |
| Frontend Vitest | `cd abr-energy-frontend; npm run test` | **PASS** | **117 files / 837 passed** (0 failed) | `0` | [frontend-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/frontend-tests.log) |
| Frontend ESLint | `cd abr-energy-frontend; npm run lint` | **PASS** | **0 errors** (53 warnings) | `0` | [eslint.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/eslint.log) |
| Next.js Production Build | `cd abr-energy-frontend; npm run build` | **PASS** | Build succeeded | `0` | [next-build.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/next-build.log) |
| Playwright E2E Phase 18.3 | `npx playwright test -c e2e/playwright.phase18.3.config.ts` | **PASS** | **1 passed** (27.1s — fa/en/ar + mobile + security/privacy) | `0` | [playwright-phase18.3.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.3/evidence/playwright-phase18.3.log) |

## ۲. شواهد بصری ثبت‌شده در `docs/reports/phase-18.3/evidence/`
- `phase18-3-fa-desktop.png` — کارت انرژی فارسی (Desktop) به همراه بخش بلوط زاگرس ۱۵ ساله در وضعیت Unavailable
- `phase18-3-fa-mobile.png` — کارت انرژی فارسی (Mobile `390x844`)
- `phase18-3-en-desktop.png` — کارت انرژی انگلیسی
- `phase18-3-ar-desktop.png` — کارت انرژی عربی
- `phase18-3-private-png-no-phone.png` — دانلود PNG خصوصی بدون نیاز به شماره تلفن
- `phase18-3-public-card-oak.png` — کارت عمومی بدون افشای PII و بدون نمایش عدد ساختگی
