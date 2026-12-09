# گزارش تعیین تکلیف مستندات قدیمی (Legacy Document Disposition) — Phase 24.3

**تاریخ:** 2026-12-08  
**دامنه بررسی:** `docs/admin-guides/`، `docs/user-guides/` (سطح ریشه)، `docs/user-guides/role-guides/`، `docs/user-guides/faq/`، `docs/user-guides/workflows/`، و `docs/user-guides/technical/`.  
*(در فاز ۲۴.۳ هیچ سند قدیمی حذف یا جابه‌جا نشده است؛ تصمیم‌های زیر برای اجرا در فاز ۲۴.۴ پیشنهاد می‌شوند.)*

---

## ۱. جدول طبقه‌بندی مستندات قدیمی

| مسیر فایل / مجموعه | وضعیت طبقه‌بندی | دلیل و شواهد | پیشنهاد برای فاز ۲۴.۴ |
|---|---|---|---|
| `docs/admin-guides/README.md` و ۹ فایل `*.md` (شامل `super-administrator.md`, `administrator.md`, `content-manager.md`, `product-manager.md`, `support-manager.md`, `seo-manager.md`, `engineer.md`, `read-only-analyst.md`, `customer.md`) | **`REPLACED` / `DUPLICATE`** | مربوط به فاز ۱۲.۳۶؛ دارای ادعاهای منسوخ (توکن ۳۰ دقیقه‌ای، فارسی‌بودن کامل، ماشین‌حساب قدیم، نبود صفحات فاز ۱۵–۲۳) و تکراری با `docs/user-guides/roles/*-fa.md`. | انتقال به پوشه آرشیو تاریخی یا حذف پس از تایید مالک. |
| `docs/user-guides/README.md`, `README-fa.md`, `README-en.md` | **`REPLACED`** | مربوط به فاز ۱۲.۳۶؛ ادعای معوق بودن ماشین‌حساب (`PENDING CLIENT INPUT`). جایگزین‌شده با `docs/README.fa.md`. | در `README.md` بنر ارجاع به `docs/README.fa.md` اضافه شد؛ بایگانی `README-fa.md` و `README-en.md` در فاز ۲۴.۴. |
| `docs/user-guides/role-matrix-fa.md` | **`CURRENT`** | بازسازی‌شده در فاز ۲۳.۳ بر اساس کد واقعی و تطبیق‌داده‌شده در فاز ۲۴.۲. | حفظ در جای فعلی به‌عنوان مرجع معتبر. |
| `docs/user-guides/role-matrix-en.md` | **`UPDATE REQUIRED`** | مربوط به فاز ۱۲.۳۶؛ فاقد کلاس‌های جدید `IsAnalyticsViewer`, `IsCalculatorAdmin`, `IsCalculatorCatalogAdmin`. | علامت‌گذاری به‌عنوان قدیمی یا هم‌گام‌سازی در صورت نیاز به نسخه انگلیسی. |
| `docs/user-guides/role-guides/*-guide-{fa,en}.md` (۱۸ فایل) | **`REPLACED`** | راهنماهای فاز ۱۲.۳۶؛ با ۱۰ راهنمای جدید و تاییدشده در `docs/user-guides/roles/*-fa.md` جایگزین شده‌اند. | انتقال به آرشیو تاریخی در فاز ۲۴.۴ (با حفظ اسکرین‌شات‌های معتبر در `assets/screenshots/`). |
| `docs/user-guides/general-user-guide-{fa,en}.md` | **`REPLACED`** | ادعای نادرست `activeLocales = ['fa']`، ماشین‌حساب معوق و ذخیره JWT در `localStorage`. جایگزین‌شده با `features/*.md`. | بایگانی در فاز ۲۴.۴. |
| `docs/user-guides/admin-operations-guide-{fa,en}.md` | **`REPLACED`** | فاقد ماژول‌های کاتالوگ ماشین‌حساب و آنالیتیکس BI. جایگزین‌شده با `docs/user-guides/administration/*.md`. | بایگانی در فاز ۲۴.۴. |
| `docs/user-guides/feature-inventory-{fa,en}.md` | **`REPLACED`** | ماشین‌حساب را موقت و معوق معرفی کرده است. جایگزین‌شده با `docs/user-guides/features/*.md` و گزارش‌های پوشش فاز ۲۴.۳. | بایگانی در فاز ۲۴.۴. |
| `docs/user-guides/workflows/workflows-guide-{fa,en}.md` | **`REPLACED`** | `WF-01` (`localStorage`) و `WF-06` (`off-grid/` آزمایشی) منسوخ هستند. گردش‌کارهای معتبر در `features/` و `administration/` پوشش داده شده‌اند. | بایگانی در فاز ۲۴.۴. |
| `docs/user-guides/faq/faq-{fa,en}.md` | **`REPLACED`** | ادعاهای منسوخ فاز ۱۲.۳۶. جایگزین‌شده با `docs/user-guides/troubleshooting/*.md`. | بایگانی در فاز ۲۴.۴. |
| `docs/user-guides/technical/calculator-deferred-spec-{fa,en}.md` | **`HISTORICAL`** | مشخصات معوق فاز ۱۲ پیش از پیاده‌سازی موتور واقعی فاز ۱۳–۲۲. | حفظ فقط با برچسب تاریخی در آرشیو فاز ۲۴.۴. |
| `docs/user-guides/technical/technical-documentation-{fa,en}.md` | **`REPLACED`** | اسنپ‌شات قدیمی (`161bec0`) با ادعای `fa`-only و `localStorage`. جایگزین‌شده با `docs/developer-guides/*.md`. | بایگانی در فاز ۲۴.۴. |
| `docs/user-guides/technical/ui-ux-findings-{fa,en}.md` | **`HISTORICAL`** | فهرست یافته‌های UI/UX فاز ۱۲.۳۶ که عمدتاً در فازهای ۲۲ و ۲۳ رفع شده‌اند. | حفظ در آرشیو تاریخی. |
| `docs/user-guides/technical/i18n-fallback-policy.md` | **`CURRENT`** | سیاست رسمی تاییدشده Fallback عربی و نام زون‌های PSH (فاز ۲۰.۱–۲۰.۳). | حفظ و ارجاع از `i18n-and-rtl-development-fa.md`. |
| فایل‌های `.docx` و `user-guides.rar` در `docs/user-guides/` | **`HISTORICAL` / `REPLACED`** | خروجی‌های بسته‌بندی‌شده فاز ۱۲.۳۶. | حذف یا انتقال به آرشیو با تایید مالک در فاز ۲۴.۴. |
