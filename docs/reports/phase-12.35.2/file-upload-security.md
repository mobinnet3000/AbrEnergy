# ممیزی و ارزیابی جامع امنیت آپلود و بارگیری فایل‌ها (File Upload Security Audit)

**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**

## ۱. ماتریس ارزیابی امنیت آپلود فایل‌ها

| سناریوی آزمون | فرمت و نوع MIME | اعتبارسنجی محتوا (Magic Header / PIL) | محدودیت اندازه | ایمنی ذخیره‌سازی (Storage Safety) | کنترل دسترسی | نتیجه ارزیابی |
|---|---|---|---|---|---|:---:|
| Valid PNG upload | `image/png` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| Fake PNG (magic bytes mismatch) | `image/png` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| Valid PDF upload | `application/pdf` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| Fake PDF (magic bytes mismatch) | `application/pdf` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| Disallowed executable extension (.exe) | `application/octet-stream` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| Disallowed active vector (.svg) | `image/svg+xml` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| MIME type spoofing (ext png, mime text/plain) | `text/plain` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |
| Oversized image (> 10 MB) | `image/png` | PIL verify / %PDF- check | 10MB (img) / 25MB (doc) | UUID filename, safe_join | IsContentManager required | **PASS** |

## ۲. یافته‌های امنیتی مکانیزم آپلود

1. **تغییر نام قطعی با UUID:** تمامی فایل‌ها در متد `media_upload_path` به `{instance.id}.{ext}` تغییر نام می‌یابند و نام اصلی ارسالی کاربر هرگز به عنوان نام فایل روی دیسک استفاده نمی‌شود.
2. **اعتبارسنجی عمیق تصاویر:** فایل‌های تصویری صرفاً بر اساس پسوند پذیرفته نمی‌شوند، بلکه با کتابخانه Pillow (`Image.open(value).verify()`) ساختار پیکسل‌ها و هدر فایل اعتبارسنجی می‌شود.
3. **اعتبارسنجی هدر جادویی اسناد:** اسناد PDF نیازمند وجود بایت‌های آغازین `%PDF-` در ۵ بایت اول فایل هستند.
4. **عدم پذیرش فرمت‌های خطرناک:** فرمت‌های اجرایی (`.exe`, `.sh`) و برداری فعال (`.svg`) در لیست پسوندهای مجاز وجود ندارند که مانع از حملات Stored XSS از طریق SVG می‌شود.
5. **محافظت در برابر پیمایش مسیر (Directory Traversal):** موتور ذخیره‌سازی فایل جنگو (`FileSystemStorage`) از طریق تابع `safe_join` از ایجاد یا بازنویسی فایل در خارج از دایرکتوری `MEDIA_ROOT` جلوگیری به عمل می‌آورد.
