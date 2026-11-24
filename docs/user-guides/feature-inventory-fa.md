# فهرست جامع قابلیت‌ها و گردش‌کارهای سامانه ابر انرژی (Feature & Workflow Inventory)

این سند سیاهه دقیق تمامی قابلیت‌های پیاده‌سازی‌شده، وضعیت واقعی آن‌ها (تکمیل‌شده / ناقص / موقت / غیرفعال) و شواهد کد منبع را در فرانت‌اند و بک‌اند ارائه می‌دهد.

---

## ۱. سیاهه قابلیت‌های ماژولار (Feature Inventory)

| ماژول | قابلیت | مسیر فرانت‌اند | اندپوینت بک‌اند | وضعیت واقعی | شواهد مدل/سرویس |
|---|---|---|---|---|---|
| **احراز هویت** | ثبت‌نام کاربر جدید | `/fa/register` | `POST /api/v1/auth/register/` | پیاده‌سازی‌شده | `RegisterView` (تخصیص نقش `customer`) |
| **احراز هویت** | ورود و صدور JWT | `/fa/login` | `POST /api/v1/auth/login/` | پیاده‌سازی‌شده | `CustomTokenObtainPairView` (Access 15m, Refresh 7d) |
| **احراز هویت** | تمدید توکن چرخشی و خروج | خودکار / دکمه خروج | `POST /auth/refresh/`, `/logout/` | پیاده‌سازی‌شده | `ROTATE_REFRESH_TOKENS`, `Blacklist` |
| **احراز هویت** | فراموشی رمز عبور | `/fa/forgot-password` | `POST /api/v1/auth/password-reset/` | **ناقص (Audit-Only)** | فقط لاگ `ActivityLog` ثبت می‌کند؛ ایمیل ارسال نمی‌شود |
| **کاربران** | مدیریت کاربران و نقش‌ها | `/fa/admin/users` | `/api/v1/admin/users/**` | پیاده‌سازی‌شده | `IsSuperAdmin` + محافظ آخرین سوپرادمین |
| **تنظیمات سایت** | برندینگ، نشانی فوتر، متای پیش‌فرض | `/fa/admin/settings` | `/api/v1/admin/site-config/` | پیاده‌سازی‌شده | `SiteSettings` (pk=1) + `IsSuperAdmin` |
| **صفحه اصلی** | استودیو صفحه اصلی و پیش‌نمایش | `/fa/admin/content/homepage` | `/api/v1/admin/homepage/**` | پیاده‌سازی‌شده | `HomepageConfig`, `HomepageSection`, `preview_tokens.py` |
| **محصولات** | کاتالوگ، دسته‌ها، قیمت، PDF، تکثیر | `/fa/admin/products/**`, `/fa/products/**` | `/api/v1/admin/products/**`, `/products/**` | پیاده‌سازی‌شده | `IsProductManager`, `SlugHistory` (ریدایرکت ۳۰۸) |
| **ویژگی‌های محصول** | تعریف ویژگی‌های دسته‌بندی | `/admin/products/attributes` (غیرفعال) | `/api/v1/admin/product-categories/attributes/` | **نیمه‌کاره در UI** | API فعال است ولی لینک سایدبار `disabled: true` است |
| **مقالات** | مدیریت، ادیتور غنی، انتشار و آرشیو | `/fa/admin/articles/**`, `/fa/articles/**` | `/api/v1/admin/articles/**` | پیاده‌سازی‌شده (نقص فیلتر GET) | `bleach` + `DOMPurify`؛ `GET` با توکن پیش‌نویس را نشان می‌دهد |
| **خدمات و پروژه‌ها** | مدیریت خدمات مهندسی و پروژه‌ها | `/fa/admin/services/**`, `/projects/**` | `/api/v1/admin/services/**`, `/projects/**` | پیاده‌سازی‌شده (نقص فیلتر GET) | `Service`, `Project`, `ProjectImage` |
| **دسته‌ها، تگ‌ها و گالری** | دسته‌بندی مقاله/خدمت، تگ و گالری | `/fa/admin/categories`, `/tags`, `/gallery` | `/categories/`, `/tags/`, `/admin/gallery/` | پیاده‌سازی‌شده | نوشتن محدود به `IsAdminUser` |
| **کتابخانه رسانه** | آپلود تصویر/PDF، جستجو و حذف | `/fa/admin/media` | `/api/v1/media/**` | پیاده‌سازی‌شده | مسدودسازی `.svg`، چک `%PDF-` و Pillow |
| **دانلودها** | مرکز دانلود کاتالوگ‌های PDF | `/fa/downloads` | `GET /api/v1/products/documents/` | پیاده‌سازی‌شده | نمایش اسناد محصولات منتشرشده و عمومی |
| **تماس و استعلام** | فرم تماس، پیگیری و ارجاع مهندسی | `/fa/contact`, `/fa/admin/contacts`, `/inquiries` | `/api/v1/contact/`, `/admin/contact-requests/`, `/project-inquiries/` | پیاده‌سازی‌شده | `InquiryAnonRateThrottle` (5/min) |
| **سئو و GEO** | نمره سلامت، کلمات کلیدی، CSV، GEO | `/fa/admin/seo` | `/api/v1/admin/seo/**` | پیاده‌سازی‌شده | `SeoKeyword`, `sitemap.xml`, `robots.txt` (GSC/GA4 نیازمند کلید) |
| **اعلان‌ها** | صندوق اعلان‌های شخصی | `/fa/dashboard/notifications`, `/admin/notifications` | `/api/v1/notifications/**` | پیاده‌سازی‌شده | ایزوله‌سازی کامل با `recipient=request.user` |
| **ماشین‌حساب** | برآورد اولیه آفگرید و تاریخچه | `/fa/calculator`, `/fa/dashboard/calculations` | `/api/v1/calculator/**` | **موقت / در انتظار کارفرما** | فقط `calculate_off_grid` با ثابت‌های آزمایشی؛ فرمول‌های رسمی **PENDING CLIENT INPUT** |
| **لاگ فعالیت‌ها** | ثبت خودکار و مشاهده ممیزی | `/fa/admin/activity-log` | `/api/v1/admin/activity-log/` | پیاده‌سازی‌شده | `ActivityLogMiddleware` + `IsActivityLogViewer` |

---

## ۲. سیاهه گردش‌کارهای مستندشده (Workflow Inventory)

| کد | نام گردش‌کار | وضعیت | مرجع مستند |
|---|---|---|---|
| **WF-01** | ثبت‌نام، ورود، تمدید نشست JWT و خروج | کامل (فراموشی رمز ناقص) | [workflows-guide-fa.md](workflows/workflows-guide-fa.md#۱-گردشکار-ثبتنام-ورود-تمدید-نشست-و-خروج-auth-lifecycle) |
| **WF-02** | تولید، پاکسازی، پیش‌نمایش و انتشار محتوا و صفحه اصلی | کامل | [workflows-guide-fa.md](workflows/workflows-guide-fa.md#۲-گردشکار-تولید-بازبینی-و-انتشار-محتوا-مقالات-خدمات-پروژهها-و-صفحه-اصلی) |
| **WF-03** | مدیریت کاتالوگ محصولات، تکثیر، ریدایرکت اسلاگ و دانلود PDF | کامل | [workflows-guide-fa.md](workflows/workflows-guide-fa.md#۳-گردشکار-مدیریت-کاتالوگ-محصولات-و-مرکز-دانلودها) |
| **WF-04** | دریافت، پیگیری و ارجاع مهندسی پیام‌های تماس و استعلام‌ها | کامل | [workflows-guide-fa.md](workflows/workflows-guide-fa.md#۴-گردشکار-مدیریت-درخواستهای-تماس-و-استعلامهای-پروژه-crm--engineering-handoff) |
| **WF-05** | پایش سلامت سئو، کلمات کلیدی، خروجی CSV و ممیزی سیستم | کامل (GSC/GA4 خارجی) | [workflows-guide-fa.md](workflows/workflows-guide-fa.md#۵-گردشکار-سئو-آمادگی-geo-و-ممیزی-سیستم) |
| **WF-06** | اجرای ماشین‌حساب خورشیدی و ثبت سابقه محاسبات | موقت (PENDING CLIENT INPUT) | [workflows-guide-fa.md](workflows/workflows-guide-fa.md#۶-گردشکار-فعلی-ماشینحساب-خورشیدی-موقت--در-انتظار-ورودی-کارفرما) |
