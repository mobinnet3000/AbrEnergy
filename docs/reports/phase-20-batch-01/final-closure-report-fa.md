# گزارش نهایی بستن Batch 01 (Phases 20.1–20.3)

**تاریخ:** 2026-12-02  
**وضعیت نهایی Batch 01:** **`CLOSED FOR DEVELOPMENT`**

---

## ۱. تصمیمات قطعی مالک (ثبت و تثبیت‌شده)

1. **پالت رسمی زون‌های PSH (`APPROVED`):**
   - **Zone 1 — پرتو / `Ray`:** `#2EC4B6` (`PSH < 5.5`)
   - **Zone 2 — شعله / `Flare`:** `#3AB6FF` (`5.5 <= PSH < 6.0`)
   - **Zone 3 — تابان / `Taban`:** `#FF006E` (`6.0 <= PSH <= 6.5`)
   - **Zone 4 — خورشیدی / `Khorshidi`:** `#FB5607` (`PSH > 6.5`)
   - مقادیر در Backend (`AbrEnergy/apps/calculator/psh_zones.py`)، Frontend (`abr-energy-frontend/src/lib/psh-zones.ts`)، Admin Zones، ماشین‌حساب، API و تست‌ها یکپارچه و تأیید شدند.

2. **سیاست Fallback زبان عربی (`APPROVED`):**
   - نام رسمی زون‌ها در زبان عربی (`ar`) با نام لاتین مصوب نمایش داده می‌شود: `Ray`, `Flare`, `Taban`, `Khorshidi`.
   - نام شهرهایی که ترجمه عربی معتبر ندارند، از نام فارسی مرجع (`name`) به‌عنوان Fallback استفاده می‌کنند؛ هیچ ترجمه حدسی یا خودکار تولید نمی‌شود و داده‌های PSH و استان دست‌نخورده‌اند.
   - مستند سیاست در [`docs/user-guides/technical/i18n-fallback-policy.md`](../../user-guides/technical/i18n-fallback-policy.md) ثبت شد.

---

## ۲. خلاصه اقدامات فنی و بررسی‌های نهایی

1. **تعیین تکلیف `python-magic` و Requirements:**
   - `django-versatileimagefield 3.1` در `articles`, `core`, `media_manager`, `users` استفاده شده و در `versatileimagefield/utils.py` از `magic.from_buffer(..., mime=True)` بهره می‌برد.
   - `AbrEnergy/requirements/base.txt` و `production.txt` هر دو `python-magic>=0.4.27,<0.5` را بدون تضعیف محدودیت نسخه دارند؛ `dev.txt` نیز از `base.txt` ارث‌بری می‌کند.
   - به `AbrEnergy/docker/Dockerfile.dev` بسته سیستم‌عامل `libmagic1` اضافه شد (هماهنگ با `AbrEnergy/docker/Dockerfile`).
   - در میزبان ویندوز، `python-magic-bin 0.4.14` نصب است و `import magic` در زمان اجرا موفق است، اما `pip check` به‌دلیل تفاوت نام توزیع `python-magic-bin` با متادیتای `python-magic` با کد `1` خارج می‌شود (محدودیت محیط ویندوز؛ PASS اعلام نشد).

2. **بررسی غیرمخرب Migrationهای `0011` و `0012`:**
   - `showmigrations` نشان داد `0011_phase19_analytics_indexes` و `0012_phase19_7_catalog_multilingual_names` (و `users.0003_user_token_version`) در `abrenv_db` محلی اعمال نشده‌اند.
   - `makemigrations --check --dry-run` خروجی `No changes detected` داد.
   - با `sqlmigrate` تأیید شد که `0011` صرفاً ۵ ایندکس می‌سازد و `0012` صرفاً ۵ ستون `CharField(blank=True, default='')` اضافه می‌کند؛ هیچ حذف یا بازنویسی داده وجود ندارد.
   - برای انتشار Staging/Production **لازم** هستند (پیش‌نیاز: بکاپ دیتابیس و اجرای `migrate`). هیچ Migration در این مرحله اجرا نشد.

3. **اعتبارسنجی مرزی PSH (Backend و Frontend):**
   - هر ۶ مقدار مرزی (`5.49 → Ray`, `5.50 → Flare`, `5.99 → Flare`, `6.00 → Taban`, `6.50 → Taban`, `6.51 → Khorshidi`) در تست‌های Backend (`pytest`) و Frontend (`vitest`) با رفتار کاملاً یکسان تأیید شدند.

---

## ۳. خلاصه نتایج تست‌ها
- **Backend (`pytest`):** **644 passed** (`Exit Code: 0`) — شامل 32 تست Phase 20 و 16 تست PDF/Font.
- **Frontend:**
  - `npx tsc --noEmit`: **0 errors** (`Exit Code: 0`)
  - `npx vitest run`: **873 passed** across **122 test files** (`Exit Code: 0`)
  - `npm run lint`: **0 errors** (53 pre-existing warnings, `Exit Code: 0`)
  - `npm run build`: **Compiled successfully** (`Exit Code: 0`)
- **`pip check` (Windows):** **Exit Code: 1** (`python-magic` vs `python-magic-bin` on Windows).
- **Docker / Linux (`RG-01`):** **`BLOCKED / NOT VERIFIED`** (عدم وجود Docker روی میزبان ویندوز).
