# ماتریس پوشش و ممیزی دقت مستندات — فاز 12.36 (Coverage & Accuracy Audit Matrix)

این سند نگاشت کامل تمامی نقش‌های کشف‌شده، صفحات، قابلیت‌ها، گردش‌کارها، محدودیت‌ها و شواهد تصویری سامانه ابر انرژی را با وضعیت قطعی ممیزی ارائه می‌دهد.

---

## ۱. ماتریس پوشش نقش‌ها (Role Coverage)

| نقش (`UserRole`) | راهنمای فارسی (`.md` / `.docx`) | راهنمای انگلیسی (`.md` / `.docx`) | ماتریس دسترسی | اسکرین‌شات واقعی | وضعیت |
|---|:---:|:---:|:---:|:---:|---|
| `super_admin` | `super-admin-guide-fa` | `super-admin-guide-en` | تاییدشده (`IsSuperAdmin`) | ۶ فایل | **DOCUMENTED** |
| `website_admin` | `website-admin-guide-fa` | `website-admin-guide-en` | تاییدشده (`IsAdminUser`) | ۶ فایل | **DOCUMENTED** |
| `content_manager` | `content-manager-guide-fa` | `content-manager-guide-en` | تاییدشده (`IsContentManager` + `IsProductManager` + `IsSeoAccess`) | ۶ فایل | **DOCUMENTED** |
| `product_manager` | `product-manager-guide-fa` | `product-manager-guide-en` | تاییدشده (`IsProductManager`) | ۴ فایل | **DOCUMENTED** |
| `support_manager` | `support-manager-guide-fa` | `support-manager-guide-en` | تاییدشده (`IsSupportManager`) | ۴ فایل | **DOCUMENTED** |
| `seo_manager` | `seo-manager-guide-fa` | `seo-manager-guide-en` | تاییدشده (`IsSeoAccess`) | ۴ فایل | **DOCUMENTED** |
| `engineer` | `engineer-guide-fa` | `engineer-guide-en` | تاییدشده (`IsSupportManager \| IsEngineer`) | ۳ فایل | **DOCUMENTED** |
| `analyst` | `analyst-guide-fa` | `analyst-guide-en` | تاییدشده (`IsActivityLogViewer` + `IsSeoAccess` GET) | ۳ فایل | **DOCUMENTED** |
| `customer` | `customer-guide-fa` | `customer-guide-en` | تاییدشده (`IsAuthenticated` + پورتال `/dashboard`) | ۵ فایل | **DOCUMENTED** |
| مهمان (`Anonymous`) | `general-user-guide-fa` | `general-user-guide-en` | تاییدشده (`AllowAny`) | ۱۴ فایل | **DOCUMENTED** |

---

## ۲. ماتریس پوشش ماژول‌ها، صفحات و گردش‌کارها

| ماژول / قابلیت | صفحات و اندپوینت‌ها | مرجع مستندسازی | وضعیت |
|---|---|---|---|
| **احراز هویت و نشست‌ها** | `/login`, `/register`, `/forgot-password`, `/auth/*` | `general-user-guide`, `workflows-guide` (`WF-01`) | **DOCUMENTED** *(فراموشی رمز به صورت ناقص/Audit-Only مستند شد)* |
| **داشبورد کاربری و پروفایل** | `/dashboard`, `/profile`, `/notifications`, `/calculations` | `general-user-guide`, `customer-guide` | **DOCUMENTED** |
| **مدیریت کاربران و نقش‌ها** | `/admin/users`, `/api/v1/admin/users/**` | `super-admin-guide`, `admin-operations-guide` | **DOCUMENTED** |
| **تنظیمات کلان سایت** | `/admin/settings`, `/api/v1/admin/site-config/` | `super-admin-guide`, `admin-operations-guide` | **DOCUMENTED** |
| **محصولات و دسته‌بندی‌ها** | `/products/**`, `/admin/products/**`, `/downloads` | `product-manager-guide`, `workflows-guide` (`WF-03`) | **DOCUMENTED** *(صفحه `/admin/products/attributes` در UI غیرفعال و ثبت شد)* |
| **مقالات، خدمات، پروژه‌ها** | `/articles/**`, `/services/**`, `/projects/**`, `/admin/*` | `content-manager-guide`, `workflows-guide` (`WF-02`) | **DOCUMENTED** *(نقص فیلتر پیش‌نویس GET ثبت شد)* |
| **استودیو صفحه اصلی و پیش‌نمایش** | `/admin/content/homepage`, `/preview/homepage` | `content-manager-guide`, `workflows-guide` (`WF-02`) | **DOCUMENTED** |
| **کتابخانه رسانه و گالری** | `/admin/media`, `/admin/gallery`, `/gallery` | `website-admin-guide`, `content-manager-guide` | **DOCUMENTED** |
| **تماس، مشاوره و استعلام پروژه** | `/contact`, `/admin/contacts`, `/admin/inquiries` | `support-manager-guide`, `engineer-guide`, `workflows-guide` (`WF-04`) | **DOCUMENTED** |
| **سئو، GEO و لاگ فعالیت‌ها** | `/admin/seo`, `/admin/activity-log`, `/sitemap.xml`, `/robots.txt` | `seo-manager-guide`, `analyst-guide`, `workflows-guide` (`WF-05`) | **DOCUMENTED** |
| **ماشین‌حساب خورشیدی** | `/calculator`, `/api/v1/calculator/*` | `calculator-deferred-spec`, `workflows-guide` (`WF-06`) | **PARTIALLY DOCUMENTED / DEFERRED** *(فرمول‌های نهایی در انتظار ورودی کارفرما؛ موقت مستند شد)* |
| **پشتیبان‌گیری و بازیابی (Backup)** | `docker-compose.prod.yml` | `technical-documentation` | **NOT DOCUMENTED AS VERIFIED (NOT IMPLEMENTED)** *(اسکریپت/آزمون بازیابی وجود ندارد)* |
