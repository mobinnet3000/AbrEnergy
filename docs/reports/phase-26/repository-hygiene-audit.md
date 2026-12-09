# ممیزی بهداشت مخزن و منشأ فایل‌های مشکوک Git (Repository Hygiene Audit) — Phase 26

**تاریخ:** 2026-12-08 | **شاخه:** `master`

---

## ۱. خلاصه یافته کلیدی (علت افزایش ۱۳۵ فایل در فاز ۲۵)

در گزارش فاز ۲۵، افزایش فایل‌های `Untracked` از **2,496** به **2,632** (**+136** فایل در `git status --porcelain` که **135** مورد آن خارج از `docs/` بود) به‌عنوان یک ریسک بهداشت مخزن ثبت و احتمال داده شده بود که ناشی از اجرای `next build` باشد.

**نتیجه بررسی شواهد در فاز ۲۶:**
- فرضیه ناشی‌بودن از `next build` **رد شد**. مسیر `abr-energy-frontend/.next/` پیش‌تر در `.gitignore` مسدود شده است.
- منشأ دقیق **هر ۱۳۵ فایل جدید خارج از `docs/`**، اجرای تست‌های Backend (`pytest`) در محیط توسعه بود.
- **شواهد زمانی (`LastWriteTime`):**
  - در ساعت `2026-12-08 15:43` (هم‌زمان با اجرای `pytest` در فاز ۲۵) دقیقاً **۱۳۵ فایل** جدید در مسیر `AbrEnergy/media/` ایجاد شده‌اند.
  - در اجراهای پیشین `pytest` نیز الگوی تکراری دقیقاً **۱۳۵ فایل در هر اجرا** مشاهده شد (`2026-12-08 14:24–14:25`: ۱۳۵ فایل، `2026-12-07 18:33`: ۱۳۵ فایل، `2026-12-07 18:18`: ۱۳۵ فایل و...).

---

## ۲. علت ریشه‌ای (Root Cause)

در فایل [test.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/test.py)، تنظیم `MEDIA_ROOT` از [base.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/base.py#L139) (`BASE_DIR / "media"`) به ارث برده می‌شد و به مسیر موقت ایزوله تغییر داده نشده بود. در نتیجه، تست‌های آپلود محصول، سند و رسانه در هر بار اجرای `pytest` حدود **۱۳۵ فایل آزمایشی کوچک** (مانند فایل‌های PDF با حجم ۱۳ تا ۳۷ بایت و تصاویر آزمایشی) را مستقیماً داخل `AbrEnergy/media/` مخزن ذخیره می‌کردند.

علاوه بر این، فایل [.gitignore](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/.gitignore#L12-L13) فقط مسیرهای `media/uploads/` و `media/thumbnails/` را نادیده می‌گیرد و `AbrEnergy/media/products/`، `AbrEnergy/media/documents/` و `AbrEnergy/media/general/` را پوشش نمی‌دهد (زیرا **13,630** فایل در `AbrEnergy/media/` از قبل در Git ردیابی شده‌اند).

---

## ۳. وضعیت و دسته‌بندی فایل‌های Git (پیش و پس از فاز ۲۶)

| معیار Git | پیش از فاز ۲۶ | پس از فاز ۲۶ (پیش از گزارش‌ها) | توضیح |
|---|---|---|---|
| شاخه | `master` | `master` | بدون تغییر |
| Modified (`M`) | `58` | `63` (+5 فایل اصلاحی فاز ۲۶) | فایل‌های `test.py`, `conftest.py`, `admin-permissions.ts`, `admin/seo/page.tsx`, `seo-dashboard.test.tsx` |
| Deleted (`D`) | `86` | `86` | مربوط به آرشیو مستندات فاز ۲۴.۴ (حفظ‌شده) |
| Untracked (`git status --porcelain`) | `2,632` | `2,632` (+1 پوشه `phase-26` پس از گزارش‌ها) | **۰ فایل جدید در `AbrEnergy/media/` پس از اجرای `pytest` فاز ۲۶** |
| Untracked (`-uall` داخل `AbrEnergy/media/`) | `2,565` | `2,565` | توزیع: `products`: 1,767، `documents`: 684، `general`: 114 |

### دسته‌بندی کلی فایل‌های Untracked در مخزن
1. **آثار تست‌های قدیمی در `AbrEnergy/media/` (`2,565` فایل در `-uall`):** خروجی موقت تست‌های خودکار `pytest` در اجراهای پیشین (`products/`, `documents/`, `general/`). هیچ فایلی بدون مجوز مالک حذف نشد.
2. **فایل‌های کد و تست کاربر پیش از فاز ۲۶ (خارج از `docs/` و `media/`):** شامل `AbrEnergy/apps/calculator/fonts/`، `psh_zones.py`، `sync_iran_city_zones.py`، تست‌های `phase19_9` تا `phase22`، فایل‌های `abr-energy-frontend/src/` (پورتفولیو، ایزومتریک، `results/`، `psh-zones.ts`) و فایل‌های `e2e/phase-22-*` و `e2e/phase-23-2-*`. تمام این موارد فایل‌های واقعی پروژه هستند و حفظ شدند.
3. **مستندات و گزارش‌ها (`docs/`):** مستندات فعال کاربری/توسعه، آرشیو `docs/archive/` و گزارش‌های فازهای `19.8` تا `26`.

---

## ۴. اصلاح انجام‌شده در فاز ۲۶ و پیشنهاد اقدام برای مالک

### اصلاح اعمال‌شده (بدون حذف هیچ فایل موجود)
- در [test.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/test.py) مقدار `MEDIA_ROOT` در محیط تست به یک پوشه موقت سیستم (`tempfile.mkdtemp(prefix="abrenv_test_media_")`) هدایت شد.
- در [conftest.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/conftest.py) هوک `pytest_sessionfinish` اضافه شد تا پوشه موقت تست در پایان اجرا به‌صورت خودکار پاک‌سازی شود.
- **تایید پس از اصلاح:** پس از اجرای کامل ۶۶۰ تست `pytest` در فاز ۲۶، تعداد فایل‌های Untracked در `AbrEnergy/media/` دقیقاً روی **2,565** ثابت ماند (**۰ فایل جدید**).

### پیشنهاد اقدام برای مالک (اختیاری پیش از Commit نهایی)
- فایل‌های `AbrEnergy/media/` با توجه به وجود **13,630** فایل Tracked در آن پوشه، **نباید** به‌صورت کلی به `.gitignore` اضافه شوند.
- مالک می‌تواند پیش از Commit نهایی، فایل‌های Untracked ساخته‌شده توسط تست‌ها را (که تاریخ ایجاد آن‌ها منطبق با زمان اجراهای تست و حجم فایل‌های PDF آن‌ها زیر ۱۰۰ بایت است) پس از بررسی شخصی پاک‌سازی کند، و فایل‌های کد/مستندات واقعی را Stage و Commit نماید.
