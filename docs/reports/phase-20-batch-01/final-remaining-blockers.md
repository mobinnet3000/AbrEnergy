# Blockerهای توسعه و Release Gateهای باقی‌مانده (Batch 01 Closure)

**تاریخ:** 2026-12-02

## ۱. تصمیمات مالک (بسته‌شده در این مرحله)
| شناسه | موضوع | وضعیت | توضیح |
|---|---|---|---|
| **OD-01** | پالت رسمی رنگ و نام زون‌های PSH (`#2EC4B6` Ray, `#3AB6FF` Flare, `#FF006E` Taban, `#FB5607` Khorshidi) | **APPROVED** | تأییدشده توسط مالک و یکپارچه در Backend، Frontend، Admin و تست‌ها. دیگر Blocker نیست. |
| **OD-02** | سیاست Fallback عربی (`Ray`, `Flare`, `Taban`, `Khorshidi` برای زون‌ها و Fallback فارسی برای شهرهای بدون ترجمه عربی) | **APPROVED** | تأییدشده توسط مالک، پیاده‌سازی و تست شده و در مستندات i18n ثبت شد. دیگر Blocker نیست. |

## ۲. Blockerهای توسعه باقی‌مانده
- **هیچ Blocker توسعه‌ای باقی نمانده است.** (`None` — آماده برای `CLOSED FOR DEVELOPMENT`).
- **ملاحظه محیطی ویندوز:** دستور `pip check` روی میزبان ویندوز به‌دلیل تفاوت نام توزیع `python-magic-bin 0.4.14` با متادیتای `django-versatileimagefield 3.1` (`python-magic`) با کد `1` خارج می‌شود؛ این مورد محدودیت محیط ویندوز است و در `requirements/base.txt` و `production.txt` (`python-magic>=0.4.27,<0.5`) و `Dockerfile` / `Dockerfile.dev` (`libmagic1`) به‌درستی برای لینوکس تنظیم شده است.

## ۳. Release Gateهای باقی‌مانده (مربوط به استقرار / خارج از توسعه محلی)
| شناسه | موضوع | وضعیت | توضیح |
|---|---|---|---|
| **RG-01** | ساخت ایمیج Docker و تست دود Linux (`python:3.12-slim`, `Pillow>=10.3,<10.4`, `python-magic` + `libmagic1`, فونت و PDF) | **BLOCKED / NOT VERIFIED** | Docker روی میزبان ویندوز موجود نیست و نصب نشد. باید در CI یا محیط Linux پیش از Release اجرا شود. |
| **RG-02** | اعمال Migrationهای `0011`, `0012` (و `users.0003`) و همگام‌سازی داده در Staging / Production | **DEFERRED TO RELEASE** | نیازمند بکاپ دیتابیس Staging/Production و اجرای `migrate` + چک‌لیست ایمن `import_iran_cities` / `sync_iran_city_zones` پیش از ترافیک واقعی. |
