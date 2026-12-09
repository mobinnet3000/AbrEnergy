# راهنمای تنظیمات کلان سامانه (System Settings)

## ۱. نقش‌های مجاز واقعی
- **فقط `super_admin`** (`IsSuperAdmin`).
- تمام نقش‌های دیگر در API `GET/PUT/PATCH /api/v1/admin/site-config/` با `403 Forbidden` مسدود می‌شوند (خواندن عمومی تنظیمات بدون اطلاعات حساس از `GET /api/v1/site-config/` برای همه آزاد است).

---

## ۲. مسیر واقعی UI و API
- **مسیر UI:** `/[locale]/admin/settings`
- **نقاط پایانی API:** `GET, PUT, PATCH /api/v1/admin/site-config/`

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- **خواندنی:** مشاهده تنظیمات فعلی و پیش‌نمایش زنده فوتر (Live Footer Preview).
- **تغییردهنده:** آپلود لوگو و فاوآیکون، بروزرسانی اطلاعات شرکت، آدرس ساختاریافته، شبکه‌های اجتماعی و متادیتای پیش‌فرض سایت (`PATCH /api/v1/admin/site-config/`).

---

## ۴. فیلدها و اعتبارسنجی
- **دارایی‌های برند (Brand Assets):** `logo` و `favicon` — اعتبارسنجی کلاینت فقط فرمت‌های `PNG`، `JPEG` و `WEBP` با حداکثر حجم `5 MB` را می‌پذیرد (فایل `.svg` مجاز نیست).
- **اطلاعات شرکت:** `company_name` (الزامی)، `email`، `phone_number`، `phone_number_2`، `site_url`.
- **آدرس ساختاریافته:** `address` (الزامی)، `city` (الزامی)، `province` (الزامی)، `postal_code`، `map_url`.
- **شبکه‌های اجتماعی:** `instagram`، `telegram`، `linkedin`، `whatsapp`، `youtube`.
- **سئو و محتوای پایه:** `default_meta_title`، `default_meta_description`، `hero_title`، `hero_subtitle`، `about_us`، `about_us_en`، `footer_text`.

---

## ۵. پیامدهای تغییرات
- مدل `SiteSettings` به‌صورت تک‌رکوردی (`pk=1` Singleton) ذخیره می‌شود؛ هر تغییر بلافاصله در هدر، فوتر و متادیتای پیش‌فرض تمام صفحات عمومی منعکس می‌گردد.

---

## ۶. کنترل‌های غیرفعال یا ناموجود
- با وجود وجود فیلد `maintenance_mode` در مدل `SiteSettings` در Backend، کنترل فعال‌سازی حالت تعمیر و نگهداری در فرم `/admin/settings` پیاده‌سازی نشده است و نباید به‌عنوان کنترل UI فرض شود.

---

## مستندات مرتبط
- [راهنمای مدیر ارشد سیستم (`super_admin`)](../roles/super-admin-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
