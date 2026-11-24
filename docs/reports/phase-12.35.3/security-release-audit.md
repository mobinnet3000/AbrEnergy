# ممیزی جامع امنیتی و دروازه انتشار (Security Release Gate Audit)

**پروژه:** ابرانرژی (AbrEnergy)  
**فاز:** 12.35.3 — بازرسی نهایی گیت انتشار (Final Release Gate Audit)  
**تاریخ ارزیابی:** ۲۱ آبان ۱۴۰۵ (11 نوامبر 2026)  
**نقش ارزیاب:** Senior Security Engineer  
**حوزه‌های بازرسی:** احراز هویت، دفاع در برابر XSS، مهار آسیب‌پذیری IDOR و تشدید دسترسی، امنیت آپلود فایل، هدرها و تنظیمات امنیتی HTTP، و تحلیل ریسک معماری ذخیره‌سازی توکن  
**نتیجه ارزیابی:** **PASS WITH LIMITATION (تایید با محدودیت مستند معماری LocalStorage)**

---

## ۱. ممیزی سازوکار احراز هویت و توکن‌های JWT (Authentication & Lifecycle)

پیکربندی ماژول `rest_framework_simplejwt` در [AbrEnergy/config/settings/base.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/base.py#L182-L193) مورد بازرسی قرار گرفت:

```python
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=config("JWT_ACCESS_TOKEN_LIFETIME_MINUTES", default=15, cast=int)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=config("JWT_REFRESH_TOKEN_LIFETIME_DAYS", default=7, cast=int)),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
    "AUTH_TOKEN_CLASSES": ("rest_framework_simplejwt.tokens.AccessToken",),
    "TOKEN_OBTAIN_SERIALIZER": "apps.users.api.v1.serializers.auth.CustomTokenObtainPairSerializer",
}
```

### یافته‌های ممیزی احراز هویت:
1. **طول عمر توکن دسترسی (Access Token):** ۱۵ دقیقه؛ مطابق با بهترین الگوهای امنیتی OWASP برای کاهش پنجره سوءاستفاده از توکن‌های افشا شده.
2. **چرخش توکن‌های تازه‌سازی (Rotation):** فعال است (`ROTATE_REFRESH_TOKENS = True`). با هر بار تازه‌سازی، توکن رفرش قدیمی باطل و توکن جدید تولید می‌شود.
3. **لیست سیاه توکن‌ها (Blacklisting):** فعال است (`rest_framework_simplejwt.token_blacklist`). در زمان خروج یا چرخش توکن، رفرش توکن قدیمی بلاک‌لیست شده و استفاده مجدد از آن ناممکن می‌گردد.
4. **مدیریت همزمانی در کلاینت (Concurrent Refresh):** در [abr-energy-frontend/src/api/axios.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/api/axios.ts#L25-L50)، اینترسپتور Axios مجهز به صف قفل شونده (`failedQueue` و `isRefreshing`) است تا از ارسال چند درخواست همزمان و باطل شدن تصادفی توکن‌ها جلوگیری شود.

---

## ۲. ممیزی دفاع چندلایه در برابر تزریق اسکریپت (XSS Defense-in-Depth)

سیستم ابرانرژی از راهبرد دوگانه پاکسازی ورودی در بک‌اند و فراری‌دهی خروجی در فرانت‌اند بهره می‌برد:

### ۲.۱ لایه بک‌اند (Backend Bleach Sanitization):
- در ماژول [apps/core/sanitizer.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/core/sanitizer.py)، تابع `clean_html()` با لیست سفید سخت‌گیرانه پیاده‌سازی شده است.
- تگ‌های مجاز: تگ‌های متنی، ساختاری و لینک‌ها (`p`, `strong`, `em`, `h1`-`h6`, `ul`, `ol`, `li`, `a`, `img`, `table`).
- ویژگی‌های مجاز: منحصراً ویژگی‌های امن نظیر `href`, `title`, `src`, `alt`, `class`.
- تمام پروتکل‌های فعال نظیر `javascript:`, `vbscript:`, `data:` به صورت خودکار حذف می‌شوند.
- در متد `save()` مدل‌های `ArticleTranslation`, `ProductTranslation`, `ServiceTranslation`, `ProjectTranslation`, `CategoryTranslation`، محتوا پیش از درج در دیتابیس با `clean_html()` پاکسازی می‌شود.

### ۲.۲ لایه فرانت‌اند (Frontend DOMPurify Sanitization):
- کلیه ۸ رخداد استفاده از `dangerouslySetInnerHTML` از متد `sanitizeHtml()` در [src/lib/sanitizer.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/sanitizer.ts) عبور می‌کنند که مبتنی بر کتابخانه قدرتمند `DOMPurify` است.
- اسکریپت‌های ساخت‌یافته JSON-LD برای متادیتای سئو، کاراکترهای خطرناک `<` را به فرم امن یونیکد `\u003c` تبدیل می‌کنند تا از بستن تگ اسکریپت و تزریق کد جلوگیری شود.

### ۲.۳ ارزیابی ۱۰ پی‌لود تهاجمی XSS:
کلیه پی‌لودهای تهاجمی (تگ اسکریپت مستقیم، رویدادهای تصویری `onerror`، پی‌لودهای SVG فعال، آیفریم و آبجکت) با موفقیت کامل خنثی شدند (نتیجه تست: **۱۰۰٪ PASS**).

---

## ۳. ممیزی مهار ارجاع مستقیم به شیء و تشدید دسترسی (IDOR & Privilege Escalation)

۱۳ سناریوی عمیق نفوذ و دور زدن سطوح دسترسی مورد ارزیابی قرار گرفت:

| سناریو | هدف آزمون | رفتار سامانه | وضعیت |
|:---:|---|---|:---:|
| **IDOR-01** | درخواست اعلان کاربر دیگر با توکن کاربر عادی | پاسخ ۴۰۴ با فیلتر مستقیم کوئری‌ست بر اساس `recipient=request.user` | **PASS** |
| **IDOR-02** | علامت‌گذاری خوانده شدن اعلان دیگران | پاسخ ۴۰۴ Not Found بدون اعمال تغییر | **PASS** |
| **IDOR-03** | حذف اعلان کاربر دیگر | پاسخ ۴۰۴ Not Found | **PASS** |
| **IDOR-04** | استعلام تاریخچه محاسبات کاربر دیگر | فیلتر کوئری‌ست بر اساس `user=request.user` (۰ رکورد بازگشتی) | **PASS** |
| **IDOR-05** | ارسال فیلد `role: super_admin` در اندپوینت `/users/me/` | سریالایزر فیلد `role` را نادیده گرفته و نقش تغییر نمی‌کند | **PASS** |
| **IDOR-06** | دسترسی کاربر عادی به لیست کاربران ادمین | پاسخ ۴۰۳ Forbidden توسط پرمیشن `IsSuperAdmin` | **PASS** |
| **IDOR-07** | دسترسی مدیر پشتیبانی به لیست کاربران ادمین | پاسخ ۴۰۳ Forbidden | **PASS** |
| **IDOR-08** | ارسال UUID با فرمت خراب/نامعتبر | پاسخ ۴۰۴ استاندارد توسط روت جنگو بدون ارور ۵۰۰ | **PASS** |
| **IDOR-09** | ارسال UUID تصادفی ناموجود | پاسخ ۴۰۴ Not Found توسط متد `get_object_or_404` | **PASS** |
| **IDOR-10** | تلاش ادمین سایت برای ویرایش تنظیمات کلان سایت | پاسخ ۴۰۳ Forbidden (منحصر به سوپرادمین) | **PASS** |
| **IDOR-11** | تلاش مدیر محصول برای ایجاد خدمت جدید | پاسخ ۴۰۳ Forbidden (منحصر به مدیر محتوا/ادمین) | **PASS** |
| **IDOR-12** | تلاش مدیر محصول برای ایجاد پروژه جدید | پاسخ ۴۰۳ Forbidden (منحصر به مدیر محتوا/ادمین) | **PASS** |
| **IDOR-13** | تلاش برای تنزل نقش یا حذف آخرین سوپرادمین سیستم | خطای اعتبارسنجی و مسدودسازی قطعی | **PASS** |

---

## ۴. ممیزی امنیت آپلود فایل و پیشگیری از Path Traversal

سریالایزر [MediaFileUploadSerializer](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/media_manager/api/v1/serializers/media.py) و موتور ذخیره‌سازی رسانه مورد ممیزی قرار گرفت:

1. **لیست سفید پسوندها:** تنها پسوندهای `jpg, jpeg, png, webp, pdf` مجاز هستند. پسوندهای خطرناک نظیر `.exe`, `.sh`, `.php` و به ویژه `.svg` (که ناقل Stored XSS در مرورگرهاست) کاملاً مسدود شده‌اند.
2. **اعتبارسنجی هدر جادویی (Magic Header Check):** اسناد PDF با تطابق ۵ بایت اولیه (`%PDF-`) اعتبارسنجی می‌شوند و فایل‌های جعلی متنی با پسوند جعلی به طور خودکار رد می‌گردند.
3. **اعتبارسنجی ساختاری تصویر با Pillow:** فایل‌های تصویری با دستور `Image.open().verify()` تست می‌شوند تا از بارگذاری کدهای باینری مخرب در قالب تصویر جلوگیری شود.
4. **نام‌گذاری قطعی با UUID:** فایل‌ها به فرم `{subfolder}/{uuid4}.{ext}` ذخیره می‌شوند و نام فایل ارسالی کاربر کاملاً دور ریخته می‌شود.
5. **مهار پیمایش مسیر (Path Traversal):** با استفاده از مکانیزم امن `safe_join` جنگو در `FileSystemStorage`، هرگونه تلاش برای عبور از پوشه رسانه با پی‌لودهای `../../` بلافاصله خنثی می‌گردد.
6. **محدودیت حجم:** ۱۰ مگابایت برای تصاویر، ۲۵ مگابایت برای اسناد کاتالوگ.

---

## ۵. ممیزی پیکربندی‌های امنیتی سرور و استقرار (HTTP & Deployment Security)

1. **هدرهای امنیتی در base.py:**
   - `SECURE_BROWSER_XSS_FILTER = True`
   - `SECURE_CONTENT_TYPE_NOSNIFF = True`
   - `X_FRAME_OPTIONS = 'DENY'` (جلوگیری قطعی از Clickjacking)
2. **هدرهای امنیتی در production.py:**
   - `SECURE_SSL_REDIRECT = True`
   - `SECURE_HSTS_SECONDS = 31536000` (یک سال)
   - `SECURE_HSTS_INCLUDE_SUBDOMAINS = True`
   - `SECURE_HSTS_PRELOAD = True`
   - `SESSION_COOKIE_SECURE = True`
   - `CSRF_COOKIE_SECURE = True`
   - `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`
3. **تست گارد کلید امنیتی (Secret Key Guard):** متد `assert_production_secret(SECRET_KEY)` در آغاز فرایند اجرای محیط پروداکشن تضمین می‌کند که در صورت فراموشی یا استفاده از کلید پیش‌فرض توسعه، برنامه استارت نخواهد خورد (`test_missing_or_default_secret_is_rejected PASSED`).
4. **تنظیمات ریورس پروکسی (NUM_PROXIES):** پارامتر `NUM_PROXIES = 1` برای جلوگیری از جعل هدر `X-Forwarded-For` و عملکرد صحیح محدودکننده نرخ درخواست‌ها (Rate Limiter) تنظیم شده است.

---

## ۶. تحلیل ریسک ذخیره‌سازی توکن‌ها (Token Storage Architectural Risk Analysis)

### وضعیت معماری فعلی:
توکن‌های احراز هویت (Access و Refresh) در `localStorage` مرورگر توسط Zustand Auth Store ذخیره می‌شوند و به صورت دستی در هدر `Authorization: Bearer <token>` الصاق می‌گردند.

### تحلیل ریسک:
ذخیره‌سازی در `localStorage` بدان معناست که در صورت وقوع یک حمله موفق XSS، اسکریپت نفوذگر می‌تواند توکن‌های کاربر را از حافظه محلی مرورگر استخراج کند (خطر سرقت سشن).

### کنترل‌های تخفیف‌دهنده فعال در سیستم (Compensating Controls):
1. **طول عمر بسیار کوتاه Access Token:** طول عمر توکن دسترسی تنها ۱۵ دقیقه است.
2. **چرخش و بلک‌لیست Refresh Token:** با هر درخواست رفرش، توکن قبلی می‌سوزد و توکن جدید تولید می‌شود.
3. **دفاع دولایه XSS (Bleach + DOMPurify):** نفوذ هرگونه اسکریپت فعال به دیتابیس یا DOM فرانت‌اند با فیلترهای چندلایه مسدود شده است.

### توصیه معماری برای نسخه‌های اینترپرایز:
پیاده‌سازی الگوی **BFF (Backend-for-Frontend)** با Next.js Route Handlers جهت تبادل توکن‌ها از طریق کوکی‌های محافظت‌شده:
```
Set-Cookie: access_token=...; HttpOnly; Secure; SameSite=Strict; Path=/api
```
این مهاجرت به عنوان یک ارتقای معماری غیرفوری برای فازهای بعدی پیشنهاد می‌گردد.
