# ممیزی Docker، Linux و PDF — Phase 23.4

## ۱. بررسی فایل‌های Docker و Compose
- `AbrEnergy/docker/Dockerfile`: پایه `python:3.12-slim`، نصب `gcc libpq-dev libjpeg-dev zlib1g-dev libpng-dev libmagic1 fonts-dejavu-core`، اجرای `gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 4 --timeout 120`.
- `AbrEnergy/docker-compose.prod.yml`: سرویس‌های `db` (`postgres:16-alpine`), `redis` (`redis:7-alpine`), `nginx` (`nginx:1.25-alpine`), `django`, `celery_worker`, `celery_beat` با Healthcheck برای `/api/v1/health/`.
- **یافته در نیازمندی‌ها (`requirements/production.txt`):** پکیج `bleach>=6.0,<7.0` در `base.txt` وجود دارد اما در `production.txt` درج نشده است (نیازمند بررسی و همگام‌سازی پیش از build تصویر تولید).

## ۲. وضعیت فونت‌ها و وابستگی‌های PDF / RTL
- فایل‌های فونت موجود در `AbrEnergy/apps/calculator/fonts/`:
  - `Vazirmatn-Regular.ttf`
  - `Vazirmatn-Bold.ttf`
  - `OFL.txt`
- وابستگی‌های موجود در `requirements/base.txt` و `production.txt`: `reportlab>=4.2,<5.2`, `arabic-reshaper>=3.0,<4.0`, `python-bidi>=0.6,<0.7`, `jdatetime>=5.0,<6.1`.
- تست‌های `test_phase19_6_pdf_rtl.py` و `test_phase19_9_pdf_fonts.py` روی محیط Windows در `pytest` پاس شده‌اند.

## ۳. وضعیت اجرای واقعی Docker/Linux
- **فرمان اجراشده:** `docker --version`
- **نتیجه:** `docker` در محیط توسعه Windows نصب/در دسترس نیست (`CommandNotFoundException`).
- **وضعیت:** **`NOT VERIFIED` (مانع انتشار / Release Blocker)** — ساخت ایمیج Docker، اجرای Compose، رندر واقعی PDF با فونت Vazirmatn در کانتینر Linux و تست شبکه بین سرویس‌ها در این محیط قابل اجرا نبوده و تا زمان اجرا روی یک Linux/Docker Runner تاییدشده نباید PASS اعلام شود.
