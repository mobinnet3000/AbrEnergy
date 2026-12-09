# گزارش بازبینی نهایی و بستن Batch 01 (فازهای 20.1، 20.2 و 20.3)

**تاریخ بازبینی:** 2026-12-02  
**وضعیت نهایی Batch 01:** **NOT CLOSED (بسته نشده — نیازمند تصمیم مالک و اجرای Docker/Linux)**  
**هشدار:** هیچ تغییر کد مهندسی، هیچ کامیت/پوش، و هیچ تغییری روی دیتابیس تولید انجام نشده است.

---

## ۱. جدول طبقه‌بندی یافته‌ها (Findings Classification)

| # | موضوع | طبقه‌بندی | شواهد و مسیر دقیق فایل‌ها | دستور و نتیجه تست / بررسی | نحوه بررسی | ریسک باقیمانده |
|---|---|---|---|---|---|---|
| 1 | **مرجع بصری PSH و کدهای رنگ (`1.jpg` تا `7.jpg`)** | **OWNER DECISION REQUIRED** | `E:\Ilia Jamali\prog\abar\calculator\1.jpg` تا `7.jpg`؛ `AbrEnergy/apps/calculator/psh_zones.py`؛ `AbrEnergy/apps/calculator/management/commands/seed_calculator_foundation.py`؛ `abr-energy-frontend/src/lib/psh-zones.ts`؛ `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`؛ `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx` | بررسی بصری مستقیم هر ۷ تصویر مرجع دست‌نویس: **هیچ کد رنگ HEX** و **هیچ نام زون** (جز عبارت «زون بندی کشور ← ۴ تا ۶ زون» در `6.jpg` و عنوان «خورشیدی» در `7.jpg`) در تصاویر وجود ندارد. کدهای فعلی `#2EC4B6`، `#3AB6FF`، `#FF006E`، `#FB5607` و نام‌های پرتو/شعله/تابان/خورشیدی بدون مرجع بصری در `1.jpg`–`7.jpg` هستند (در مقایسه با رنگ‌های قبلی `#10B981`, `#3B82F6`, `#F59E0B`, `#EF4444` در `seed_calculator_foundation.py`). | بازبینی مستقیم تصاویر + بررسی کد و `git diff` | احتمال عدم تطابق رنگ/نام زون‌ها با نظر نهایی مالک |
| 2 | **بومی‌سازی عربی (`ar`) و رابط کاربری** | **OWNER DECISION REQUIRED** | `AbrEnergy/apps/calculator/psh_zones.py` (خطوط 58، 73، 88، 103)؛ `abr-energy-frontend/src/lib/psh-zones.ts` (خطوط 19، 28، 37، 46)؛ `abr-energy-frontend/src/app/[locale]/admin/zones/page.tsx`؛ `abr-energy-frontend/src/app/[locale]/(public)/calculator/page.tsx`؛ `abr-energy-frontend/locales/ar.json` | بررسی استاتیک کد و فایل‌های ترجمه: نام‌های عربی زون‌ها (`پرتو`، `شعله`، `تابان`، `خورشیدی`) عیناً مشابه فارسی هستند (حرف `پ` در عربی وجود ندارد). ماشین‌حساب عمومی از `dir={isRTL ? 'rtl' : 'ltr'}` و `getLocalizedZoneName()` پشتیبانی می‌کند، اما صفحه ادمین زون‌ها (`admin/zones/page.tsx`) کاملاً هاردکد فارسی است و نام شهر/استان در مدل‌ها `name_ar` ندارد. | بازبینی استاتیک کد و ترجمه‌ها | نمایش واژگان فارسی در رابط عربی (به‌ویژه پنل ادمین زون‌ها و نام شهرها) |
| 3 | **عدم تطابق وابستگی‌ها و Pillow** | **BLOCKED / NOT VERIFIED** | `AbrEnergy/requirements/base.txt`؛ `AbrEnergy/requirements/production.txt`؛ `AbrEnergy/requirements/dev.txt`؛ `AbrEnergy/docker/Dockerfile`؛ `AbrEnergy/docker/Dockerfile.dev` | `python --version` → `Python 3.14.6`؛ `pip show Pillow` → `12.3.0` (خارج از بازه اعلام‌شده `Pillow>=10.3,<10.4` که مربوط به Python 3.12 در Docker است). خروجی `pip check` خطای `django-versatileimagefield 3.1 requires python-magic, which is not installed.` داد (خروج با کد `1`). همچنین `openpyxl` (استفاده‌شده در `city_import_service.py`) در `base.txt` و `production.txt` تعریف نشده است. | اجرای مستقل دستورات `pip show` و `pip check` | عدم امکان اجرای `import_iran_cities` در کانتینر تولید بدون `openpyxl` و عدم تست `Pillow 10.3.x` روی این میزبان |
| 4 | **اصلاح نمونه نامعتبر تست دود PDF (`lithium` با `12V`)** | **FIXED & VERIFIED** | `docs/reports/phase-20.1/linux-docker-validation.md` (خط 43)؛ `docs/reports/phase-20.1/evidence/pdf-smoke-local.log` | جستجوی کل مخزن برای `nominal_voltage_v` و `battery_type.*lithium`: فقط یک مورد نامعتبر در `linux-docker-validation.md` خط 43 یافت شد (`lithium` با `12V` و `104.17 Ah`). به `nominal_voltage_v: 48` و `battery_capacity_ah: 26.04` اصلاح شد و اسکریپت روی ویندوز برای `fa` (36236 بایت)، `ar` (35964 بایت) و `en` (24182 بایت) با فونت `Vazirmatn` پاس شد. | اصلاح فایل + اجرای مستقل اسکریپت PDF | ندارد (تست لینوکس/داکر همچنان منوط به بند 7) |
| 5 | **تطبیق شمارش تست‌ها (27 در برابر 31)** | **VERIFIED** | `AbrEnergy/apps/calculator/tests/test_phase20_psh_zones_and_cities.py`؛ `docs/reports/phase-20.2/boundary-test-results.md`؛ `docs/reports/phase-20-batch-01/complete-test-matrix.md` | اجرای مستقل `python -m pytest apps/calculator/tests/test_phase20_psh_zones_and_cities.py -v`: مجموع **31 تست پاس**. تفکیک دقیق: کلاس `TestPhase20OfficialPSHZones` شامل **27 تست** (1 تعریف + 13 مرزی + 13 ورودی نامعتبر) و کلاس `TestPhase20IranCitiesAndIntegration` شامل **4 تست** یکپارچه‌سازی/اکسل/تعارض/PDF است (`27 + 4 = 31`). هر دو گزارش قبلی با هم سازگارند. | بازبینی کد تست + اجرای مستقل `pytest` | ندارد |
| 6 | **کیفیت شواهد (`evidence/`)** | **FIXED & VERIFIED** | `docs/reports/phase-20.1/evidence/`؛ `docs/reports/phase-20.2/evidence/`؛ `docs/reports/phase-20.3/evidence/`؛ `docs/reports/phase-20-batch-01/evidence/` | پیش از این بازبینی، پوشه‌های `evidence/` فقط شامل `README.md` بودند و لاگ خام یا خروجی واقعی نداشتند. در این بازبینی، لاگ‌های خام اجرای جدید (`pytest-phase20.1.log`، `pdf-smoke-local.log`، `pytest-phase20.2.log`، `pytest-phase20.3.log`، `pytest-calculator.log`، `pytest-full.log`، `vitest-calculator.log`، `tsc-check.log`) تولید و مستند شدند (بدون شبیه‌سازی یا تاریخ‌سازی). | بازبینی دایرکتوری‌ها + اجرای جدید تست‌ها و ذخیره لاگ | شواهد لینوکس/داکر تا زمان اجرای واقعی وجود ندارد |
| 7 | **تأییدیه لینوکس / Docker** | **BLOCKED / NOT VERIFIED** | `AbrEnergy/docker/Dockerfile`؛ `AbrEnergy/docker/Dockerfile.dev`؛ `docs/reports/phase-20.1/linux-docker-validation.md` | بررسی محیط: `docker` نصب نیست و هیچ توزیع WSL فعالی وجود ندارد (`wsl --list --quiet` خطا داد). طبق قانون ایمنی، نرم‌افزار سیستمی نصب نشد. ساخت ایمیج و تست دود روی کانتینر لینوکس اجرا نشده است. | بررسی مستقیم ابزارهای سیستم + بازبینی استاتیک Dockerfileها | ریسک تفاوت رفتاری فونت یا وابستگی‌ها در کانتینر `python:3.12-slim` تا زمان اجرا در CI/Linux |
| 8 | **صحت دیتاست شهرها و آمادگی Staging** | **VERIFIED** (دیتاست) / **DEFERRED TO FINAL RELEASE** (اعمال در Staging/Prod) | `E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx`؛ `AbrEnergy/apps/calculator/city_import_service.py`؛ `AbrEnergy/apps/calculator/management/commands/import_iran_cities.py`؛ `AbrEnergy/apps/calculator/management/commands/sync_iran_city_zones.py` | بررسی مستقل اکسل: **31 استان**، **1,123 شهر**، **0 زوج تکراری** `(province, city)`، **0 سطر ردشده**، بازه PSH از **3.78 تا 6.94**، توزیع زون‌ها: `zone_1: 164`، `zone_2: 183`، `zone_3: 511`، `zone_4: 265`. دستور `sync_iran_city_zones` به‌طور پیش‌فرض dry-run است و تعارض‌ها را بدون `--apply --fix-conflicts` بازنویسی نمی‌کند. اما `import_iran_cities` فاقد پرچم `--dry-run` و شمارنده جداگانه `unchanged` است. | اجرای اسکریپت مستقیم روی فایل اکسل + بازبینی کد دستورات | نیاز به اجرای چک‌لیست Staging پیش از تولید و افزودن `openpyxl` به نیازمندی‌ها |
| 9 | **ایمنی فرمول‌های مهندسی و رگرسیون** | **VERIFIED** | `AbrEnergy/apps/calculator/services.py` (خطوط 40–46، 191–192، 243، 307–313)؛ `AbrEnergy/apps/calculator/calculator.py` | بررسی کد و اجرای کل سوئیت تست (`643 passed`): ضریب PV `0.76`، ضریب ایمنی باتری `1.25`، `ceil(P / panel_w)`، `panel_count * panel_w`، ولتاژ لیتیوم `48 V` و اسیدی `12 V` کاملاً دست‌نخورده است. محاسبه‌گر از PSH واقعی شهر استفاده می‌کند نه `psh_value` نمایشی زون. | بازبینی مستقیم کد + اجرای مستقل 643 تست بک‌اند و 44 تست فرانت‌اند | ندارد |

---

## ۲. چک‌لیست استقرار فقط در Staging (Staging-Only Deployment Checklist)

> ⚠️ این چک‌لیست در این بازبینی **اجرا نشده است** و برای استفاده در مرحله استقرار Staging تهیه شده است.

1. **پشتیبان‌گیری (Backup):** تهیه بکاپ کامل از دیتابیس Staging پیش از هرگونه تغییر.
2. **اجرای آزمایشی (Dry-Run):** اجرای `python manage.py sync_iran_city_zones` (بدون `--apply`) برای مشاهده وضعیت فعلی شهرها، موارد بدون زون و تعارض‌های احتمالی.
3. **بازبینی تغییرات پیشنهادی:** بررسی دقیق خروجی JSON/متنی تعارض‌ها (`conflicts`) و اطمینان از در دسترس بودن فایل `Iran-Cities - PSH.xlsx` و پکیج `openpyxl`.
4. **تأیید صریح مالک (Explicit Owner Approval):** دریافت تأییدیه کتبی مالک برای رنگ‌ها/نام‌های زون و اجرای `seed_calculator_foundation` و `import_iran_cities --assign-zones` (و در صورت وجود تعارض، تصمیم‌گیری درباره `--fix-conflicts`).
5. **اعمال در Staging:** اجرای دستورات تأییدشده در محیط Staging (هرگز در محیط تولید بدون تأیید مجدد اجرا نشود).
6. **تأیید شمارش‌ها و شهرهای نمونه:** بررسی `total_provinces == 31`، `total_cities == 1123`، توزیع زون‌ها (`164 / 183 / 511 / 265`) و تست شهرهای نمونه از هر ۴ زون در ماشین‌حساب، PDF و کارت انرژی.
7. **ثبت نتایج:** ذخیره خروجی کامل دستورات و تست‌های تاییدیه در گزارش استقرار.

---

## ۳. جمع‌بندی و توصیه نهایی

با توجه به معیارهای پذیرش نهایی Batch 01:
- معیارهای فرمول‌ها، شمارش تست‌ها (27+4=31)، اصلاح نمونه `lithium/12V`، صحت فایل اکسل 1,123 شهر و اجرای کامل تست‌های ویندوز (**643 تست بک‌اند** + **44 تست فرانت‌اند** + **0 خطای TypeScript**) همگی **تأیید** شدند.
- اما **۳ مورد باز** مانده است:
  1. تأیید مالک برای رنگ‌های HEX و نام‌های زون PSH (به دلیل نبود کد رنگ و نام زون در `1.jpg`–`7.jpg`) — **مسدودکننده بستن Batch 01**.
  2. وضعیت بومی‌سازی عربی زون‌ها و فارسی‌بودن پنل ادمین زون‌ها — **نیازمند تصمیم مالک**.
  3. تأییدیه لینوکس/Docker و تطابق وابستگی‌ها (`Pillow>=10.3,<10.4` روی Python 3.12، `python-magic`، و نبود `openpyxl` در `production.txt`) — **BLOCKED / NOT VERIFIED** (مسدودکننده انتشار نهایی تولید، و در صورت نیاز به اطمینان از تصویر داکر، باید روی هاست لینوکس/CI اجرا شود).

**توصیه نهایی:** **Batch 01 NOT CLOSED** — پیش از شروع Batch 02 (فازهای 20.4 تا 20.6)، تأییدیه مالک روی موارد باز دریافت شود.
