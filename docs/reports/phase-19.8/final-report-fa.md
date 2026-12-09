# گزارش نهایی فاز ۱۹.۸ — ارزیابی سازگاری فونت PDF در لینوکس، مجوزها و استقرار داکر

## ۱. خلاصه اجرایی
این فاز به‌صورت **کاملاً فقط-خواندنی (Read-Only)** برای بررسی محدودیت فونت فارسی/عربی در محیط لینوکس/داکر (مطرح‌شده در فازهای ۱۹.۵ و ۱۹.۶) انجام شد. **هیچ فایل کد، Dockerfile، نیازمندی‌ها یا فایل فونت باینری در این فاز تغییر نکرده یا به مخزن اضافه نشده است.**

### یافته‌های کلیدی
1. **انتخاب فونت فعلی**:
   - در **ویندوز** (`get_pdf_font_status()`)، فونت `C:\Windows\Fonts\tahoma.ttf` انتخاب می‌شود و در فایل‌های PDF فاز ۱۹.۶ به‌صورت زیرمجموعه (`AAAAAA+Tahoma` / `FontFile2`) تعبیه شده است.
   - در **داکر تولید (`AbrEnergy/docker/Dockerfile`)**، بسته `fonts-dejavu-core` نصب می‌شود (`DejaVuSans.ttf`) که شکل‌دهی فارسی/عربی آن ابتدایی است و کیفیت تایپوگرافی تولیدی ندارد.
   - در **داکر توسعه (`AbrEnergy/docker/Dockerfile.dev`)**، هیچ بسته فونتی نصب نشده است و `pdf_service.py` به `Helvetica` (فقط لاتین، `SUPPORTS_RTL_UNICODE = False`) سقوط می‌کند.
2. **نقص ثبت وزن Bold در ReportLab**:
   - `pdf_service.py` تنها یک فایل فونت Regular را ثبت می‌کند و `pdfmetrics.registerFontFamily()` را فراخوانی نمی‌کند. بررسی مستقیم در ReportLab `5.1.0` تأیید کرد که تگ‌های `<b>...</b>` عملاً با وزن Regular رندر می‌شوند.
3. **نقص پکیج‌های پایتون در `requirements/`**:
   - بسته‌های `reportlab`، `arabic-reshaper`، `python-bidi` و `jdatetime` در `AbrEnergy/requirements/base.txt` و `production.txt` ثبت نشده‌اند و در بیلد تمیز داکر باعث `ModuleNotFoundError` می‌شوند.
4. **محدودیت تست لینوکس در محیط فعلی**:
   - ابزار `docker` روی میزبان ویندوزی نصب نیست؛ بنابراین هیچ ادعایی مبنی بر اجرای تست درون کانتینر لینوکس مطرح نمی‌شود و تمام یافته‌های داکر از بازرسی مستقیم فایل‌های پیکربندی استخراج شده است.

## ۲. مقایسه گزینه‌های فونت و وضعیت مجوز
| فونت | مجوز تأییدشده | بازتوزیع باینری | پوشش فارسی/عربی و لاتین | حجم تقریبی |
|---|---|---|---|---|
| **Vazirmatn** (پیشنهاد اول) | **SIL OFL 1.1** (`rastikerdar/vazirmatn`) | مجاز (همراه `OFL.txt`) | عالی (فارسی/عربی + Roboto لاتین، شامل Regular و Bold) | ~0.4 تا 0.8 مگابایت |
| **Noto Sans Arabic** | **SIL OFL 1.1** (`notofonts/arabic`) | مجاز (بسته `fonts-noto-core`) | بسیار خوب (شامل Basic Latin) | ~42.5 مگابایت (نصب `apt`) |
| **Noto Naskh Arabic** | **SIL OFL 1.1** (`notofonts/arabic`) | مجاز (بسته `fonts-noto-core`) | بسیار خوب برای عربی/نسخ (نیازمند بررسی بصری لاتین) | ~42.5 مگابایت (نصب `apt`) |
| **DejaVu Sans** | Bitstream Vera + Public Domain + Arev | مجاز | لاتین عالی، فارسی/عربی ابتدایی (فقط Fallback) | ~5 مگابایت |
| **Tahoma** | اختصاصی مایکروسافت | **غیرمجاز** | مناسب در ویندوز، غیرقابل استفاده در داکر | — |

## ۳. رویکرد پیشنهادی استقرار (در انتظار تأیید مالک پروژه)
1. **فونت پیشنهادی پیش‌فرض**: **Vazirmatn** (نسخه استاتیک `Vazirmatn-Regular.ttf` و `Vazirmatn-Bold.ttf` همراه با `OFL.txt`) در مسیر `AbrEnergy/apps/calculator/fonts/` (که هم‌اکنون اولویت اول `pdf_service.py` و `card_image.py` است). این روش حجمی کمتر از ۱ مگابایت دارد، نیاز به اینترنت در زمان بیلد داکر ندارد و خروجی ویندوز، مک و لینوکس را کاملاً یکسان (Deterministic) می‌کند.
2. **ثبت خانواده فونت Bold**: به‌روزرسانی `_init_fonts()` در `pdf_service.py` برای ثبت `registerFontFamily` با وزن Bold واقعی.
3. **تکمیل `requirements/base.txt` و `Dockerfile.dev`**: افزودن `reportlab`، `arabic-reshaper`، `python-bidi`، `jdatetime` و حفظ `fonts-dejavu-core` به‌عنوان Fallback در هر دو `Dockerfile` و `Dockerfile.dev`.

## ۴. تصمیمات مورد نیاز مالک پروژه
1. تأیید نهایی فونت **Vazirmatn** و مجوز **SIL OFL 1.1** (یا انتخاب گزینه جایگزین `fonts-noto-core` / Noto Sans Arabic).
2. تأیید روش استقرار (قراردادن فایل‌های TTF + `OFL.txt` در `apps/calculator/fonts/` یا نصب بسته‌های دبیان).
3. تأیید افزودن وابستگی‌های PDF به `requirements/base.txt` و ثبت `registerFontFamily` برای Bold.

## ۵. وضعیت ایمنی Git
- شاخه فعلی: `master`
- هیچ فایل کد، داکر، نیازمندی‌ها یا گزارش فازهای قبلی تغییر داده نشده است.
- تنها فایل‌های گزارش جدید در `docs/reports/phase-19.8/` ایجاد شده‌اند.
