# مستندات جامع گردش‌کارها و فرآیندهای تجاری سامانه ابر انرژی (Workflows)

این سند تمامی گردش‌کارهای پایان‌به‌پایان (End-to-End) پیاده‌سازی‌شده در پلتفرم ابر انرژی را همراه با نقش‌های درگیر، پیش‌شرط‌ها، نمودارهای جریان، انتقال وضعیت‌ها، مجوزهای بک‌اند، سناریوهای شکست و اندپوینت‌های مرتبط شرح می‌دهد.

---

## ۱. گردش‌کار ثبت‌نام، ورود، تمدید نشست و خروج (Auth Lifecycle)

- **هدف تجاری:** احراز هویت امن کاربران عمومی و پرسنل و جداسازی مسیر ورود به پورتال `/dashboard` یا پنل مدیریت `/admin`.
- **نقش‌های درگیر:** بازدیدکننده مهمان، `customer`، و ۸ نقش پرسنلی (درخواست‌های مدیریت حساب فقط توسط `super_admin`).
- **پیش‌شرط:** دسترسی مرورگر به API سرور و فعال بودن حساب (`is_active=True`).

```mermaid
flowchart TD
    A["کاربر در /fa/login یا /fa/register"] --> B{"ثبت‌نام یا ورود؟"}
    B -->|ثبت‌نام| C["POST /api/v1/auth/register/ (نقش پیش‌فرض customer)"]
    B -->|ورود| D["POST /api/v1/auth/login/ (دریافت Access 15m + Refresh 7d)"]
    C --> E["ذخیره JWT در localStorage"]
    D --> E
    E --> F{"بررسی نقش در فرانت‌اند"}
    F -->|customer| G["هدایت به /fa/dashboard"]
    F -->|8 نقش پرسنلی| H["هدایت به /fa/admin"]
    G --> I["درخواست 401 -> POST /api/v1/auth/refresh/"]
    H --> I
    I -->|موفق| J["ادامه نشست با توکن چرخشی جدید"]
    I -->|ناموفق| K["پاکسازی توکن و ریدایرکت به /fa/login"]
    J --> L["خروج: POST /api/v1/auth/logout/ (Blacklist Refresh Token)"]
```

- **سناریوهای شکست:**
  - رمز اشتباه یا کاربر غیرفعال ← `401 Unauthorized`.
  - بیش از ۱۰ تلاش در دقیقه ← `429 Too Many Requests` (`AuthAnonRateThrottle`).
  - فراموشی رمز عبور (`/api/v1/auth/password-reset/`) ← صرفاً ثبت در `ActivityLog` بدون ارسال ایمیل؛ نیازمند مداخله دستی `super_admin`.

---

## ۲. گردش‌کار تولید، بازبینی و انتشار محتوا (مقالات، خدمات، پروژه‌ها و صفحه اصلی)

- **هدف تجاری:** انتشار محتوای فنی تاییدشده و کنترل‌شده در وب‌سایت عمومی.
- **نقش‌های درگیر:** `content_manager`، `website_admin`، `super_admin` (و `seo_manager` به عنوان مشاور سئو).

```mermaid
stateDiagram-v2
    [*] --> Draft: ایجاد مقاله (POST /api/v1/admin/articles/)
    Draft --> Scheduled: تنظیم publish_date آینده
    Draft --> Published: انتشار مستقیم یا POST .../publish/
    Scheduled --> Published: تغییر وضعیت به published
    Published --> Draft: بازگردانی به پیش‌نویس با POST .../archive/
```

- **مراحل و مجوزها:**
  1. آپلود رسانه در `/fa/admin/media` (`POST /api/v1/media/upload/` — `IsContentManager`). تصاویر با Pillow و اسناد PDF با هدر ۵ بایتی `%PDF-` راستی‌آزمایی می‌شوند.
  2. نگارش محتوا در ادیتور غنی (TipTap). هنگام ذخیره، `clean_html()` مبتنی بر `bleach` تگ‌ها و پروتکل‌های خطرناک را حذف می‌کند.
  3. برای صفحه اصلی (`/fa/admin/content/homepage`)، صدور توکن پیش‌نمایش امن از طریق `POST /api/v1/admin/homepage/preview-tokens/` و مشاهده در `/fa/preview/homepage`.
  4. **مسئولیت ادمین (`IsAdminUser`):** ساخت تگ جدید (`/api/v1/tags/`)، دسته‌بندی مقاله/خدمت، گالری تصاویر و حذف فایل‌های رسانه‌ای فقط توسط `website_admin` یا `super_admin` مجاز است.

![استودیو صفحه اصلی در گردش‌کار انتشار](../assets/screenshots/content_manager/homepage/homepage-studio.png)

---

## ۳. گردش‌کار مدیریت کاتالوگ محصولات و مرکز دانلودها

- **هدف تجاری:** ثبت مشخصات دقیق تجهیزات خورشیدی، قیمت‌گذاری و ارائه کاتالوگ‌های PDF معتبر به مشتریان.
- **نقش‌های درگیر:** `product_manager`، `content_manager`، `website_admin`، `super_admin` (`IsProductManager`).

```mermaid
flowchart LR
    A["تعریف دسته‌بندی (/admin/products/categories)"] --> B["ایجاد/تکثیر محصول (status=draft)"]
    B --> C["افزودن ترجمه، قیمت و مشخصات فنی"]
    C --> D["پیوست تصویر کاور (is_cover=True) و سند PDF"]
    D --> E{"بررسی شرایط انتشار"}
    E -->|status=published + visibility=public + is_active=True| F["نمایش در /fa/products و /fa/downloads"]
    E -->|غیراین‌صورت| G["مخفی از دید بازدیدکنندگان عمومی"]
```

- **تغییر اسلاگ و سئو:** هر تغییر اسلاگ در `ProductCategory` یا `ProductTranslation` به صورت خودکار در `SlugHistory` ثبت شده و آدرس‌های قدیمی با ریدایرکت ۳۰۸ (`/api/v1/products/resolve/`) به آدرس جدید هدایت می‌شوند.
- **سناریوهای شکست:**
  - SKU تکراری ← `400 Bad Request`.
  - آپلود PDF غیرمعتبر یا بزرگ‌تر از ۲۵ مگابایت ← `400 Bad Request`.

![فرم ایجاد محصول در کاتالوگ](../assets/screenshots/product_manager/products/product-create.png)

---

## ۴. گردش‌کار مدیریت درخواست‌های تماس و استعلام‌های پروژه (CRM & Engineering Handoff)

- **هدف تجاری:** ثبت درخواست‌های مشتریان از وب‌سایت عمومی، ارجاع مهندسی و پیگیری تا مرحله پذیرش یا رد پیشنهاد.
- **نقش‌های درگیر:** بازدیدکننده/مشتری، `support_manager`، `engineer`، `website_admin`، `super_admin`.

```mermaid
stateDiagram-v2
    [*] --> New: ثبت در POST /api/v1/project-inquiry/ (اعلان به super_admin, website_admin, engineer)
    New --> Contacted: تماس اولیه پشتیبانی (IsSupportManager)
    Contacted --> InDesign: ارجاع به مهندس با PATCH .../assign/
    InDesign --> Quoted: ثبت برآورد و یادداشت فنی توسط engineer
    Quoted --> Accepted: تایید مشتری و ثبت پشتیبانی
    Quoted --> Rejected: عدم تایید یا لغو
```

- **انتقال وضعیت پیام‌های تماس (`ContactRequest`):**
  - `pending` ← `in_review` ← `completed` / `rejected`.
  - ارسال عمومی با `InquiryAnonRateThrottle` (۵ درخواست در دقیقه) محافظت می‌شود.
  - ارجاع (`assign_contact` و `assign_inquiry`) منحصراً توسط `IsSupportManager` (`support_manager`، `website_admin`، `super_admin`) قابل انجام است.

![صف استعلام‌های پروژه](../assets/screenshots/support_manager/inquiries/inquiries-list.png)

---

## ۵. گردش‌کار سئو، آمادگی GEO و ممیزی سیستم

- **هدف تجاری:** حفظ سلامت فنی ایندکسینگ موتورهای جستجو و موتورهای هوش مصنوعی و رصد تغییرات امنیتی.
- **نقش‌های درگیر:** `seo_manager`، `content_manager`، `website_admin`، `super_admin`، `analyst` (فقط‌خواندنی).
- **اندپوینت‌ها:** `/api/v1/admin/seo/overview/`، `/api/v1/admin/seo/keywords/`، `/api/v1/admin/seo/keywords/export/` و `/api/v1/admin/activity-log/`.
- **توضیح فرآیند:**
  1. داشبورد سئو به صورت خودکار امتیاز سلامت را بر اساس تنظیمات سایت و متادیتای مقالات و محصولات محاسبه می‌کند.
  2. `seo_manager` کلمات کلیدی هدف را ثبت و خروجی CSV می‌گیرد.
  3. `analyst`، `website_admin` و `super_admin` لاگ عملیات را در `/fa/admin/activity-log` بازبینی می‌کنند.

---

## ۶. گردش‌کار فعلی ماشین‌حساب خورشیدی (موقت — در انتظار ورودی کارفرما)

> [!WARNING]
> **وضعیت ماژول:** منطق نهایی مهندسی ماشین‌حساب **عمداً به فاز بعد موکول شده** و در انتظار مشخصات رسمی کارفرما (**PENDING CLIENT INPUT**) است.

- **جریان فعلی پیاده‌سازی‌شده:**
  1. کاربر در `/fa/calculator` ورودی‌های `daily_consumption`، `city`، `irradiation`، `battery_type` و `system_type` را ثبت می‌کند (`POST /api/v1/calculator/off-grid/`).
  2. بک‌اند بدون توجه به `system_type` و `city`، صرفاً تابع `calculate_off_grid` را با ضرایب ثابت موقت اجرا و نتیجه را در `CalculationHistory` (متصل به `user` یا `X-Session-ID`) ذخیره می‌کند.
  3. کاربر احرازهویت‌شده نتیجه را در `/fa/dashboard/calculations` مشاهده می‌کند و کاربر دارای مجوز `IsAdminUser` می‌تواند کل تاریخچه را در `GET /api/v1/admin/calculator/history/` بخواند.
  4. برای دریافت مشاوره مهندسی دقیق، کاربر از دکمه «درخواست مشاوره» به `/fa/contact` هدایت می‌شود.
