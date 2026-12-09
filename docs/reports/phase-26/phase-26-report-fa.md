# گزارش جامع فاز ۲۶ (Phase 26 Final Report) — بستن نسخه اول و رفع نواقص بحرانی

**پروژه:** AbarEnergy (`E:\Ilia Jamali\prog\abar\AbrEnergy`)  
**شاخه:** `master`  
**تاریخ:** 2026-12-08  
**وضعیت نهایی فاز ۲۶:** **`PASS WITH LIMITATIONS`**

---

## ۱. خلاصه مدیریتی

در فاز ۲۶، محدوده تثبیت‌شده **Release v1** بررسی و نواقص واقعی و قابل‌رفع نسخه اول بدون توسعه قابلیت جدید، بدون تغییر فرمول‌های مهندسی و بدون انجام Deploy برطرف شدند:

1. **منشأ ۱۳۵ فایل مشکوک Git (`HYG-01`):** مشخص شد که برخلاف فرضیه اولیه فاز ۲۵، این فایل‌ها ناشی از `next build` نیستند؛ بلکه هر بار اجرای `pytest` به‌دلیل ارث‌بری `MEDIA_ROOT` در `config/settings/test.py` دقیقاً **۱۳۵ فایل آزمایشی** داخل `AbrEnergy/media/` ایجاد می‌کرد. با ایزوله‌سازی `MEDIA_ROOT` به پوشه موقت سیستم و پاک‌سازی خودکار در `pytest_sessionfinish`، این مشکل ریشه‌ای برطرف شد و هیچ فایل قدیمی کاربر حذف نگردید.
2. **تصمیم قطعی مالک درباره `FUNC-01`:** بازیابی ایمیلی رمز عبور با وضعیت **`DEFERRED TO POST-V1 — OWNER APPROVED`** ثبت شد. اندپوینت `POST /api/v1/auth/password-reset/` همچنان `501` برمی‌گرداند و صفحه `/forgot-password` در هر سه زبان بدون وعده ایمیلی، کاربر را به پشتیبانی ارجاع می‌دهد.
3. **رفع `UX-02`:** در صفحه `/admin/seo` دکمه‌های افزودن و حذف کلمه کلیدی برای نقش فقط‌خواندنی `analyst` مخفی شدند تا رابط کاربری با محدودیت `403` در Backend (`IsSeoAccess`) هم‌تراز شود؛ ۲ تست واحد جدید نیز اضافه شد.
4. **موارد منتقل‌شده به Post-v1:** مورد ظاهری `UX-01` (متن فارسی ثابت در `/admin/seo`) و `UX-03` (دکمه‌های حذف حساب/محاسبه در UI) بدون تغییر در Post-v1 حفظ شدند.

---

## ۲. تغییرات انجام‌شده در فاز ۲۶

- [test.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/test.py): هدایت `MEDIA_ROOT` تست به پوشه موقت `tempfile.mkdtemp(prefix="abrenv_test_media_")`.
- [conftest.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/conftest.py): پاک‌سازی پوشه موقت تست در `pytest_sessionfinish`.
- [admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts): افزودن `SEO_MANAGER_ROLES` و `canManageSeo`.
- [page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/admin/seo/page.tsx): مخفی‌سازی کنترل‌های نوشتاری سئو برای نقش‌های غیرمجاز (از جمله `analyst`).
- [seo-dashboard.test.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/admin/seo/seo-dashboard.test.tsx): افزودن ۲ تست واحد برای رفتار `analyst` و `seo_manager`.

---

## ۳. نتایج تست‌ها و مقایسه با فاز ۲۵

- **Backend:**
  - `python manage.py check`: `PASS` (۰ خطا)
  - `python manage.py makemigrations --check --dry-run`: `PASS` (`No changes detected`)
  - `python -m pytest --tb=short -q`: **`660 passed`**, `0 failed`, `0 skipped`, `1 warning` (`openpyxl`) در **25.28s** (تعداد فایل‌های Untracked در `AbrEnergy/media/` پس از اجرا: **۰ فایل اضافه**).
- **Frontend:**
  - `npm run typecheck`: `PASS` (**0 errors**)
  - `npm run lint`: `PASS` (**0 errors**, 54 warnings)
  - `npm test` (`vitest run`): **`126 test files passed`**, **`885 tests passed`** در **45.02s** (+2 تست جدید در `seo-dashboard.test.tsx`).
  - `npm run build` (`next build`): **`PASS`** (بیلد کامل App Router بدون خطا).
- **E2E (Playwright):** به‌دلیل نبود محیط ایزوله و سرور زنده/دیتابیس آزمایشی مستقل، اجرا نشد (`NOT EXECUTED`).

---

## ۴. بررسی ایمنی Git (پیش و پس از فاز ۲۶)

- **شاخه:** `master` (بدون Commit، Push، Merge یا دستور مخرب Git)
- **Modified:** از `58` به `63` (+5 فایل اصلاح‌شده در فاز ۲۶)
- **Deleted:** `86` (ثابت، مربوط به آرشیو مستندات فاز ۲۴.۴)
- **Untracked (`git status --porcelain`):** از `2,632` به `2,633` (+1 پوشه جدید `docs/reports/phase-26/`؛ فایل‌های `AbrEnergy/media/` همچنان `2,565` فایل در `-uall` بدون هیچ افزایش جدید).

---

## ۵. محدودیت‌ها، ریسک‌ها و پیشنهاد گام بعدی

- **محدودیت‌ها:** عدم اجرای Playwright E2E در محیط محلی بدون دیتابیس ایزوله، و عدم تست عملی روی Linux VPS (`INF-01`, `INF-03`, `INF-04`).
- **پیشنهاد گام بعدی (در انتظار تایید مالک):**
  1. بازبینی و تایید بسته گزارش‌های فاز ۲۶ توسط مالک.
  2. ورود به فاز ۲۷ / آماده‌سازی Release Candidate روی محیط Staging ایزوله (اجرای Playwright E2E) و سپس استقرار مستقیم توسط مالک روی VPS لینوکس طبق [vps-readiness-audit.md](./vps-readiness-audit.md).

*(فاز ۲۶ با وضعیت **`PASS WITH LIMITATIONS`** متوقف شد و در انتظار تایید مالک است.)*
