# دروازه پذیرش نسخه اول (Release Gate) — Phase 25

**تاریخ:** 2026-12-08 | **شاخه:** `master` | **وضعیت کلی:** **`PASS WITH LIMITATIONS`**

| شناسه Gate | معیار پذیرش نسخه اول | وضعیت | شواهد واقعی Pass / Fail / Blocked |
|---|---|---|---|
| **RG-01** | صحت فرمول‌های ماشین‌حساب و زون‌های PSH | `PASS` | تطابق کامل `services.py`، `psh_zones.py` و `psh-zones.ts`؛ پاس شدن تمامی تست‌های `calculator` در `pytest` و `vitest` |
| **RG-02** | سلامت کد Backend (System Check، Migration و ۶۶۰ تست) | `PASS` | `manage.py check` (۰ خطا)، `makemigrations --check --dry-run` (بدون تغییر)، `pytest`: **660 passed, 0 failed, 0 skipped** |
| **RG-03** | سلامت کد Frontend (TypeScript، ESLint، Vitest و Build) | `PASS` | `tsc --noEmit` (۰ خطا)، `eslint` (۰ خطا / ۵۴ هشدار)، `vitest`: **126 files / 883 tests passed**، `next build` موفق |
| **RG-04** | هم‌ترازی بومی‌سازی سه‌زبانه (`fa`, `ar`, `en`) | `PASS WITH LIMITATION` | برابری **1,608 کلید** در هر سه زبان؛ استثنای شناخته‌شده `UX-01` (متن فارسی ثابت در `/admin/seo`) و `ACC-05` |
| **RG-05** | امنیت هسته، کوکی `HttpOnly`، CSRF و RBAC | `PASS` | تایید در `auth.py`، `permissions.py` و تست‌های امنیتی/RBAC؛ نکته غیرمسدودکننده `UX-02` در UI `/admin/seo` |
| **RG-06** | بازیابی رمز عبور (`FUNC-01`) | `OWNER DECISION REQUIRED` | اندپوینت `POST /api/v1/auth/password-reset/` پاسخ `501` می‌دهد؛ نیازمند تصمیم مالک برای پیاده‌سازی SMTP یا انتقال به Post-v1 |
| **RG-07** | تست‌های E2E مرورگر (Playwright) در محیط ایزوله | `BLOCKED (ENV)` | به دلیل نیاز به سرور زنده و نبود دیتابیس ایزوله E2E در این فاز اجرا نشد |
| **RG-08** | تایید محیط Linux VPS، PDF روی Linux و Backup/Restore | `BLOCKED (VPS)` | `INF-01`, `INF-03`, `INF-04`: وابسته به اجرای بررسی‌ها روی VPS مقصد توسط مالک پیش از Go-Live |
| **RG-09** | حفظ تغییرات کاربر و یکپارچگی آرشیو مستندات ۲۴.۴ | `PASS` | هیچ دستور مخرب Git اجرا نشد؛ ۸۶ فایل آرشیوی + `README.md` در `docs/archive/legacy/phase-12.36/` سالم هستند |
