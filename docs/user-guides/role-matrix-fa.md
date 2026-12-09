# مرجع جامع نقش‌ها، مجوزها و سطوح دسترسی سامانه ابر انرژی (AbarEnergy)

> [!IMPORTANT]
> این سند بر اساس بازرسی مستقیم کد منبع واقعی بک‌اند (`AbrEnergy/apps/users/choices.py`, `permissions.py`, `views/auth.py`, `apps/calculator/api/v1/views/catalog.py`, `analytics.py`, `apps/core/api/v1/views/site.py`, `seo.py`, `config/api_v1.py`) و فرانت‌اند (`abr-energy-frontend/src/lib/admin-permissions.ts`, `src/config/navigation.ts`, `src/components/layout/header.tsx`) در **فاز ۲۳.۳** بازسازی و به‌روزرسانی شده است.

---

## الف) معرفی سیستم دسترسی و مفاهیم پایه

### ۱. مفهوم Role (نقش) و Permission (مجوز)
- **Role (نقش):** برچسب شغلی/عملیاتی کاربر در مدل `User` (`apps/users/choices.py` — `UserRole`) است. هر کاربر در هر لحظه دقیقاً **یک نقش** دارد (پیش‌فرض ثبت‌نام عمومی: `customer`).
- **Permission (مجوز):** قانون سرورمحور در Django REST Framework (`permissions.py` و کلاس‌های تخصصی اپلیکیشن‌ها) است که پیش از اجرای هر API بررسی می‌کند آیا کاربر احرازهویت‌شده نقش مجاز برای آن عملیات و متد HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) را دارد یا خیر.

### ۲. تفاوت احراز هویت (Authentication) و مجوز دسترسی (Authorization)
- **احراز هویت (۴۰۱ Unauthorized):** پاسخ به پرسش «شما چه کسی هستید؟» — از طریق `CookieJWTAuthentication` (کوکی `HttpOnly` + محافظت `CSRF` و بررسی `token_version`) انجام می‌شود.
- **مجوز دسترسی (۴۰۳ Forbidden):** پاسخ به پرسش «آیا مجاز به انجام این کار هستید؟» — پس از احراز هویت موفق، کلاس‌های `BasePermission` بررسی می‌کنند که نقش کاربر اجازه دسترسی به آن منبع را دارد یا خیر.

### ۳. تفاوت نقش کاربر (`role`) و وضعیت `is_staff` / `is_superuser`
در منطق APIهای AbarEnergy، مجوزهای سامانه به‌جای اتکا به پرچم‌های عمومی Django Admin (`is_staff` / `is_superuser`)، صریحاً بر اساس فیلد `request.user.role` و وضعیت `is_authenticated` کنترل می‌شوند.

### ۴. تفاوت دسترسی به صفحه (Frontend) و دسترسی به API (Backend)
- **فرانت‌اند (`admin-permissions.ts` و `navigation.ts`):** فقط برای نمایش یا مخفی‌سازی منوها، دکمه‌ها و نمایش پیام راهنما در رابط کاربری استفاده می‌شود.
- **قاعده امنیتی حیاتی:** مخفی بودن یک دکمه یا لینک در رابط کاربری **هرگز** به معنای مجوز امنیتی نیست؛ مرجع نهایی امنیت همیشه Backend Permission Class است.

---

## ب) معرفی کامل تک‌تک نقش‌ها (۹ نقش + بازدیدکننده مهمان)

### ۰. بازدیدکننده مهمان (`Anonymous`)
- **نام فارسی:** بازدیدکننده مهمان | **نام فنی:** `Anonymous` (احراز هویت‌نشده)
- **هدف وجود:** استفاده آزاد از سایت عمومی، کاتالوگ، محتوا و ماشین‌حساب خورشیدی بدون نیاز به ثبت‌نام.
- **صفحات قابل‌دسترسی:** `/`, `/products/**`, `/services/**`, `/projects/**`, `/articles/**`, `/gallery`, `/downloads`, `/about`, `/contact`, `/calculator`, `/calculator/results/[id]`, `/energy-card/[token]`, `/login`, `/register`.
- **عملیات مجاز:** مشاهده محتوای منتشرشده، اجرای محاسبه خورشیدی (با `X-Session-ID` سشن مهمان)، مشاهده Energy Card عمومی با توکن، ارسال فرم تماس یا استعلام.
- **عملیات غیرمجاز:** دسترسی به `/dashboard/**`، `/admin/**`، پیش‌نویس مقالات/محصولات، و تغییر داده‌های سرور (`401 Unauthorized`).
- **ریسک امنیتی مهم:** سشن مهمان با `X-Session-ID` ایزوله است؛ هر مهمان فقط محاسبات سشن خودش را می‌بیند.

### ۱. مدیر ارشد سیستم (`super_admin`)
- **نام فارسی:** مدیر ارشد سیستم | **نام فنی:** `super_admin`
- **هدف وجود:** حاکمیت کامل فنی و امنیتی سامانه، مدیریت کاربران/نقش‌ها و تنظیمات کلان برندینگ.
- **مسئولیت‌ها:** ایجاد و مدیریت حساب‌های پرسنلی، تغییر نقش‌ها، تنظیمات سراسری سایت (لوگو، فاوآیکون، اطلاعات شرکت)، نظارت بر آمار کلان و تمام بخش‌های عملیاتی.
- **صفحات قابل‌دسترسی:** تمام صفحات عمومی، پورتال کاربر و **تمام** صفحات `/admin/**` (از جمله `/admin/users` و `/admin/settings`).
- **عملیات مجاز:** کامل (`CRUD + Publish + Assign + Export`) در تمام ماژول‌ها.
- **عملیات غیرمجاز:** حذف یا تنزل یا غیرفعال‌سازی **آخرین `super_admin` فعال** سیستم (توسط `check_last_super_admin_violation` مسدود می‌شود).
- **مثال روزمره:** ایجاد حساب برای مهندس جدید، تخصیص نقش `engineer`، یا تغییر اطلاعات تماس رسمی فوتر در `/admin/settings`.
- **ریسک امنیتی مهم:** بالاترین سطح دسترسی؛ لو رفتن نشست `super_admin` کل سامانه را در معرض خطر قرار می‌دهد.

### ۲. مدیر وب‌سایت (`website_admin`)
- **نام فارسی:** مدیر وب‌سایت | **نام فنی:** `website_admin`
- **هدف وجود:** مدیریت کامل عملیات روزانه وب‌سایت بدون دسترسی به مدیریت کاربران و تنظیمات کلان امنیتی/برندینگ.
- **مسئولیت‌ها:** مدیریت محتوا، محصولات، کاتالوگ ماشین‌حساب، زون‌ها، گالری، رسانه، درخواست‌های تماس، استعلام‌ها، سئو و بررسی لاگ فعالیت و آنالیتیکس.
- **صفحات قابل‌دسترسی:** تمام صفحات `/admin/**` **به جز** `/admin/users` و `/admin/settings`.
- **عملیات مجاز:** مدیریت کامل محصولات، محتوا، گالری، دسته‌بندی‌ها، تگ‌ها، سئو، کاتالوگ ماشین‌حساب، زون‌ها، پشتیبانی، مشاهده آنالیتیکس و لاگ فعالیت.
- **عملیات غیرمجاز:** مدیریت کاربران (`/api/v1/admin/users/**` -> `403`)، ویرایش تنظیمات کلان سایت (`/api/v1/admin/site-config/` -> `403`)، آمار کلان کاربران (`/api/v1/admin/dashboard/stats/` -> `403`).
- **مثال روزمره:** بررسی استعلام‌های جدید، تایید و انتشار محصولات جدید و بازبینی گزارش‌های آنالیتیکس.
- **ریسک امنیتی مهم:** دسترسی گسترده به داده‌های عملیاتی و حذف رسانه؛ نیازمند رمز عبور قوی.

### ۳. مدیر محتوا (`content_manager`)
- **نام فارسی:** مدیر محتوا | **نام فنی:** `content_manager`
- **هدف وجود:** تولید، ویرایش، پیش‌نمایش و انتشار محتوای آموزشی، پروژه‌ها، خدمات، استودیو صفحه اصلی و محصولات.
- **صفحات قابل‌دسترسی:** `/admin`, `/admin/products/**`, `/admin/content/homepage`, `/admin/articles/**`, `/admin/services/**`, `/admin/projects/**`, `/admin/media`, `/admin/seo`, `/admin/notifications`.
- **عملیات مجاز:** `CRUD + Publish` روی مقالات، خدمات، پروژه‌ها، محصولات و دسته‌بندی محصول؛ مدیریت استودیو صفحه اصلی و تولید توکن پیش‌نمایش؛ آپلود و مشاهده رسانه؛ مدیریت کلمات کلیدی سئو.
- **عملیات غیرمجاز:** حذف رسانه یا پاکسازی رسانه (`IsAdminUser` -> `403`)، ایجاد/ویرایش گالری، تگ‌ها و دسته‌بندی مقاله/خدمت (`IsAdminUser` -> `403`)، مدیریت کاربران/تنظیمات/پشتیبانی/کاتالوگ ماشین‌حساب (`403`).
- **مثال روزمره:** نگارش مقاله آموزشی جدید، آپلود تصویر کاور در کتابخانه رسانه و چیدمان سکشن‌های صفحه اصلی در استودیو.

### ۴. مدیر محصولات (`product_manager`)
- **نام فارسی:** مدیر محصولات | **نام فنی:** `product_manager`
- **هدف وجود:** مدیریت تخصصی کاتالوگ محصولات تجاری، دسته‌بندی محصول و اقلام کاتالوگ ماشین‌حساب.
- **صفحات قابل‌دسترسی:** `/admin`, `/admin/products/**`, `/admin/appliances`, `/admin/panels`, `/admin/achievements`, `/admin/notifications`.
- **عملیات مجاز:** `CRUD + Publish` محصولات و دسته‌بندی‌های محصول؛ `CRUD` لوازم خانگی، واریانت‌ها، پنل‌های خورشیدی و دستاوردها (`IsCalculatorCatalogAdmin`).
- **عملیات غیرمجاز:** مدیریت شهرها و زون‌های PSH (`IsCalculatorAdmin` -> `403`)، مقالات/خدمات/پروژه‌ها/استودیو صفحه اصلی (`403`)، آپلود مستقل در کتابخانه رسانه (`/api/v1/media/upload/` -> `403`)، آنالیتیکس و کاربران (`403`).
- **مثال روزمره:** افزودن مدل پنل خورشیدی جدید در `/admin/panels` یا بروزرسانی مشخصات و واریانت‌های یخچال در `/admin/appliances`.

### ۵. مدیر پشتیبانی و ارتباطات (`support_manager`)
- **نام فارسی:** مدیر پشتیبانی و ارتباطات | **نام فنی:** `support_manager`
- **هدف وجود:** پاسخگویی به درخواست‌های تماس، دریافت استعلام‌های پروژه و ارجاع فنی به مهندسان.
- **صفحات قابل‌دسترسی:** `/admin`, `/admin/contacts/**`, `/admin/inquiries/**`, `/admin/notifications`.
- **عملیات مجاز:** مشاهده و بروزرسانی وضعیت و یادداشت درخواست‌های تماس و استعلام‌های پروژه؛ ارجاع استعلام پروژه به مهندس (`PATCH .../assign/`)؛ مشاهده `dashboard/overview/`.
- **عملیات غیرمجاز:** تغییر محصولات، کاتالوگ ماشین‌حساب، محتوا، رسانه، سئو، آنالیتیکس و کاربران (`403`).
- **مثال روزمره:** بررسی فرم‌های تماس روزانه و ارجاع یک استعلام نیروگاه خانگی به مهندس فنی.

### ۶. مدیر سئو و بازاریابی (`seo_manager`)
- **نام فارسی:** مدیر سئو و بازاریابی | **نام فنی:** `seo_manager`
- **هدف وجود:** پایش سلامت فنی سئو/GEO، مدیریت کلمات کلیدی و دریافت خروجی CSV سئو.
- **صفحات قابل‌دسترسی:** `/admin`, `/admin/seo`, `/admin/notifications`.
- **عملیات مجاز:** مشاهده داشبورد سئو/GEO، ایجاد و حذف کلمات کلیدی، خروجی CSV کلمات کلیدی (`IsSEOManager` / `IsSeoAccess`).
- **عملیات غیرمجاز:** ویرایش صفحه اصلی، مقالات، محصولات، رسانه، کاربران و آنالیتیکس (`403`).
- **مثال روزمره:** ثبت کلمات کلیدی هدف جدید برای صفحات محصولات و خروجی‌گیری CSV جهت گزارش ماهانه.

### ۷. مهندس فنی (`engineer`)
- **نام فارسی:** مهندس فنی | **نام فنی:** `engineer`
- **هدف وجود:** مدیریت داده‌های مهندسی ماشین‌حساب (شهرها، زون‌های PSH، لوازم، پنل‌ها)، بررسی فنی استعلام‌های پروژه و تحلیل داده‌های محاسبه‌گر.
- **صفحات قابل‌دسترسی:** `/admin`, `/admin/analytics`, `/admin/appliances`, `/admin/zones`, `/admin/panels`, `/admin/achievements`, `/admin/inquiries/**`, `/admin/notifications`.
- **عملیات مجاز:** `CRUD` روی شهرها و زون‌های PSH (`IsCalculatorAdmin`)؛ `CRUD` روی لوازم، واریانت‌ها، پنل‌ها و دستاوردها (`IsCalculatorCatalogAdmin`)؛ مشاهده و بروزرسانی وضعیت/یادداشت استعلام‌های پروژه؛ مشاهده فقط‌خواندنی داشبورد تحلیلی BI و خروجی Excel (`IsAnalyticsViewer`).
- **عملیات غیرمجاز:** ارجاع استعلام (`assign` -> `IsSupportManager` -> `403`)، تغییر محصولات فروشگاه، مقالات، صفحه اصلی، کاربران و تنظیمات سایت (`403`).
- **مثال روزمره:** تنظیم ضریب PSH یک شهر در `/admin/zones` یا بررسی ظرفیت آرایه در `/admin/analytics`.

### ۸. تحلیل‌گر داده (`analyst`)
- **نام فارسی:** تحلیل‌گر داده (فقط‌خواندنی) | **نام فنی:** `analyst`
- **هدف وجود:** نظارت تحلیلی و ممیزی داده‌ها بدون هیچ‌گونه امکان تغییر در داده‌های سامانه.
- **صفحات قابل‌دسترسی:** `/admin`, `/admin/analytics`, `/admin/activity-log`, `/admin/seo`, `/admin/notifications`.
- **عملیات مجاز:** مشاهده فقط‌خواندنی (`GET`) داشبورد آنالیتیکس BI و دریافت خروجی Excel (`IsAnalyticsViewer`)؛ مشاهده فقط‌خواندنی لاگ فعالیت‌ها (`IsActivityLogViewer`)؛ مشاهده فقط‌خواندنی داشبورد سئو و خروجی CSV؛ مشاهده فقط‌خواندنی کاتالوگ ماشین‌حساب در API (`SAFE_METHODS`).
- **عملیات غیرمجاز:** **هرگونه** عملیات نوشتاری (`POST/PUT/PATCH/DELETE` -> `403`) در تمام بخش‌ها.
- **مثال روزمره:** بررسی روند محاسبات ماهانه کاربران در `/admin/analytics` و بررسی گزارش‌های لاگ فعالیت.

### ۹. مشتری (`customer`)
- **نام فارسی:** مشتری / کاربر ثبت‌نامی | **نام فنی:** `customer`
- **هدف وجود:** استفاده شخصی از ماشین‌حساب خورشیدی، ذخیره تاریخچه، دریافت PDF و اشتراک‌گذاری Energy Card.
- **صفحات قابل‌دسترسی:** صفحات عمومی + پورتال کاربری (`/dashboard`, `/dashboard/calculations`, `/dashboard/notifications`, `/dashboard/profile`).
- **عملیات مجاز:** مدیریت پروفایل و تغییر رمز خود، مشاهده و حذف و ویرایش محاسبات متعلق به خود، مدیریت اعلان‌های خود، ساخت و اشتراک‌گذاری Energy Card.
- **عملیات غیرمجاز:** ورود به `/admin/**` (ریدایرکت به `/dashboard` در UI و خطای `403` در تمام APIهای `/api/v1/admin/**`)، مشاهده محاسبات یا پروفایل دیگران.

---

## ج) ماتریس کامل دسترسی قابلیت‌ها (برگرفته از کد واقعی Backend)

راهنما: **C** ایجاد | **R** مشاهده | **U** ویرایش | **D** حذف | **P** انتشار/آرشیو | **Exp** خروجی | **—** مسدود (`401`/`403`)

| قابلیت / ماژول | `super_admin` | `website_admin` | `content_manager` | `product_manager` | `support_manager` | `seo_manager` | `engineer` | `analyst` | `customer` | مهمان |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| پروفایل شخصی (`/users/me/`) | RU | RU | RU | RU | RU | RU | RU | RU | RU | — |
| مدیریت کاربران (`/admin/users/**`) | CRUD | — | — | — | — | — | — | — | — | — |
| تنظیمات کلان سایت (`/admin/site-config/`) | RU | — | — | — | — | — | — | — | — | — |
| آمار کلان (`/admin/dashboard/stats/`) | R | — | — | — | — | — | — | — | — | — |
| نمای کلی CMS (`/admin/dashboard/overview/`) | R | R | R | — | R | — | — | — | — | — |
| آنالیتیکس BI و خروجی Excel (`/admin/analytics/**`) | R+Exp | R+Exp | — | — | — | — | R+Exp | R+Exp | — | — |
| لاگ فعالیت‌ها (`/admin/activity-log/`) | R | R | — | — | — | — | — | R | — | — |
| محصولات و دسته‌بندی محصول | CRUD+P | CRUD+P | CRUD+P | CRUD+P | — | — | — | — | R (عمومی) | R (عمومی) |
| لوازم، پنل‌ها و دستاوردهای ماشین‌حساب | CRUD | CRUD | — | CRUD | — | — | CRUD | R | R (عمومی) | R (عمومی) |
| شهرها و زون‌های PSH ماشین‌حساب | CRUD | CRUD | — | — | — | — | CRUD | R | R (عمومی) | R (عمومی) |
| مقالات، خدمات، پروژه‌ها و صفحه اصلی | CRUD+P | CRUD+P | CRUD+P | — | — | — | — | — | R (منتشر) | R (منتشر) |
| دسته‌بندی مقاله/خدمت و تگ‌ها | CRUD | CRUD | R | R | R | R | R | R | R | R |
| گالری تصاویر (ادمین) | CRUD | CRUD | — | — | — | — | — | — | R (عمومی) | R (عمومی) |
| کتابخانه رسانه (آپلود/لیست) | CR | CR | CR | — | — | — | — | — | — | — |
| کتابخانه رسانه (حذف و پاکسازی) | D | D | — | — | — | — | — | — | — | — |
| درخواست‌های تماس | RU+Assign | RU+Assign | — | — | RU+Assign | — | — | — | C (فرم) | C (فرم) |
| استعلام‌های پروژه (مشاهده/پاسخ) | RU | RU | — | — | RU | — | RU | — | C (فرم) | C (فرم) |
| ارجاع استعلام پروژه (`assign`) | U | U | — | — | U | — | — | — | — | — |
| داشبورد و کلمات کلیدی سئو/GEO | CRUD+Exp | CRUD+Exp | CRUD+Exp | — | — | CRUD+Exp | — | R+Exp | — | — |
| ماشین‌حساب، PDF و Energy Card | CR (خود) | CR (خود) | CR (خود) | CR (خود) | CR (خود) | CR (خود) | CR (خود) | CR (خود) | CR (خود) | CR (سشن) |
| تاریخچه محاسبات (ادمین) | R (همه) | R (همه) | — | — | — | — | — | — | — | — |
| اعلان‌های شخصی | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | — |

---

## د) ماتریس صفحه‌ها و Navigation (`adminNavSections` و `header.tsx`)

- در `abr-energy-frontend/src/config/navigation.ts`، تمام آیتم‌های منوی سایدبار `/admin/**` دارای آرایه `roles` متناظر با مجوزهای Backend هستند.
- در `header.tsx` (اصلاح‌شده در فاز ۲۳.۲)، لینک پروفایل بالای صفحه با تابع `canAccessAdminShell(user?.role)` تمام ۸ نقش پرسنلی را به `/admin` و نقش `customer` را به `/dashboard` هدایت می‌کند.
- برای `analyst`، در صفحات خواندنی (`/admin/analytics`, `/admin/activity-log`, `/admin/seo`) فقط داده‌های `GET` نمایش داده می‌شوند و هر درخواست نوشتاری در Backend با `403 Forbidden` مسدود می‌شود.

---

## هـ) ماتریس API و Backend (مسیرها، مجوزها، مالکیت و Throttling)

| متد | مسیر (`/api/v1/...`) | کلاس مجوز Backend | نقش‌های مجاز | مالکیت / Object-Level | مهمان | Throttling |
|---|---|---|---|---|---|---|
| `GET` | `/health/` | `AllowAny` | همه | ندارد (فقط DB ping) | مجاز | غیرفعال (`[]`) |
| `POST` | `/auth/login/`, `/auth/register/` | `AllowAny` | همه | ندارد | مجاز | `AuthAnonRateThrottle` |
| `GET/PATCH` | `/users/me/` | `IsAuthenticated` | همه احرازهویت‌شدگان | فقط رکورد `request.user` | `401` | پیش‌فرض |
| `GET/POST/PATCH/DELETE` | `/admin/users/**` | `IsSuperAdmin` | `super_admin` | محافظت آخرین Super Admin | `401` | پیش‌فرض |
| `GET/PUT/PATCH` | `/admin/site-config/` | `IsSuperAdmin` | `super_admin` | تک‌رکورد تنظیمات | `401` | پیش‌فرض |
| `GET` | `/admin/dashboard/stats/` | `IsSuperAdmin` | `super_admin` | تجمیعی کلان | `401` | پیش‌فرض |
| `GET` | `/admin/dashboard/overview/` | `IsContentManager \| IsSupportManager` | `super_admin`, `website_admin`, `content_manager`, `support_manager` | تجمیعی CMS | `401` | پیش‌فرض |
| `GET` | `/admin/analytics/*` | `IsAnalyticsViewer` | `super_admin`, `website_admin`, `analyst`, `engineer` | بدون PII | `401` | پیش‌فرض |
| `GET` | `/admin/analytics/export/` | `IsAnalyticsViewer` | `super_admin`, `website_admin`, `analyst`, `engineer` | بدون PII + ActivityLog | `401` | `AnalyticsExportRateThrottle` |
| `GET` | `/admin/activity-log/` | `IsActivityLogViewer` | `super_admin`, `website_admin`, `analyst` | خواندنی | `401` | پیش‌فرض |
| `CRUD` | `/admin/products/**`, `/admin/product-categories/**` | `IsProductManager` | `super_admin`, `website_admin`, `content_manager`, `product_manager` | ندارد | `401` | پیش‌فرض |
| `CRUD` | `/admin/calculator/appliances/**`, `/panels/**`, `/achievements/**` | `IsCalculatorCatalogAdmin` | `super_admin`, `website_admin`, `engineer`, `product_manager` (`analyst` GET) | ندارد | `401` | پیش‌فرض |
| `CRUD` | `/admin/calculator/zones/**`, `/cities/**` | `IsCalculatorAdmin` | `super_admin`, `website_admin`, `engineer` (`analyst` GET) | ندارد | `401` | پیش‌فرض |
| `CRUD` | `/admin/articles/**`, `/services/**`, `/projects/**`, `/admin/homepage/**` | `IsContentManager` (GET عمومی فقط `published`/`active`) | `super_admin`, `website_admin`, `content_manager` | فیلتر وضعیت در `get_queryset()` | `401` (ادمین) | پیش‌فرض |
| `CRUD` | `/admin/contact-requests/**` | `IsSupportManager` | `super_admin`, `website_admin`, `support_manager` | ندارد | `401` | پیش‌فرض |
| `GET/PATCH` | `/admin/project-inquiries/**` | `IsSupportManager \| IsEngineer` | `super_admin`, `website_admin`, `support_manager`, `engineer` | `assign/` فقط `IsSupportManager` | `401` | پیش‌فرض |
| `CRUD/GET` | `/admin/seo/**` | `IsSeoAccess` | `super_admin`, `website_admin`, `content_manager`, `seo_manager` (`analyst` GET) | ندارد | `401` | پیش‌فرض |
| `POST/GET` | `/calculator/**` | `AllowAny` (تاریخچه با فیلتر مالک) | همه | `user=request.user` یا `X-Session-ID` | مجاز (سشن) | پیش‌فرض |

---

## و) راهنمای مدیریت کاربران برای مدیر ارشد (`super_admin`)

1. **ایجاد کاربر جدید:** در مسیر `/admin/users` فقط توسط `super_admin` انجام می‌شود (`POST /api/v1/admin/users/`).
2. **تخصیص و تغییر نقش:** از طریق `PATCH /api/v1/admin/users/{id}/change-role/` یا ویرایش کاربر؛ تغییر نقش در `ActivityLog` با اکشن `update_role` ثبت می‌شود.
3. **غیرفعال‌سازی و حذف کاربر:** حذف کاربر از طریق `delete_user_account_and_anonymize()` اطلاعات هویتی را ناشناس‌سازی می‌کند (`[deleted-user]`).
4. **حفاظت از آخرین `super_admin` فعال:** تابع `check_last_super_admin_violation()` در `transaction.atomic()` مانع تنزل نقش، غیرفعال‌سازی (`is_active=False`) یا حذف آخرین `super_admin` فعال می‌شود.
5. **تغییر رمز عبور و ابطال توکن‌ها (Token Revocation):** تغییر رمز عبور در `/dashboard/profile` (`POST /api/v1/auth/password-change/`) باعث افزایش `token_version` کاربر شده و تمام کوکی‌ها و توکن‌های JWT قبلی را فوراً باطل می‌کند.

---

## ز) سناریوهای عملی نقش‌ها

- **سناریو ۱ (`engineer`):** ورود ← هدایت خودکار به `/admin` ← ورود به `/admin/zones` ← اصلاح مقدار PSH یک شهر ← بررسی روندها در `/admin/analytics`.
- **سناریو ۲ (`product_manager`):** ورود ← ورود به `/admin/appliances` ← افزودن واریانت جدید یخچال ← ورود به `/admin/panels` ← تنظیم پنل پیش‌فرض. (در صورت تلاش برای ورود به `/admin/zones` با خطای عدم دسترسی روبه‌رو می‌شود.)
- **سناریو ۳ (`support_manager`):** ورود ← مشاهده تیکت جدید در `/admin/inquiries` ← ارجاع استعلام به مهندس فنی ← بروزرسانی وضعیت به در حال پیگیری.
- **سناریو ۴ (`analyst`):** ورود ← مشاهده آمار در `/admin/analytics` و دانلود فایل Excel ← بررسی رخدادها در `/admin/activity-log` بدون امکان تغییر هیچ داده‌ای.

---

## ح) راهنمای تست و امنیت RBAC

1. **تست‌های خودکار بک‌اند:** فایل‌های `test_phase12_27_rbac.py`, `test_phase12_28_rbac_comprehensive.py`, `test_phase12_35_functional_security_audit.py`, `test_phase12_37_security_rbac_remediation.py`, `test_phase18_4_2_2_2_auth_hardening.py`, `test_phase19_analytics.py`, `test_phase20_4_catalog_admin.py` در `pytest` این قوانین را به‌طور کامل پوشش می‌دهند.
2. **تست دسترسی مستقیم API:** فراخوانی مسیرهای ادمین با کوکی `customer` باید همیشه `403` و بدون کوکی باید `401` برگرداند.
3. **تست آخرین Super Admin:** تلاش برای حذف یا تغییر نقش آخرین `super_admin` باید `400 Bad Request` برگرداند.

---

## ط) تاریخچه تغییرات کلیدی Role و Permission

- **فاز ۱۲.۲۷ تا ۱۲.۳۷:** استقرار RBAC ۹ نقشه، `IsActivityLogViewer`، حفاظت آخرین `super_admin` و رفع نشت پیش‌نویس مقالات/خدمات/پروژه‌ها.
- **فاز ۱۸.۴:** سخت‌سازی احراز هویت، `token_version` برای ابطال توکن پس از تغییر رمز عبور، و ایزوله‌سازی سشن مهمان در ماشین‌حساب.
- **فاز ۱۹ و ۲۰:** افزودن `IsAnalyticsViewer` برای داشبورد BI و کلاس‌های `IsCalculatorAdmin` / `IsCalculatorCatalogAdmin` برای مدیریت شهرها، زون‌های PSH، لوازم، پنل‌ها و دستاوردها.
- **فاز ۲۳.۲ و ۲۳.۳:** حذف لینک تکراری `/admin/analytics` در سایدبار، اصلاح لینک پروفایل هدر برای کل ۸ نقش پرسنلی، و بازسازی کامل این مستند منطبق بر کد واقعی.
