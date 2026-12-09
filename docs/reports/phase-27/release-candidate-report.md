# گزارش نهایی Release Candidate (Release Candidate Report) — Phase 27

**پروژه:** AbarEnergy | **شاخه:** `master` | **Commit:** `9a67c67` | **تاریخ:** 2026-12-09

## حکم نهایی (Final Verdict)

**`PASS WITH LIMITATIONS — OWNER ACCEPTANCE REQUIRED`**

---

## ۱. تفکیک وضعیت تاییدشده در برابر موارد نیازمند اقدام مالک

### الف) تاییدشده در محیط محلی (Local Verification)
- **Git و بهداشت مخزن:** شاخه `master` تمیز؛ ۰ تغییر ناخواسته؛ ۰ فایل اضافه در `AbrEnergy/media/` پس از `pytest` (`16,195` فایل ثابت).
- **Backend:** `manage.py check` (Exit `0`)، `makemigrations --check --dry-run` (Exit `0`)، `pytest`: **`660 passed`** (`55.09s`).
- **Frontend:** `tsc --noEmit` (**0 errors**)، `eslint` (**0 errors**, 54 warnings)، `vitest --maxWorkers=2`: **`126 files / 885 tests passed`** (`242.20s`؛ با ثبت شفاف ۱ Timeout `5000ms` در اجرای موازی اول روی `media-picker-dialog.test.tsx` که در اجرای تک‌فایل در `2.22s` و در اجرای `--maxWorkers=2` پاس شد)، `next build`: **`PASS`**.
- **یکپارچگی مهندسی و امنیت:** فرمول‌ها (`P = E / (PSH × 0.76)`، `B = 1.25 × E × D / V`)، مرزهای `5.5`/`6.0`/`6.5`، رنگ‌ها، کوکی‌های `HttpOnly`، CSRF، RBAC و تصمیم `FUNC-01` تایید شدند.

### ب) تاییدشده در محیط ایزوله Playwright E2E
- روی پشته ایزوله (`127.0.0.1:8001` با SQLite و `MEDIA_ROOT` موقت + `localhost:3001` با بیلد `.next-p27-e2e`): **`6/6 passed (20.5s)`** (Exit `0`).
- شامل: محاسبه‌گر عمومی و RTL/LTR، انتخاب شهر/PSH و محاسبه، خروجی PDF، احراز هویت و مالکیت تاریخچه/کارت انرژی و دانلود PNG، رفتار فقط‌خواندنی `analyst` در `/admin/seo`، داشبورد `super_admin` و چیدمان واکنش‌گرا (`1440×900`, `768×1024`, `390×844`).

### ج) نیازمند بررسی مالک روی Linux VPS (`INF-01`, `INF-03`, `INF-04`)
- نصب و اجرای واقعی روی Linux، تطابق نسخه Django در `requirements/production.txt`، تنظیم `.env` و گواهی TLS، راه‌اندازی PostgreSQL + Redis + Gunicorn + Nginx، تست Backup/Restore و **بازبینی بصری خروجی PDF (`fa`/`ar`/`en`) روی Linux**.

### د) موارد منتقل‌شده به Post-v1
- `FUNC-01` (بازیابی ایمیلی رمز عبور)، `UX-01`، `UX-03`، `INF-02` (Dockerfile فرانت‌اند در صورت نیاز به Docker)، `ENH-01..ENH-04` و داده‌های علمی تاییدنشده (`ACC-06`).
