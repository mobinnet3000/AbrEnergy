# Blockerهای باقی‌مانده و Release Gateها — Batch 02

**تاریخ:** 2026-12-02

## ۱. Blockerهای توسعه در Batch 02
- **هیچ Blocker توسعه‌ای باقی نمانده است (`None`).**

## ۲. Release Gateهای باقی‌مانده (از Batch 01 — بررسی مجدد در Batch 02)
| شناسه | موضوع | وضعیت | توضیح |
|---|---|---|---|
| **RG-01** | ساخت ایمیج Docker و تست دود Linux (`python:3.12-slim`, `Pillow`, `python-magic` + `libmagic1`, فونت Vazirmatn و PDF) | **BLOCKED / NOT VERIFIED** | در بررسی مجدد با `Get-Command docker`، ابزار Docker روی میزبان ویندوز نصب نیست. باید در CI یا محیط Linux پیش از Release اجرا شود. |
| **RG-02** | بکاپ دیتابیس، اعمال Migrationهای `0011`, `0012` (و `users.0003`) و همگام‌سازی داده در Staging / Production | **DEFERRED TO RELEASE** | مطابق دستورالعمل، هیچ Migration روی دیتابیس واقعی یا Staging/Production اجرا نشد. |
