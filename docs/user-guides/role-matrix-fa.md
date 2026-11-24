# ماتریس جامع نقش‌ها و سطوح دسترسی سامانه ابر انرژی (AbrEnergy)

> [!IMPORTANT]
> این سند بر اساس بازرسی مستقیم کد منبع بک‌اند ([permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py)، [choices.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/choices.py)، [api_v1.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/api_v1.py)) و فرانت‌اند ([admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts)، [navigation.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/config/navigation.ts)) تدوین شده است.

---

## ۱. کشف نقش‌های واقعی سامانه (Role Discovery)

در مدل کاربر بک‌اند (`AbrEnergy/apps/users/choices.py` — کلاس `UserRole`) دقیقاً **۹ نقش ثبت‌شده** تعریف شده است. علاوه بر این ۹ نقش، وضعیت **بازدیدکننده مهمان (Anonymous)** نیز برای مسیرهای عمومی وجود دارد.

> [!NOTE]
> **تطبیق با گزارش‌های پیشین:** نقش فرضی `corporate_customer` در هیچ‌کجا از کد منبع بک‌اند یا فرانت‌اند تعریف نشده است و تنها نقش مشتری در سیستم `customer` است.

| ردیف | شناسه فنی (`UserRole`) | عنوان فارسی | عنوان انگلیسی | پوسته ورود پیش‌فرض (Landing Shell) |
|:---:|---|---|---|:---:|
| ۰ | *(احراز هویت‌نشده)* | بازدیدکننده مهمان | Anonymous Visitor | صفحات عمومی (`/fa/...`) |
| ۱ | `super_admin` | مدیر ارشد سیستم | Super Admin | پنل مدیریت (`/fa/admin`) |
| ۲ | `website_admin` | مدیر وب‌سایت | Website Admin | پنل مدیریت (`/fa/admin`) |
| ۳ | `content_manager` | مدیر محتوا | Content Manager | پنل مدیریت (`/fa/admin`) |
| ۴ | `product_manager` | مدیر محصولات | Product Manager | پنل مدیریت (`/fa/admin`) |
| ۵ | `support_manager` | مدیر پشتیبانی و ارتباطات | Support Manager | پنل مدیریت (`/fa/admin`) |
| ۶ | `seo_manager` | مدیر سئو و بازاریابی | SEO Manager | پنل مدیریت (`/fa/admin`) |
| ۷ | `engineer` | مهندس فنی | Engineer | پنل مدیریت (`/fa/admin`) |
| ۸ | `analyst` | تحلیل‌گر داده (فقط‌خواندنی) | Analyst (Read-Only) | پنل مدیریت (`/fa/admin`) |
| ۹ | `customer` | مشتری / کاربر ثبت‌نامی | Customer | پورتال کاربری (`/fa/dashboard`) |

---

## ۲. خلاصه مسئولیت‌ها، کاربران هدف و وابستگی‌های هر نقش

| نقش | هدف و مسئولیت اصلی | کاربران هدف | محدودیت عملیاتی کلیدی | وابستگی به سایر نقش‌ها |
|---|---|---|---|---|
| `super_admin` | حاکمیت کامل سامانه، مدیریت کاربران/نقش‌ها، تنظیمات کلان و برندینگ | مدیرعامل فنی / مدیر کل سیستم | محافظت از آخرین سوپرادمین فعال (حذف/تنزل ناممکن) | بدون وابستگی |
| `website_admin` | مدیریت عملیاتی روزانه محتوا، محصولات، گالری، تیکت‌ها و گزارش‌ها | مدیر عملیات سایت | عدم دسترسی به کاربران، تنظیمات سایت و آمار `dashboard/stats` | نیازمند `super_admin` برای ساخت کاربر و تنظیمات سایت |
| `content_manager` | تولید و انتشار مقالات، خدمات، پروژه‌ها، استودیو صفحه اصلی، محصولات و رسانه | تیم تولید محتوا و تحریریه | عدم دسترسی نوشتاری به دسته‌بندی مقاله/خدمت، تگ‌ها و گالری؛ عدم دسترسی به حذف رسانه | نیازمند `website_admin`/`super_admin` برای حذف رسانه و مدیریت گالری/تگ‌ها |
| `product_manager` | مدیریت کامل کاتالوگ محصولات، دسته‌بندی‌ها، مشخصات فنی و مستندات PDF | مدیر محصول / تیم فنی بازرگانی | عدم دسترسی نوشتاری به مقالات، خدمات، پروژه‌ها و `media/upload/` مستقل | نیازمند `content_manager`/`website_admin` برای رسانه عمومی و محتوای متنی |
| `support_manager` | پیگیری درخواست‌های تماس، استعلام‌های پروژه، تغییر وضعیت و ارجاع کار | تیم فروش، پشتیبانی و CRM | عدم دسترسی به ویرایش محصولات، محتوا، سئو و کاربران | ارجاع استعلام‌های فنی به `engineer` |
| `seo_manager` | پایش سلامت سئو/GEO، مدیریت کلمات کلیدی و خروجی CSV | متخصص سئو و بازاریابی دیجیتال | عدم دسترسی نوشتاری در استودیو صفحه اصلی، مقالات و محصولات | همکاری با `content_manager` و `product_manager` برای تکمیل متادیتای محتوا |
| `engineer` | بررسی و به‌روزرسانی وضعیت/یادداشت استعلام‌های پروژه و استفاده از ماشین‌حساب | مهندس طراح سیستم‌های خورشیدی | عدم امکان ارجاع استعلام (`assign_inquiry`)؛ عدم دسترسی به محصولات/محتوا | دریافت استعلام‌های ارجاع‌شده از `support_manager` |
| `analyst` | مشاهده فقط‌خواندنی لاگ فعالیت‌ها (`activity-log`) و داشبورد سئو (`GET`) | تحلیل‌گر داده / ناظر کیفیت | فاقد هرگونه مجوز نوشتن (`POST/PUT/PATCH/DELETE` -> `403`) | نیازمند `super_admin` یا سایر مدیران برای اقدام |
| `customer` | استفاده از امکانات عمومی، مدیریت پروفایل، مشاهده اعلان‌ها و سوابق محاسبات خود | مشتریان و کاربران ثبت‌نامی | بدون دسترسی به `/admin` (`403` در API و ریدایرکت به `/dashboard`) | دریافت پاسخ تیکت/استعلام از تیم پشتیبانی |

---

## ۳. ماتریس مقایسه قابلیت‌ها و مجوزهای واقعی بک‌اند

راهنمای نمادها:
- **C**: ایجاد (Create / `POST`) | **R**: خواندن (Read / `GET`) | **U**: ویرایش (Update / `PUT`/`PATCH`) | **D**: حذف (Delete / `DELETE`) | **P**: انتشار/آرشیو (Publish/Archive) | **—**: مسدود (`401` بدون ورود / `403` پس از ورود)

| ماژول / منبع | اندپوینت بک‌اند | کلاس مجوز واقعی | `super_admin` | `website_admin` | `content_manager` | `product_manager` | `support_manager` | `seo_manager` | `engineer` | `analyst` | `customer` | مهمان |
|---|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **ثبت‌نام / ورود** | `/api/v1/auth/register/`, `/login/` | `AllowAny` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **پروفایل شخصی** | `/api/v1/users/me/` | `IsAuthenticated` (مالک) | RU | RU | RU | RU | RU | RU | RU | RU | RU | ❌ 401 |
| **مدیریت کاربران** | `/api/v1/admin/users/**` | `IsSuperAdmin` | CRUD | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **تنظیمات کلان سایت** | `/api/v1/admin/site-config/` | `IsSuperAdmin` | RU | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **آمار کلان داشبورد** | `/api/v1/admin/dashboard/stats/` | `IsSuperAdmin` | R | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **داشبورد نمای کلی** | `/api/v1/admin/dashboard/overview/` | `IsContentManager \| IsSupportManager` | R | R | R | ❌ 403 | R | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **لاگ فعالیت‌ها** | `/api/v1/admin/activity-log/` | `IsActivityLogViewer` | R | R | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | R | ❌ 403 | ❌ 401 |
| **محصولات و دسته‌بندی محصول** | `/api/v1/admin/products/**`, `/admin/product-categories/**` | `IsProductManager` | CRUD+P | CRUD+P | CRUD+P | CRUD+P | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **مقالات (ادمین و انتشار)** | `/api/v1/admin/articles/**` | `GET`: `AllowAny` / Write: `IsContentManager` | CRUD+P | CRUD+P | CRUD+P | R* | R* | R* | R* | R* | R* | R (منتشر) |
| **خدمات (ادمین)** | `/api/v1/admin/services/**` | `GET`: `AllowAny` / Write: `IsContentManager` | CRUD | CRUD | CRUD | R* | R* | R* | R* | R* | R* | R (فعال) |
| **پروژه‌ها (ادمین)** | `/api/v1/admin/projects/**` | `GET`: `AllowAny` / Write: `IsContentManager` | CRUD | CRUD | CRUD | R* | R* | R* | R* | R* | R* | R* |
| **دسته‌بندی مقاله/خدمت و تگ** | `/api/v1/categories/`, `/service-categories/`, `/tags/` | `GET`: `AllowAny` / Write: `IsAdminUser` | CRUD | CRUD | R | R | R | R | R | R | R | R |
| **گالری (ادمین و دسته‌ها)** | `/api/v1/admin/gallery/**` | `IsAdminUser` (دسته‌ها `GET`: `AllowAny`) | CRUD | CRUD | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **استودیو صفحه اصلی و پیش‌نمایش** | `/api/v1/admin/homepage/**` | `IsContentManager` | RU+Token | RU+Token | RU+Token | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **کتابخانه رسانه (آپلود/لیست)** | `/api/v1/media/`, `/media/upload/` | `IsContentManager` | CR | CR | CR | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **حذف و پاکسازی رسانه** | `DELETE /api/v1/media/{id}/`, `/media/cleanup/` | `IsAdminUser` | D | D | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **درخواست‌های تماس** | `/api/v1/admin/contact-requests/**` | `IsSupportManager` | RU+Assign | RU+Assign | ❌ 403 | ❌ 403 | RU+Assign | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **استعلام‌های پروژه (مشاهده/پاسخ)** | `/api/v1/admin/project-inquiries/` | `IsSupportManager \| IsEngineer` | RU | RU | ❌ 403 | ❌ 403 | RU | ❌ 403 | RU | ❌ 403 | ❌ 403 | ❌ 401 |
| **ارجاع استعلام پروژه** | `PATCH /api/v1/admin/project-inquiries/{id}/assign/` | `IsSupportManager` | U | U | ❌ 403 | ❌ 403 | U | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **داشبورد و کلمات کلیدی سئو** | `/api/v1/admin/seo/**` | `IsSeoAccess` | CRUD+Exp | CRUD+Exp | CRUD+Exp | ❌ 403 | ❌ 403 | CRUD+Exp | ❌ 403 | R+Exp | ❌ 403 | ❌ 401 |
| **ماشین‌حساب (اجرای محاسبه)** | `POST /api/v1/calculator/off-grid/` | `AllowAny` | C | C | C | C | C | C | C | C | C | C |
| **سوابق محاسبات (ادمین)** | `/api/v1/admin/calculator/history/` | `IsAdminUser` | R (همه) | R (همه) | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **سوابق محاسبات (کاربر)** | `/api/v1/calculator/history/` | فیلتر `user` یا `X-Session-ID` | R (خود) | R (خود) | R (خود) | R (خود) | R (خود) | R (خود) | R (خود) | R (خود) | R (خود) | R (سشن) |
| **اعلان‌های شخصی** | `/api/v1/notifications/**` | `IsAuthenticated` (`recipient=user`) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | RUD (خود) | ❌ 401 |

> [!WARNING]
> **علامت `R*` در ردیف‌های مقالات، خدمات و پروژه‌ها:** در فایل‌های `article.py`، `service.py` و `project.py` متد `get_permissions()` برای `GET` مقدار `AllowAny()` برمی‌گرداند و فیلتر `status` فقط زمانی اعمال می‌شود که کاربر وارد نشده باشد (`not request.user.is_authenticated`). در نتیجه هر کاربر احرازهویت‌شده (حتی `customer`) در صورت فراخوانی مستقیم `GET /api/v1/articles/` یا `GET /api/v1/admin/articles/` می‌تواند پیش‌نویس‌ها (`draft`) را مشاهده کند.

---

## ۴. ناهمخوانی‌های کشف‌شده بین فرانت‌اند و بک‌اند (Discrepancy Audit)

در ممیزی تطبیقی بین لایه رابط کاربری (`abr-energy-frontend`) و لایه مجوزهای سرور (`AbrEnergy`) موارد زیر شناسایی شد که مستندسازی دقیق آن‌ها ضروری است:

| شناسه | محل مشاهده | رفتار فرانت‌اند (UI) | رفتار واقعی بک‌اند (API) | طبقه‌بندی | توصیه اصلاحی |
|:---:|---|---|---|---|---|
| **DISC-01** | منوی کناری ادمین (`navigation.ts`) | بیشتر لینک‌های سایدبار فاقد فیلتر `roles` هستند و برای همه ۸ نقش پرسنلی نمایش داده می‌شوند. | درخواست‌ها با `403 Forbidden` مسدود می‌شوند (به جز `GET` مقالات/خدمات/پروژه‌ها). | طراحی ناقص UX (نه باگ امنیتی بحرانی) | افزودن آرایه `roles` متناظر با بک‌اند به تمام آیتم‌های `adminNavSections`. |
| **DISC-02** | استودیو صفحه اصلی (`admin/content/homepage/page.tsx`) | تابع `canManageHomepage` به `seo_manager` اجازه ویرایش UI می‌دهد. | `HomepageAdminView` فقط `IsContentManager` دارد و `seo_manager` خطای `403` می‌گیرد. | ناهماهنگی گارد UI/API | حذف `seo_manager` از `CONTENT_MANAGER_ROLES` یا افزودن آن در بک‌اند بر اساس تصمیم محصول. |
| **DISC-03** | اقدامات سریع داشبورد ادمین (`admin/page.tsx`) | متغیر `canWriteContent` به `canManageProductCategories` متصل شده که شامل `product_manager` است. | `product_manager` اجازه ایجاد مقاله/خدمت/پروژه ندارد (`403`). | باگ جزئی در UI | جداسازی گارد دکمه‌های نوشتن محتوا از گارد محصولات. |
| **DISC-04** | اندپوینت‌های `GET` مقالات، خدمات و پروژه‌ها | صفحات ادمین برای کاربران عادی قابل ورود نیستند. | `GET /api/v1/admin/articles/` و مسیرهای عمومی با توکن هر کاربر احرازهویت‌شده رکوردهای `draft`/`inactive` را برمی‌گردانند. | **نقص امنیتی متوسط (نشت پیش‌نویس)** | محدود کردن فیلتر وضعیت به نقش‌های دارای مجوز `IsContentManager` در `get_queryset()`. |
| **DISC-05** | دسته‌بندی مقاله/خدمت، تگ‌ها و گالری | در سایدبار برای `content_manager` نمایش داده می‌شوند. | متدهای نوشتاری با `IsAdminUser` قفل شده‌اند و `content_manager` خطای `403` می‌گیرد. | ناهماهنگی نقش عملیاتی | تصمیم‌گیری مدیر محصول برای اعطای دسترسی `IsContentManager` یا پنهان کردن منو. |
| **DISC-06** | محاسبه‌گر سوابق (`CalculationHistoryView`) | فقط در داشبورد کاربر احرازهویت‌شده نمایش داده می‌شود. | فاقد `permission_classes` صریح است؛ بدون ورود از روی هدر `X-Session-ID` کوئری می‌گیرد. | طراحی عمدی با ریسک پایین | حفظ در صورت نیاز به سشن مهمان یا محدودسازی به `IsAuthenticated` با `UUID` تصادفی. |
