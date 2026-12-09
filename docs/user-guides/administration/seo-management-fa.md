# راهنمای مدیریت سئو و کلمات کلیدی (SEO Management)

## ۱. نقش‌های مجاز واقعی
- **مشاهده داشبورد سئو و خروجی CSV (`GET`):** `super_admin`، `website_admin`، `content_manager`، `seo_manager` و `analyst` (`IsSeoAccess`).
- **افزودن، ویرایش و حذف کلمات کلیدی (`POST/PUT/PATCH/DELETE`):** فقط `super_admin`، `website_admin`، `content_manager` و `seo_manager` (`analyst` در API با `403 Forbidden` مسدود می‌شود).

---

## ۲. مسیر واقعی UI و API
- **مسیر UI:** `/[locale]/admin/seo`
- **نقاط پایانی API:**
  - `GET /api/v1/admin/seo/overview/`
  - `GET, POST /api/v1/admin/seo/keywords/`
  - `GET, PUT, PATCH, DELETE /api/v1/admin/seo/keywords/<uuid:pk>/`
  - `GET /api/v1/admin/seo/keywords/export/`

---

## ۳. تفکیک عملیات خواندنی و تغییردهنده
- **خواندنی:** تب Overview (امتیاز سلامت سئو، صفحات قابل نمایه‌سازی، متادیتای ناقص، وضعیت Sitemap/Robots، انواع Schema.org)، تب Integrations (کارت‌های اطلاعاتی وضعیت آمادگی GSC و GA4)، تب GEO (چک‌لیست آماده هوش مصنوعی)، تب Health (جزئیات کسر امتیاز)، و خروجی CSV کلمات کلیدی.
- **تغییردهنده:** افزودن کلمه کلیدی جدید و حذف کلمه کلیدی در تب Keywords.

---

## ۴. فیلدها و اعتبارسنجی (تب Keywords)
- فیلترهای جستجو: متن کلمه کلیدی، `locale`، `search_intent` و `priority`.
- فیلدهای کلمه کلیدی در مدل `SeoKeyword`: `keyword`، `locale`، `target_country`، `target_page`، `search_intent`، `priority`.

---

## ۵. کنترل‌های غیرفعال، محدودیت‌ها و تفاوت UI/API
1. **محدودیت تاییدشده فاز ۲۳.۵ (`PASS WITH LIMITATIONS`):** دسترسی، ناوبری و جهت RTL/LTR پوسته صفحه `/admin/seo` در هر سه زبان `fa`/`ar`/`en` کار می‌کنند، اما **متن‌های داخلی صفحه `/admin/seo` همچنان فارسی ثابت (Hardcoded) هستند**.
2. **کارت‌های Integrations (GSC و GA4):** فقط وضعیت نمایشی/اطلاعاتی («آماده اتصال / Ready for credentials») را نشان می‌دهند و هیچ فیلد ورودی یا فرم اتصال OAuth در UI وجود ندارد.
3. **نقش `analyst` در UI:** صفحه `/admin/seo` در فرانت‌اند دکمه‌های افزودن/حذف کلمه کلیدی را برای `analyst` پنهان نمی‌کند، اما درخواست نوشتاری در Backend با `403 Forbidden` مسدود می‌شود.

---

## مستندات مرتبط
- [راهنمای مدیر سئو (`seo_manager`)](../roles/seo-manager-fa.md)
- [راهنمای تحلیل‌گر داده (`analyst`)](../roles/analyst-fa.md)
- [ماتریس جامع نقش‌ها و مجوزها](../role-matrix-fa.md)
- [مرجع فنی نقش‌ها و مجوزها](../../reference/roles-and-permissions-reference-fa.md)
