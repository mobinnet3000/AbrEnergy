# گزارش نهایی فاز ۲۰.۱ — اعتبارسنجی لینوکس/داکر، فونت PDF و وابستگی‌ها

## ۱. خلاصه اجرایی
در این فاز، پیاده‌سازی فونت `Vazirmatn`، سیاست کشف فونت یکپارچه در سرویس‌های PDF و کارت انرژی، وابستگی‌های پایتون و پیکربندی‌های داکر توسعه و تولید از فاز ۱۹.۹ بررسی و اعتبارسنجی شدند.

### وضعیت کلی
- **دارایی‌های فونت و مجوز (`Vazirmatn v33.003` + `OFL.txt`)**: تأییدشده (مطابقت کامل SHA-256).
- **سیاست یکپارچه فونت PDF و Energy Card**: تأییدشده (`get_font_family_candidates()` مشترک در `pdf_service.py` و `card_image.py`).
- **پیکربندی داکر و وابستگی‌ها**: به‌صورت استاتیک تأییدشده (`Dockerfile`، `Dockerfile.dev`، `docker-compose.yml`، `docker-compose.prod.yml`، `requirements/`، `scripts/entrypoint*.sh`).
- **اجرای واقعی کانتینر لینوکس / داکر**: **BLOCKED / NOT VERIFIED** — ابزار `docker` روی میزبان ویندوزی نصب نیست و توزیع فعال WSL نیز وجود ندارد.

## ۲. نتایج تست‌های اجراشده
- `pytest apps/calculator/tests/test_phase19_9_pdf_fonts.py apps/calculator/tests/test_phase19_6_pdf_rtl.py -v`: **`30 passed in 1.05s`**.

## ۳. محدودیت‌های باقی‌مانده
- برای بستن کامل تاییدیه لینوکس/داکر، اجرای دستورات بیلد و تولید PDF/PNG در یک محیط لینوکسی دارای Docker (طبق فایل `linux-docker-validation.md`) الزامی است.
