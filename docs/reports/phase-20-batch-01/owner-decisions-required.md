# تصمیمات مالک پروژه (Owner Decisions — Batch 01 Sign-off)

**تاریخ به‌روزرسانی:** 2026-12-02  
**وضعیت کلی تصمیمات Batch 01:** هر دو تصمیم کلیدی مالک صریحاً تأیید (`APPROVED`) و در کد و مستندات تثبیت شدند. این موارد دیگر Blocker نیستند.

## ۱. تصمیم اول: پالت رسمی زون‌های PSH — **`APPROVED`**

| Zone | کد | شرط PSH | نام فارسی | نام لاتین | رنگ رسمی (HEX) | وضعیت |
|---|---|---|---|---|---|---|
| 1 | `zone_1` | `PSH < 5.5` | پرتو | `Ray` | `#2EC4B6` | **APPROVED** |
| 2 | `zone_2` | `5.5 <= PSH < 6.0` | شعله | `Flare` | `#3AB6FF` | **APPROVED** |
| 3 | `zone_3` | `6.0 <= PSH <= 6.5` | تابان | `Taban` | `#FF006E` | **APPROVED** |
| 4 | `zone_4` | `PSH > 6.5` | خورشیدی | `Khorshidi` | `#FB5607` | **APPROVED** |

- یکپارچه‌شده در `AbrEnergy/apps/calculator/psh_zones.py`، `abr-energy-frontend/src/lib/psh-zones.ts`، پنل ادمین زون‌ها، ماشین‌حساب، API و تست‌های Backend/Frontend.

## ۲. تصمیم دوم: سیاست Fallback زبان عربی (`ar`) — **`APPROVED`**

- نام رسمی زون‌ها در زبان عربی (`ar`) با نام لاتین مصوب نمایش داده می‌شود: `Ray`، `Flare`، `Taban`، `Khorshidi`.
- برای نام شهرهایی که ترجمه عربی معتبر ندارند، نام فارسی به‌عنوان Fallback نمایش داده می‌شود؛ هیچ ترجمه حدسی یا خودکار تولید نمی‌شود.
- داده‌های اصلی شهر، `PSH` و `Province` بدون تغییر باقی می‌مانند.
- سیاست کامل در [`docs/user-guides/technical/i18n-fallback-policy.md`](../../user-guides/technical/i18n-fallback-policy.md) ثبت شده است.

## ۳. کارهای خارج از محدوده Batch 01 (Release Gates)

- اجرای `docker build` و تست دود در محیط CI/Linux (`RG-01`).
- اجرای Migrationها (`0011`, `0012`) و همگام‌سازی داده در Staging/Production پس از بکاپ (`RG-02`).
