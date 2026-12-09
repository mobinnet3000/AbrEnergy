# راهنمای تولید PDF، کارت PNG و مدیریت فونت‌ها (PDF & Fonts)

## ۱. موتور تولید PDF (`AbrEnergy/apps/calculator/pdf_service.py`)
- **کتابخانه‌ها:** `ReportLab` (`SimpleDocTemplate`, `A4`, `Table`, `Paragraph`, `TTFont`)، `arabic-reshaper`، `python-bidi` (`get_display`) و `jdatetime` (تاریخ شمسی در `fa`).
- **نحوه پردازش RTL:**
  - تابع `_wrap_tokens` ابتدا با استفاده از `stringWidth` عرض واقعی کلمات را اندازه‌گیری کرده و خط‌شکنی را **پیش از** اعمال الگوریتم Bidi انجام می‌دهد.
  - تگ‌های `<b>...</b>` از متن جدا نگه داشته می‌شوند تا وارد `get_display(..., base_dir="R")` نشوند و ترتیب کلمات فارسی و انگلیسی در یک خط صحیح بماند.

---

## ۲. موتور تولید تصویر کارت انرژی (`AbrEnergy/apps/calculator/card_image.py`)
- تولید تصویر `1200×675` پیکسل در قالب `PNG` توسط **Pillow** (`Image`, `ImageDraw`, `ImageFont`).
- از همان فهرست کاندیدای فونت `get_font_family_candidates()` در `pdf_service.py` استفاده می‌کند (با Fallback به `ImageFont.load_default()`).

---

## ۳. سلسله‌مراتب کشف فونت (`Vazirmatn`)
فونت‌های رسمی پروژه در مسیر `AbrEnergy/apps/calculator/fonts/` قرار دارند:
- `Vazirmatn-Regular.ttf`
- `Vazirmatn-Bold.ttf`
- `OFL.txt` (مجوز)

اولویت جستجوی فونت در `get_font_family_candidates()`:
1. متغیرهای محیطی `ABAR_PDF_FONT_PATH` / `ABAR_PDF_FONT_BOLD_PATH` یا تنظیمات جنگو `PDF_FONT_PATH` / `PDF_FONT_BOLD_PATH`.
2. پوشه داخلی `apps/calculator/fonts/` و `static/fonts/`.
3. مسیرهای استاندارد لینوکس (`/usr/share/fonts/truetype/vazirmatn/`, `noto`, `dejavu`, `freefont`).
4. مسیرهای macOS و Windows (`%WINDIR%\Fonts`).
5. Fallback نهایی به `Helvetica` (فاقد پشتیبانی حروف فارسی/عربی).

---

## ۴. وضعیت تایید محیطی (فاز ۲۳.۵)
- **Windows Host:** تاییدشده (`PASS` — فایل‌های نمونه `fa`, `ar`, `en` با تعبیه فونت `Vazirmatn` و ۱۴+۱۶ تست واحد گذرانده شده‌اند).
- **Linux Container:** **`NOT VERIFIED`** — به دلیل نبود Docker/Linux در محیط توسعه، رندر واقعی PDF و بازبینی بصری خروجی‌ها در کانتینر لینوکس هنوز انجام نشده است.

---

## مستندات مرتبط
- [مرجع قواعد تجاری و مهندسی](../reference/business-rules-reference-fa.md)
- [مرجع محدودیت‌های شناخته‌شده و موارد معوق](../reference/known-limitations-and-deferred-items-fa.md)
