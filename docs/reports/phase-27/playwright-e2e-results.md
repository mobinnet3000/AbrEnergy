# گزارش نتایج تست‌های Playwright E2E در محیط ایزوله — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **وضعیت:** **`6/6 PASSED (ISOLATED WINDOWS E2E)`**

---

## ۱. مشخصات محیط ایزوله E2E

برای اجرای بدون ریسک و کاملاً مستقل از دیتابیس، پورت‌ها و فایل‌های مدیای کاربر:
- **Backend ایزوله:** `127.0.0.1:8001` (`django.core.servers` با `e2e_settings.py` در پوشه موقت Conversation).
- **دیتابیس ایزوله:** فایل موقت SQLite (`e2e_phase27.sqlite3`) — بدون هیچ اتصال به PostgreSQL واقعی یا سرور VPS.
- **Seed ایزوله:** `seed_calculator_foundation` + `import_iran_cities --apply` (`1,123` شهر و `31` استان) + ۵ کاربر آزمایشی (`customer`, `customer2`, `analyst`, `seo_manager`, `super_admin`).
- **مدیای ایزوله:** پوشه موقت `e2e_media_phase27` (بدون نوشتن در `AbrEnergy/media/`).
- **Frontend ایزوله:** بیلد تولیدی مستقل (`NEXT_DIST_DIR=.next-p27-e2e`، `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1`) اجراشده با `npx next start -p 3001`.
- **پاک‌سازی:** پس از اتمام E2E، سرویس‌های پورت `8001` و `3001` متوقف شدند و فایل SQLite موقت، پوشه مدیای موقت و `.next-p27-e2e` حذف گردیدند.

---

## ۲. دستور اجرا و نتایج

```powershell
npx playwright test --config="...\scratch\playwright.phase27.config.ts"
```
- **Exit Code:** `0`
- **نتیجه:** **`6 passed (20.5s)`** (`0 failed`, `0 skipped`)

| شماره | سناریو | مدت | وضعیت | شواهد تصویری (`docs/reports/phase-27/evidence/`) |
|---|---|---|---|---|
| 1 | بارگذاری ماشین‌حساب، RTL فارسی، انتخاب استان/شهر و PSH، ثبت محاسبه، صفحه نتایج و خروجی PDF | `3.5s` | `PASS` | `01-calculator-fa-desktop.png`, `02-results-fa-desktop.png` |
| 2 | زبان انگلیسی LTR (`dir="ltr"`) و چیدمان واکنش‌گرا بدون سرریز افقی (`1440×900`, `768×1024`, `390×844`) | `2.8s` | `PASS` | `03-calculator-en-desktop.png`, `04-calculator-en-tablet.png`, `05-calculator-en-mobile.png` |
| 3 | احراز هویت سشن، ثبت محاسبه، مالکیت `CalculationHistory`، ساخت و دانلود PNG کارت انرژی و مسدودیت دسترسی کاربر دیگر (`403`/`404`) | `4.6s` | `PASS` | — |
| 4 | محدودیت فقط‌خواندنی `/admin/seo` برای نقش `analyst` (عدم نمایش دکمه افزودن) | `3.2s` | `PASS` | `06-admin-seo-analyst-readonly.png` |
| 5 | دسترسی نوشتاری `/admin/seo` برای نقش `seo_manager` (نمایش دکمه افزودن) | `1.8s` | `PASS` | `07-admin-seo-manager.png` |
| 6 | ورود `super_admin` و بارگذاری داشبورد `/fa/admin` | `2.7s` | `PASS` | `08-admin-dashboard-superadmin.png` |

---

## ۳. موارد اجرا نشده در E2E (`NOT EXECUTED`)

- تست کامل ۲۵ فایل legacy موجود در `abr-energy-frontend/e2e/` روی PostgreSQL ایزوله و محیط Linux VPS (`NOT EXECUTED` — این مجموعه ۶ تست کلیدی پذیرش Release Candidate را روی SQLite ایزوله در Windows پوشش داده است؛ تست رندر بصری PDF روی Linux VPS همچنان بر عهده مالک پیش از Go-Live است).
