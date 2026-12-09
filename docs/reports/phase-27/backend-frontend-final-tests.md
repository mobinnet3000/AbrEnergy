# گزارش نتایج نهایی تست‌های Backend و Frontend — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **Commit:** `9a67c67`

---

## ۱. نتایج Backend (`AbrEnergy/`)

| بررسی | دستور دقیق | Exit Code | نتیجه واقعی فاز ۲۷ | مقایسه با Baseline فاز ۲۶ |
|---|---|---|---|---|
| Django System Check | `python manage.py check` | `0` | `System check identified no issues (0 silenced).` | برابر (`PASS`) |
| Migration Consistency | `python manage.py makemigrations --check --dry-run` | `0` | `No changes detected` | برابر (`PASS`) |
| Full Pytest Suite | `python -m pytest --tb=short -q` | `0` | **`660 passed`, `0 failed`, `0 skipped`, `1 warning` (`openpyxl`)** در **`55.09s`** | برابر (`660 passed`) |
| ایزوله‌سازی `MEDIA_ROOT` | شمارش فایل‌های `AbrEnergy/media/` پس از `pytest` | `0` | **`16,195`** (بدون هیچ فایل جدید؛ **۰ فایل اضافه**) | تاییدشده |

---

## ۲. نتایج Frontend (`abr-energy-frontend/`)

| بررسی | دستور دقیق | Exit Code | نتیجه واقعی فاز ۲۷ | مقایسه با Baseline فاز ۲۶ |
|---|---|---|---|---|
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | `0` | **`PASS`** (`0 errors`) | برابر (`0 errors`) |
| ESLint | `npm run lint` (`eslint`) | `0` | **`PASS`** (`0 errors`, `54 warnings`) | برابر (`0 errors`, `54 warnings`) |
| Vitest (اجرای اول — پیش‌فرض موازی) | `npm test` (`vitest run`) | `1` | `125 passed, 1 failed` (`884/885 passed`) در `127.24s` — Timeout `5000ms` روی `media-picker-dialog.test.tsx:397` به‌دلیل فشار CPU موازی | ناپایداری زمانی تحت بار موازی |
| Vitest (اجرای تک‌فایل) | `npx vitest run src/components/shared/media-picker-dialog.test.tsx` | `0` | **`19/19 passed`** در `2.22s` (تست خط ۳۹۷ در `879ms` پاس شد) | تایید شد مشکل زمان‌بندی موازی بوده است |
| Vitest (اجرای کامل با کنترل Worker) | `npx vitest run --maxWorkers=2` | `0` | **`126 test files passed`, `885 tests passed`** در **`242.20s`** | برابر (`126 files / 885 tests`) |
| Production Next.js Build | `npm run build` (`next build` با `NEXT_DIST_DIR=.next-p27-e2e`) | `0` | **`PASS`** (بیلد کامل App Router بدون خطا؛ ۵۴ هشدار ESLint بدون خطا) | برابر (`PASS`) |
