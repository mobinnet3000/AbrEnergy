# اعتبارسنجی وابستگی‌ها و بررسی `python-magic` (Batch 01 Closure)

**تاریخ:** 2026-12-02  
**فایل‌های مرتبط:**
- `AbrEnergy/requirements/base.txt`
- `AbrEnergy/requirements/dev.txt`
- `AbrEnergy/requirements/production.txt`
- `AbrEnergy/docker/Dockerfile`
- `AbrEnergy/docker/Dockerfile.dev`

## ۱. بررسی دقیق `django-versatileimagefield` و `python-magic`

### محل استفاده در پروژه
- `AbrEnergy/config/settings/base.py` (`INSTALLED_APPS`: `"versatileimagefield"`)
- `AbrEnergy/apps/articles/models.py` (`Category.image`)
- `AbrEnergy/apps/core/models.py` (`CompanyInfo.logo`, `favicon`, `hero_background_image`)
- `AbrEnergy/apps/media_manager/models.py` (`MediaFile.thumbnail`)
- `AbrEnergy/apps/users/models.py` (`User.avatar`)
- در کد داخلی `versatileimagefield/utils.py` (خط ۵ و ۱۵۳): `import magic` و `magic.from_buffer(file_like.read(1024), mime=True)` استفاده می‌شود.

### وضعیت Requirements و تفکیک بسته‌های Python / Native OS
- در `AbrEnergy/requirements/base.txt` و `AbrEnergy/requirements/production.txt`، هر دو وابستگی زیر با محدودیت نسخه معتبر ثبت شده‌اند (بدون تضعیف):
  - `django-versatileimagefield>=3.1,<3.2`
  - `python-magic>=0.4.27,<0.5`
  - `openpyxl>=3.1,<3.2`
- `AbrEnergy/requirements/dev.txt` از `-r base.txt` ارث‌بری می‌کند و بنابراین در محیط توسعه نیز شامل `python-magic>=0.4.27,<0.5` است.
- **وابستگی Native سیستم‌عامل (`libmagic`):**
  - در لینوکس (Docker/Staging/Production)، `python-magic` نیازمند کتابخانه سیستم‌عامل `libmagic1` است.
  - `AbrEnergy/docker/Dockerfile` از قبل `libmagic1` را نصب می‌کند.
  - `AbrEnergy/docker/Dockerfile.dev` فاقد `libmagic1` بود که در این مرحله به `apt-get install` آن اضافه شد تا محیط توسعه Docker نیز با لینوکس سازگار باشد.

### مقایسه سازگاری Windows و Linux
- **محیط فعلی Windows (`Python 3.14.6`):**
  - در سیستم ویندوز `python-magic-bin 0.4.14` نصب است که ماژول `magic` و DLLهای بومی ویندوز را فراهم می‌کند؛ بنابراین `import magic` و `import versatileimagefield.fields` و `import versatileimagefield.utils` در زمان اجرا بدون خطا انجام می‌شوند.
  - با این حال، متادیتای بسته `django-versatileimagefield 3.1` صراحتاً به نام توزیع `python-magic` وابسته است (نه `python-magic-bin`). به همین دلیل دستور `pip check` در ویندوز با **Exit Code 1** و پیام زیر خارج می‌شود:
    `django-versatileimagefield 3.1 requires python-magic, which is not installed.`
  - از نصب اجباری `python-magic` روی ویندوز یا تغییر `production.txt` به `python-magic-bin` خودداری شد؛ زیرا `python-magic` روی ویندوز فاقد `libmagic` بومی است و `python-magic-bin` مخصوص ویندوز است نه لینوکس/Production.
  - **نتیجه `pip check` روی ویندوز:** **NOT PASSED (Exit Code 1 — محدودیت محیطی ویندوز و تفاوت نام توزیع `python-magic-bin` با متادیتای `python-magic`)**.
- **محیط Linux / Docker (`python:3.12-slim` + `libmagic1`):**
  - `pip install -r requirements/production.txt` بسته `python-magic>=0.4.27,<0.5` را در کنار `libmagic1` نصب می‌کند و `pip check` باید در CI/Linux تأیید شود (`RG-01`).

## ۲. نسخه‌های محیط فعلی (Windows Host) و تست Import

- **Python:** `3.14.6` (`C:\Python314\python.exe`)
- **Django:** `5.2.16`
- **Node.js:** `v24.18.0` | **npm:** `12.0.2`
- **تست Import (`evidence/dependency-imports.log`, Exit Code: `0`):**
  - `openpyxl`: `3.1.5`
  - `Pillow`: `12.3.0` (در `requirements/*.txt`: `Pillow>=10.3,<10.4` برای Python 3.12 در Docker حفظ شد)
  - `reportlab`: `5.1.0`
  - `jdatetime`: `6.0.1`
  - `arabic_reshaper`, `bidi`, `versatileimagefield.fields`: `OK`
- **خروجی `pip check` (`evidence/pip-check.log`):** Exit Code `1` (`django-versatileimagefield 3.1 requires python-magic, which is not installed.`).
