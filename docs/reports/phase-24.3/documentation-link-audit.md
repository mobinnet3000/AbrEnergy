# گزارش ممیزی پیوندهای مستندات (Documentation Link Audit) — Phase 24.3

**تاریخ:** 2026-12-08  
**محدوده بررسی:** `docs/README.fa.md` و تمام پوشه‌های `docs/user-guides/features/` (۱۴ فایل)، `docs/user-guides/administration/` (۱۰ فایل)، `docs/user-guides/troubleshooting/` (۸ فایل)، `docs/developer-guides/` (۱۴ فایل)، `docs/reference/` (۸ فایل)، و `docs/reports/phase-24.3/`.

---

## ۱. نتایج بررسی خودکار پیوندهای داخلی
- **تعداد فایل‌های بررسی‌شده در اسکریپت ممیزی:** ۶۲ فایل (پیش از افزودن این ممیزی و گزارش نهایی؛ مجموع کل ۶۴ فایل).
- **تعداد پیوندهای نسبی شکسته (`Broken Links`):** **`0`** (تمام پیوندهای نسبی به راهنماهای نقش، مراجع فنی، گزارش‌ها و اسناد دیگر روی دیسک معتبر هستند).
- **تطابق مسیرهای UI و API:** تمام مسیرهای `/[locale]/...` و `/api/v1/...` با فایل‌های `page.tsx` در `abr-energy-frontend/src/app/[locale]/` و `AbrEnergy/config/api_v1.py` مطابقت دارند.
- **ممیزی الگوهای منسوخ فاز ۱۲.۳۶:** ۰ ادعای منسوخ فعال (`PENDING CLIENT INPUT`، توکن ۳۰ دقیقه‌ای، `activeLocales=['fa']` و ...) در راهنماهای جدید یافت شد (تنها یک اشاره سلبی در `frontend-development-fa.md` مبنی بر عدم ذخیره JWT در `localStorage` وجود دارد).
- **ممیزی اطلاعات محرمانه:** ۰ مقدار `.env` واقعی، کلید امضا یا گذرواژه در مستندات وجود دارد.
