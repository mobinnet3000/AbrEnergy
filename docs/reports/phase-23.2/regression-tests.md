# گزارش تست‌های Regression و سازگاری — Phase 23.2

| مجموعه تست | فرمان اجراشده | Exit Code | نتیجه |
|---|---|---:|---|
| TypeScript | `npx tsc --noEmit` | `0` | **PASS** (0 errors) |
| ESLint | `npm run lint` | `0` | **PASS** (0 errors, 54 warnings) |
| Vitest (Unit) | `npm test -- --run` | `0` | **PASS** (126 files, 883 passed, 0 failed) |
| Next.js Production Build | `NEXT_DIST_DIR=.next-p232 npm run build` و `npm run build` | `0` | **PASS** |
| Playwright E2E (Phase 23.2) | `$env:PLAYWRIGHT_PORT='3012'; npx playwright test e2e/phase-23-2-portfolio-and-cleanup.spec.ts --project=desktop` | `0` | **PASS** (4 passed: 1440px, 768px, 390px; fa/ar/en) |
| Django System Check | `python manage.py check` | `0` | **PASS** (0 issues) |
| Backend Pytest | `python -m pytest -q` | `0` | **PASS** (660 passed, 1 warning) |

## وضعیت محدودیت CORS (فاز ۲۲.۴)
در اجرای Playwright از `next dev` / `next start` روی پورت `3012` برای ایزولاسیون استفاده شد؛ تنظیمات `CORS_ALLOWED_ORIGINS` بک‌اند توسعه به‌صورت پیش‌فرض فقط `http://localhost:3000` را مجاز می‌داند و برای اجرای زنده همزمان Frontend+Backend باید Frontend روی پورت `3000` یا پورت درج‌شده در `CORS_ALLOWED_ORIGINS` اجرا شود.
