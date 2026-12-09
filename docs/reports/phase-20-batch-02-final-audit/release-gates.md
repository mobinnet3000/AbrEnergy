# Release Gates & Engineering Decisions Audit — Batch 02

**Audit Date:** 2026-12-02  
**Inspected Reports:**
- `docs/reports/phase-20-batch-02/final-remaining-blockers.md`
- `docs/reports/phase-20-batch-02/engineering-decisions.md`
- `docs/reports/phase-20-batch-02/security-review.md`
- `docs/reports/phase-20-batch-01/migration-safety.md`
- `docs/reports/phase-20-batch-01/final-remaining-blockers.md`

---

## ۱. بررسی RG-01 — Docker / Linux Smoke Test

| معیار بررسی | نتیجه ممیزی |
|---|---|
| **آیا Docker روی میزبان در دسترس نبوده؟** | **بله، تأیید شد.** دستور `Get-Command docker -ErrorAction SilentlyContinue` روی میزبان ویندوز خروجی خالی برگرداند (`docker` نصب نیست). |
| **آیا راه جایگزین معتبر برای تست Linux وجود داشته؟** | در میزبان فعلی خیر (بدون Docker یا ماشین لینوکسی). |
| **کدام وابستگی‌ها یا رفتارهای محیط Linux هنوز تأیید نشده‌اند؟** | ۱. ساخت واقعی ایمیج `python:3.12-slim` با `AbrEnergy/docker/Dockerfile` و `Dockerfile.dev`.<br>۲. نصب و عملکرد واقعی `python-magic>=0.4.27,<0.5` همراه با پکیج سیستمی `libmagic1`.<br>۳. نصب و سازگاری `Pillow>=10.3,<10.4` روی `python:3.12-slim` همراه با `libjpeg-dev`, `zlib1g-dev`, `libpng-dev`.<br>۴. کشف و رندر فونت‌های `Vazirmatn` و `fonts-dejavu-core` در محیط Linux برای تولید PDF و PNG. |
| **وضعیت نهایی RG-01** | **`BLOCKED / NOT VERIFIED`** — باید حتماً پیش از انتشار نهایی در CI یا محیط Linux اجرا و تأیید شود. |

---

## ۲. بررسی RG-02 — Migrations (بدون اجرا در ممیزی)

| Migration | اپلیکیشن | وابستگی | عملیات | مخرب / غیرقابل بازگشت؟ | ضرورت برای انتشار |
|---|---|---|---|---|---|
| `0003_user_token_version` | `users` | `('users', '0002_alter_user_role')` | افزودن فیلد `token_version` (`PositiveIntegerField(default=1)`) به مدل `User` | **خیر (Additive-only)** | **ضروری** (برای Token Revocation و جلوگیری از `ProgrammingError` روی جدول `users_user`) |
| `0011_phase19_analytics_indexes` | `calculator` | `('calculator', '0010_anonymoussession')`, `AUTH_USER_MODEL` | افزودن ۵ ایندکس روی `CalculationHistory` و `EnergyCard` | **خیر (Index-only)** | **ضروری** (برای هم‌ترازی اسکیمای تحلیل‌ها و کارایی کوئری‌های داشبورد ادمین) |
| `0012_phase19_7_catalog_multilingual_names` | `calculator` | `('calculator', '0011_phase19_analytics_indexes')` | افزودن ۵ ستون `CharField(blank=True, default='')` (`name_ar` روی 4 مدل و `name_en` روی `SolarPanel`) | **خیر (Additive-only)** | **ضروری** (مدل‌های کد فعلی این فیلدها را دارند؛ بدون اجرای `0012` کوئری‌های ORM با `ProgrammingError` خطا می‌دهند) |

- **ترتیب اجرا در زمان Release (پس از بکاپ کامل DB):** `users.0003_user_token_version` → `calculator.0011_phase19_analytics_indexes` → `calculator.0012_phase19_7_catalog_multilingual_names` (از طریق `python manage.py migrate`).
- **وضعیت نهایی RG-02:** **`DEFERRED TO RELEASE`** (مطابق قوانین ممیزی، هیچ Migration اجرا نشد).

---

## ۳. بررسی سایر موارد فنی و امنیتی

1. **وضعیت `python-magic` و وابستگی‌های سیستم‌عامل:**
   - در `AbrEnergy/requirements/base.txt` و `production.txt`: `python-magic>=0.4.27,<0.5` و `Pillow>=10.3,<10.4` تنظیم شده‌اند.
   - در `AbrEnergy/docker/Dockerfile` و `Dockerfile.dev`: هر دو شامل `libmagic1` و `fonts-dejavu-core` هستند.
   - **محدودیت ویندوز (تأییدشده از گزارش Batch 01):** روی ویندوز به‌دلیل استفاده از `python-magic-bin`، دستور `pip check` خطای نام پکیج با `django-versatileimagefield` می‌دهد که مختص ویندوز است؛ صحت واقعی در لینوکس به `RG-01` وابسته است.
2. **فونت `Vazirmatn` و Embed شدن Regular/Bold:**
   - فایل‌های `Vazirmatn-Regular.ttf`، `Vazirmatn-Bold.ttf` و `OFL.txt` در `AbrEnergy/apps/calculator/fonts/` موجودند.
   - تست‌های `test_phase19_9_pdf_fonts.py` (شامل بررسی `b"Vazirmatn-Regular"` و `b"Vazirmatn-Bold"` در بایت‌های PDF خروجی و رندر PNG در ۳ زبان `fa`, `ar`, `en`) در اجرای کامل `pytest` پاس شده‌اند.
3. **وضعیت واقعی تست PDF و PNG در سه زبان:**
   - فایل‌های نمونه در `docs/reports/phase-20.6/evidence/` موجودند: `sample-calculation-{fa,en,ar}.pdf` و `sample-energy-card-{fa,en,ar}.png`.
   - تولید و صحت ساختار با تست‌های خودکار `test_phase19_6_pdf_rtl.py` و `test_phase19_9_pdf_fonts.py` تأیید شده است.
4. **موارد امنیتی باقی‌مانده از Phase 18 و Phase 19:**
   - موارد کلیدی (مالکیت `CalculationHistory` و `EnergyCard`، هش SHA-256 برای `EnergyCardShareToken`، عدم افشای PII در `PublicEnergyCardSerializer`، دانلود خصوصی PNG بدون اجبار شماره تلفن، و سرور-محور بودن محاسبات) در `test_phase18_3_*`، `test_phase18_4_*` و `test_phase17_1_*` همگی پاس شده‌اند.
5. **تصمیمات مالک و محدودیت‌های مهندسی:**
   - تصمیمات `OD-01` (پالت ۴ زون PSH) و `OD-02` (سیاست Fallback عربی) در Batch 01 تأیید و بسته شده‌اند.
   - فرمول‌های مهندسی مصوب (`0.76`, `1.25`, `48V`, `12V`, `ceil(P / panel_w)`) بدون تغییر حفظ شده‌اند.
6. **مواردی که نباید در Batch 03 مجدداً پیاده‌سازی شوند:**
   - ساختار RBAC تفکیکی کاتالوگ (`IsCalculatorCatalogAdmin`) در برابر زون‌ها (`IsCalculatorAdmin`).
   - محافظت حذف فیزیکی `409 Conflict` برای کاتالوگ تاریخچه‌دار و نمایش `detail` در UI.
   - مکانیزم `invalidateResult()` برای باطل‌سازی نتایج منقضی در ماشین‌حساب.
   - سیستم فونت `Vazirmatn`، زون‌بندی ۴گانه PSH و سیاست Fallback عربی.
