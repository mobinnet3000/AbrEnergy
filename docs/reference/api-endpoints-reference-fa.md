# مرجع کامل نقاط پایانی API (API Endpoints Reference)

مبنای استخراج: `AbrEnergy/config/api_v1.py`, `config/urls.py`, و فایل‌های `apps/*/api/v1/urls/*.py` و `views/*.py`.
پیشوند تمام مسیرهای جدول زیر `/api/v1/` است (مگر مسیرهای مستندات OpenAPI: `/admin/`, `/api/schema/`, `/api/docs/`, `/api/redoc/`).

---

## ۱. سلامت، تنظیمات، داشبورد، لاگ و سئو (`core`)
| متد | مسیر | احراز هویت / مجوز | هدف | خطاهای مهم |
|---|---|---|---|---|
| `GET` | `health/` | `AllowAny` (بدون Throttle) | بررسی سلامت اتصال دیتابیس | `503` در قطع DB |
| `GET` | `site-config/` | `AllowAny` | دریافت تنظیمات عمومی سایت | — |
| `GET, PUT, PATCH` | `admin/site-config/` | `IsSuperAdmin` | مدیریت تنظیمات کلان و برندینگ | `401`, `403` |
| `GET` | `admin/dashboard/stats/` | `IsSuperAdmin` | آمار کلان کاربران و سیستم | `401`, `403` |
| `GET` | `admin/dashboard/overview/` | `IsContentManager \| IsSupportManager` | نمای کلی CMS و پشتیبانی | `401`, `403` |
| `GET` | `admin/dashboard/recent-contacts/` | `IsSupportManager` | تماس‌های اخیر | `401`, `403` |
| `GET` | `admin/dashboard/recent-inquiries/` | `IsSupportManager \| IsEngineer` | استعلام‌های اخیر | `401`, `403` |
| `GET` | `admin/activity-log/` | `IsActivityLogViewer` | مشاهده لاگ ممیزی | `401`, `403` |
| `GET` | `admin/seo/overview/` | `IsSeoAccess` | نمای کلی سلامت سئو | `401`, `403` |
| `GET, POST` | `admin/seo/keywords/` | `IsSeoAccess` (`POST` بدون `analyst`) | لیست و ایجاد کلمه کلیدی | `401`, `403` |
| `GET, PUT, PATCH, DELETE` | `admin/seo/keywords/<uuid:pk>/` | `IsSeoAccess` (نوشتن بدون `analyst`) | جزئیات/ویرایش/حذف کلمه کلیدی | `401`, `403`, `404` |
| `GET` | `admin/seo/keywords/export/` | `IsSeoAccess` | خروجی CSV کلمات کلیدی | `401`, `403` |

---

## ۲. احراز هویت و کاربران (`users`)
| متد | مسیر | احراز هویت / مجوز | هدف | نکات / خطاها |
|---|---|---|---|---|
| `GET` | `auth/csrf/` | `AllowAny` | دریافت کوکی/توکن CSRF | — |
| `POST` | `auth/register/` | `AllowAny` (`10/min`) | ثبت‌نام کاربر `customer` | `400`, `429` |
| `POST` | `auth/login/` | `AllowAny` (`10/min`) | ورود و صدور کوکی `HttpOnly` JWT | `401`, `429` |
| `POST` | `auth/logout/` | `AllowAny` | خروج و پاک‌سازی کوکی‌ها | — |
| `POST` | `auth/refresh/` | `AllowAny` (`10/min`) | تمدید `Access Token` | `401`, `429` |
| `PUT, PATCH, POST` | `auth/password-change/` | `IsAuthenticated` (`30/min`) | تغییر رمز و افزایش `token_version` | `400`, `401` |
| `POST` | `auth/password-reset/` | `AllowAny` (`10/min`) | ثبت درخواست در `ActivityLog` (ایمیل غیرفعال) | `501` |
| `GET, PUT, PATCH, DELETE` | `users/me/` | `IsAuthenticated` (`30/min`) | مشاهده/ویرایش پروفایل یا ناشناس‌سازی | `400`, `401` |
| `GET, POST` | `admin/users/` | `IsSuperAdmin` | لیست و ایجاد کاربر | `400`, `403` |
| `GET, PUT, PATCH, DELETE` | `admin/users/<uuid:pk>/` | `IsSuperAdmin` | مدیریت کاربر (حفاظت آخرین Super Admin) | `400`, `403`, `404` |
| `PATCH` | `admin/users/<uuid:pk>/change-role/` | `IsSuperAdmin` | تغییر نقش با ثبت `ActivityLog` | `400`, `403` |

---

## ۳. ماشین‌حساب، کارت انرژی، کاتالوگ و آنالیتیکس (`calculator`)
| متد | مسیر | احراز هویت / مجوز | هدف | نکات / خطاها |
|---|---|---|---|---|
| `POST` | `calculator/calculate/` | `AllowAny` | اجرای موتور مهندسی و ذخیره تاریخچه | `400` |
| `POST` | `calculator/pdf/` | `AllowAny` | تولید گزارش PDF (`fa`/`ar`/`en`) | `403`, `404` |
| `POST` | `calculator/off-grid/` | `AllowAny` | اندپوینت میراثی محاسبه | `400` |
| `GET` | `calculator/history/` | `IsAuthenticated` (پیش‌فرض کلاس) | تاریخچه محاسبات کاربر واردشده | `401` |
| `GET` | `calculator/history/<uuid:pk>/` | `AllowAny` (مالکیت `user`/سشن) | جزئیات یک محاسبه | `403`, `404` |
| `POST` | `calculator/cards/` | `AllowAny` (`15/min`) | ساخت کارت انرژی از `history_id` | `400`, `429` |
| `GET, DELETE` | `calculator/cards/<uuid:pk>/` | `AllowAny` + مالکیت (`60/min`) | مشاهده/حذف کارت | `403`, `404` |
| `POST` | `calculator/cards/<uuid:pk>/publish/` | `AllowAny` + مالکیت (`15/min`) | انتشار عمومی و صدور توکن | `400`, `403` |
| `POST` | `calculator/cards/<uuid:pk>/revoke/` | `AllowAny` + مالکیت (`15/min`) | لغو لینک عمومی | `403` |
| `POST` | `calculator/cards/<uuid:pk>/regenerate-token/` | `AllowAny` + مالکیت (`15/min`) | ابطال توکن قبلی و صدور توکن جدید | `403` |
| `POST` | `calculator/cards/<uuid:pk>/download/` | `AllowAny` + مالکیت (`15/min`) | دانلود تصویر PNG `1200×675` | `403` |
| `GET` | `calculator/cards/public/<str:token>/` | `AllowAny` (`60/min`) | مشاهده عمومی کارت (بدون PII) | `404` |
| `GET` | `calculator/gamification/progress/` | `AllowAny` (`60/min`) | سطح، امتیاز و دستاوردها | — |
| `GET` | `calculator/catalog/{appliances,categories,provinces,cities,zones,panels}/` | `AllowAny` | کاتالوگ عمومی فعال | — |
| `CRUD` | `calculator/admin/{panels,appliances,variants,categories,achievements}/**` | `IsCalculatorCatalogAdmin` | مدیریت کاتالوگ (`toggle-active`, `set-default`, `variants`) | `403`, `409` |
| `CRUD` | `calculator/admin/{zones,cities,environmental-factors}/**` & `provinces/` | `IsCalculatorAdmin` | مدیریت زون/شهر (`bulk-assign-zone`, `import-excel`) | `400`, `403` |
| `GET` | `admin/calculator/history/` | `IsAdminUser` | تاریخچه مدیریتی کل محاسبات | `403` |
| `GET` | `admin/analytics/{overview,trends,appliances,geography,capacity,calculations,filters}/` | `IsAnalyticsViewer` | گزارش‌های تحلیلی BI (فقط‌خواندنی) | `403` |
| `GET` | `admin/analytics/export/` | `IsAnalyticsViewer` (`10/min`) | خروجی اکسل ۶ برگی بدون PII | `403`, `429` |

---

## ۴. محتوا، محصولات، رسانه، پشتیبانی و اعلان‌ها
| ماژول | مسیرهای `/api/v1/` | مجوز |
|---|---|---|
| **مقالات** | `articles/**`, `categories/**`, `tags/**`, `admin/articles/**` (`publish/`, `archive/`) | عمومی `GET` (منتشرشده)؛ نوشتن `IsContentManager` |
| **خدمات و پروژه‌ها** | `services/**`, `service-categories/**`, `projects/**` (`featured/`, `by-type/`), `admin/{services,service-categories,projects}/**` | عمومی `GET`؛ نوشتن `IsContentManager` |
| **محصولات** | `products/**` (`featured/`, `resolve/`, `documents/`, `<slug>/`), `product-categories/**` | `AllowAny` (فقط منتشرشده و عمومی) |
| **محصولات (ادمین)** | `admin/products/**`, `admin/product-categories/**` (`duplicate/`, `attributes/`) | `IsProductManager` (`preview/` با توکن امضاشده) |
| **صفحه اصلی** | `homepage/`, `admin/homepage/` (`preview-tokens/`, `preview/`) | عمومی `GET`؛ مدیریت `IsContentManager` |
| **تماس و استعلام** | `contact/**`, `project-inquiry/` (`5/min`)؛ `admin/contact-requests/**`؛ `admin/project-inquiries/**` | عمومی `POST`؛ تماس/ارجاع `IsSupportManager`؛ استعلام `IsSupportManager \| IsEngineer` |
| **گالری و رسانه** | `gallery/**`, `admin/gallery/**`؛ `media/`, `media/upload/`, `media/<id>/`, `media/cleanup/` | گالری ادمین `IsAdminUser`؛ رسانه لیست/آپلود `IsContentManager`؛ حذف/پاکسازی `IsAdminUser` |
| **اعلان‌ها** | `notifications/`, `unread-count/`, `<id>/read/`, `read-all/`, `<id>/` (`DELETE`) | `IsAuthenticated` (محدود به مالک) |
