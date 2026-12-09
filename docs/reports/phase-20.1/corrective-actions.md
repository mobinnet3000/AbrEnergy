# اقدامات اصلاحی فاز 20.1 (وابستگی‌ها، PDF، فونت و محیط Linux/Docker)

**تاریخ:** 2026-12-02  
**وضعیت:** اصلاحات قابل انجام در محیط ویندوز اجرا و تأیید شد؛ بررسی Docker/Linux همچنان `BLOCKED / NOT VERIFIED` است.

## ۱. مشکل شناسایی‌شده در ممیزی قبلی
- پکیج `openpyxl` در `AbrEnergy/apps/calculator/city_import_service.py` و `AbrEnergy/apps/calculator/analytics_excel.py` استفاده می‌شد، اما در `AbrEnergy/requirements/base.txt` و `AbrEnergy/requirements/production.txt` ثبت نشده بود.
- وضعیت ناسازگاری محیط ویندوز (`Python 3.14.6`، `Pillow 12.3.0`، نبود `python-magic` برای `django-versatileimagefield`) و در دسترس نبودن Docker/WSL نیاز به ثبت شفاف داشت.

## ۲. اصلاحات اجراشده
1. بررسی تمام محل‌های استفاده از `openpyxl`:
   - `AbrEnergy/apps/calculator/city_import_service.py`
   - `AbrEnergy/apps/calculator/analytics_excel.py` (خروجی اکسل تحلیلی در محیط تولید)
   - `AbrEnergy/apps/calculator/tests/test_phase19_2_remediation.py`
   - `AbrEnergy/apps/calculator/tests/test_phase19_analytics.py`
2. افزودن `openpyxl>=3.1,<3.2` به هر دو فایل:
   - `AbrEnergy/requirements/base.txt` (خط ۱۳)
   - `AbrEnergy/requirements/production.txt` (خط ۱۳)
3. اعتبارسنجی Import و بررسی محیط:
   - `python -c "import openpyxl; print(openpyxl.__version__)"` → `3.1.5` (خروج با کد `0`).
   - ذخیره خروجی کامل `pip show` و `pip check` در `docs/reports/phase-20.1/evidence/pip-check.log`.

## ۳. موارد باقی‌مانده / محیطی
- `pip check` روی میزبان ویندوز با کد `1` خارج شد: `django-versatileimagefield 3.1 requires python-magic, which is not installed.`
- `Pillow` نصب‌شده روی میزبان ویندوز `12.3.0` (روی `Python 3.14.6`) است در حالی که `requirements/*.txt` بازه `Pillow>=10.3,<10.4` (برای `python:3.12-slim`) را مشخص می‌کند.
- **Docker / Linux:** `docker` و `WSL` روی سیستم میزبان در دسترس نیستند (طبق قانون، نصب نشدند). بنابراین ساخت ایمیج Docker و تست دود PDF/Font روی لینوکس در وضعیت `BLOCKED / NOT VERIFIED` باقی می‌ماند.
