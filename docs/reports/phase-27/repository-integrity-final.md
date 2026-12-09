# گزارش یکپارچگی مخزن و ممیزی نهایی Git (Repository Integrity Final Audit) — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **آخرین Commit:** `9a67c67` (`phase26`)

---

## ۱. وضعیت Git پیش و پس از فاز ۲۷

| معیار | پیش از تست‌های فاز ۲۷ | پس از تست‌ها و پاک‌سازی ایزوله | توضیح |
|---|---|---|---|
| شاخه فعال | `master` | `master` | بدون `commit`، `push`، `merge`، `tag` یا دستور مخرب |
| Tracked Modified (`M`) | `0` | `0` | `tsconfig.json` پس از بیلد موقت `.next-p27-e2e` به حالت دقیق `HEAD` بازگردانده شد |
| Tracked Deleted (`D`) | `0` | `0` | بدون تغییر |
| Untracked (`git status --short`) | `0` | `1` (`docs/reports/phase-27/`) | فقط پوشه گزارش‌ها و شواهد فاز ۲۷ |

### دستورات اجراشده و خروجی واقعی
- `git branch --show-current` → `master` (Exit Code: `0`)
- `git status --short` (پیش از شروع) → خروجی خالی (Exit Code: `0`)
- `git status --porcelain=v1 -uall` (پیش از شروع) → `0` خط (Exit Code: `0`)
- `git status --short` (پس از اجرای `pytest`، `vitest`، `next build` و Playwright E2E) → فقط `?? docs/reports/phase-27/` (Exit Code: `0`)

---

## ۲. تطبیق تغییر فاز ۲۶ و وضعیت ۲,۵۶۵ فایل `AbrEnergy/media/`

### الف) پنج فایل اصلاح‌شده در فاز ۲۶
بررسی `git diff 098c0f7..9a67c67 --stat` تایید کرد که هر ۵ فایل مورد انتظار فاز ۲۶ در Commit `9a67c67` ثبت شده‌اند:
1. [test.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/test.py) (`+4` خط): هدایت `MEDIA_ROOT` تست به `tempfile.mkdtemp(prefix="abrenv_test_media_")`.
2. [conftest.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/conftest.py) (`+17` خط): پاک‌سازی پوشه موقت در `pytest_sessionfinish`.
3. [admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts) (`+13` خط): افزودن `SEO_MANAGER_ROLES` و `canManageSeo`.
4. [page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/admin/seo/page.tsx) (`+51/-22` خط): مخفی‌سازی کنترل‌های نوشتاری سئو برای نقش `analyst`.
5. [seo-dashboard.test.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/admin/seo/seo-dashboard.test.tsx) (`+42` خط): افزودن ۲ تست واحد برای `analyst` و `seo_manager`.

### ب) آشتی آمار فایل‌های `AbrEnergy/media/` (`2,565` فایل)
- در گزارش فاز ۲۶، تعداد فایل‌های Tracked در `AbrEnergy/media/` برابر **13,630** و تعداد فایل‌های Untracked ناشی از اجراهای قدیمی `pytest` برابر **2,565** ثبت شده بود (`13,630 + 2,565 = 16,195`).
- در تاریخ `2026-12-09 08:04:36 +0330`، مالک پروژه تغییرات انباشته (از جمله این ۲,۵۶۵ فایل و گزارش‌های فاز ۲۶) را در Commit `9a67c67` (`phase26`، مجموع `3,135 files changed`) ثبت کرده است.
- شمارش فعلی فایل‌ها در `AbrEnergy/media/` برابر **`16,195`** فایل است که دقیقاً با `13,630 + 2,565` منطبق است.
- **بررسی پس از اجرای `pytest` در فاز ۲۷:** تعداد فایل‌های `AbrEnergy/media/` پس از اجرای کامل `660` تست `pytest` همچنان دقیقاً **`16,195`** باقی ماند (**۰ فایل جدید**). هیچ فایل قدیمی یا مدیایی در فاز ۲۷ حذف یا تغییر داده نشد.
- **نکته باز (غیرمسدودکننده):** وجود ۲,۵۶۵ فایل آزمایشی قدیمی که در `9a67c67` وارد تاریخچه Git شده‌اند، در صورت تمایل مالک می‌تواند در یک پاک‌سازی اختیاری پس از v1 بررسی شود.
