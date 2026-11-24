# معماری و مدل داده‌های فاز ۱۴ (Phase 14 Data Models)
**برند:** AbarEnergy  
**محیط اجرا:** جنگو ۵.۲ / پایتون ۳.۱۴ / پستگرس‌کیواِل (PostgreSQL)

---

## ۱. نمای کلی معماری داده

در فاز ۱۴، پایگاه داده ماژول `calculator` به یک ساختار رابطه‌ای ساخت‌یافته و پویا برای کاتالوگ مصرف‌کننده‌های الکتریکی و دیتابیس جغرافیایی تابش خورشیدی (PSH) ارتقا یافت. تمام مدل‌ها با رعایت اصول نرمال‌سازی داده‌ها، شاخص‌گذاری مناسب (Indexing)، کلیدهای خارجی و قوانین یکپارچگی داده‌ها (Data Integrity) طراحی شده‌اند.

```mermaid
erDiagram
    ApplianceCategory ||--o{ Appliance : "دسته اصلی"
    Appliance ||--o{ ApplianceVariant : "گونه‌ها و مدل‌ها"
    Province ||--o{ City : "استان و شهرها"
    SolarZone ||--o{ City : "زون تابش (اختیاری)"

    ApplianceCategory {
        uuid id PK
        string name
        string name_en
        string slug UK
        string icon
        string image
        int display_order
        bool is_active
        datetime created_at
        datetime updated_at
    }

    Appliance {
        uuid id PK
        uuid category_id FK
        string subcategory
        string name
        string name_en
        text description
        string image
        decimal default_power_w
        decimal default_daily_hours
        decimal min_daily_hours
        decimal max_daily_hours
        string model_or_variant
        bool is_active
        int display_order
        datetime created_at
        datetime updated_at
    }

    ApplianceVariant {
        uuid id PK
        uuid appliance_id FK
        string name
        string name_en
        string model_identifier
        decimal power_w
        decimal default_daily_hours
        decimal min_daily_hours
        decimal max_daily_hours
        string image
        bool is_active
        int display_order
        datetime created_at
        datetime updated_at
    }

    Province {
        uuid id PK
        string name UK
        string name_en
        string slug UK
        int display_order
        bool is_active
        datetime created_at
        datetime updated_at
    }

    SolarZone {
        uuid id PK
        string code UK
        string name
        string display_name
        decimal psh_value
        string color
        decimal min_psh
        decimal max_psh
        text source_info
        bool is_active
        int display_order
        datetime created_at
        datetime updated_at
    }

    City {
        uuid id PK
        uuid province_id FK
        uuid zone_id FK
        string name
        string name_en
        string slug UK
        decimal psh
        decimal average_temperature
        int optimum_tilt
        decimal latitude
        decimal longitude
        text source_reference
        bool is_active
        int display_order
        datetime created_at
        datetime updated_at
    }
```

---

## ۲. مشخصات فیلدهای کاتالوگ مصرف‌کننده‌ها

### ۲.۱. دسته‌بندی تجهیزات (`ApplianceCategory`)
| فیلد | نوع داده | مشخصات / محدودیت | توضیحات |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Primary Key, default=uuid4 | شناسه یکتای دسته |
| `name` | CharField(150) | Not null | نام فارسی دسته (مانند روشنایی، سرمایشی) |
| `name_en` | CharField(150) | Blank=True | نام انگلیسی دسته |
| `slug` | SlugField(150) | Unique=True | شناسه یکتای URL-friendly |
| `icon` | CharField(80) | Blank=True | شناسه آیکون نمایشی (Lucide icon identifier) |
| `image` | ImageField | Upload to: `calculator/categories/` | تصویر دسته‌بندی |
| `display_order` | IntegerField | Default=0, db_index=True | ترتیب چینش در فهرست‌ها |
| `is_active` | BooleanField | Default=True, db_index=True | وضعیت فعال/غیرفعال بودن |
| `created_at` / `updated_at` | DateTimeField | auto_now_add / auto_now | زمان‌بندی ایجاد و ویرایش |

### ۲.۲. مصرف‌کننده پایه (`Appliance`)
| فیلد | نوع داده | مشخصات / محدودیت | توضیحات |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Primary Key, default=uuid4 | شناسه یکتای دستگاه |
| `category` | ForeignKey | Nullable, on_delete=SET_NULL | ارتباط با دسته اصلی |
| `subcategory` | CharField(120) | Blank=True | زیرشاخه فرعی (اختیاری) |
| `name` | CharField(200) | Not null | نام فارسی دستگاه (مانند لامپ روشنایی، کولر گازی) |
| `name_en` | CharField(200) | Blank=True | نام انگلیسی |
| `description` | TextField | Blank=True | توضیحات فنی و کارکرد |
| `image` | ImageField | Upload to: `calculator/appliances/` | تصویر دستگاه برای استفاده در کاتالوگ و شماتیک آینده |
| `default_power_w` | DecimalField(8,2) | Nullable, min=0.01 W | توان مصرفی اسمی پیش‌فرض به وات |
| `default_daily_hours` | DecimalField(4,2) | Nullable, 0.01 <= h <= 24 | ساعات کارکرد روزانه پیش‌فرض |
| `min_daily_hours` | DecimalField(4,2) | Nullable, 0.00 <= h <= 24 | حداقل ساعت مجاز کارکرد |
| `max_daily_hours` | DecimalField(4,2) | Nullable, 0.00 <= h <= 24 | حداکثر ساعت مجاز کارکرد |
| `model_or_variant` | CharField(150) | Blank=True | شناسه مدل یا کد مشخصه دستگاه |
| `is_active` | BooleanField | Default=True, db_index=True | وضعیت نمایش و دسترسی |
| `display_order` | IntegerField | Default=0, db_index=True | ترتیب نمایش در فهرست |

#### قوانین جامعیت داده‌ها در مدل `Appliance`:
* **نشانگر تکمیلی (`is_complete`):** در صورتی که دستگاه دارای توان (`default_power_w`) و ساعت (`default_daily_hours`) معتبر باشد یا دارای حداقل یک گونه فعال دارای مقادیر معتبر باشد، مقدار `True` و در غیر این صورت `False` است.
* **عدم ابداع مقادیر:** در صورت نبود مقادیر پیش‌فرض، فیلدها `null` ذخیره شده و دستگاه با نشانگر هشدار «ناقص» به مدیر سیستم نمایش داده می‌شود.

### ۲.۳. گونه‌های مصرف‌کننده (`ApplianceVariant`)
| فیلد | نوع داده | مشخصات / محدودیت | توضیحات |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Primary Key, default=uuid4 | شناسه یکتای گونه |
| `appliance` | ForeignKey | on_delete=CASCADE, related_name='variants' | والد اصلی دستگاه |
| `name` | CharField(200) | Not null | نام گونه (مانند لامپ ۴۰ وات، اسپلیت ۱۲۰۰۰) |
| `name_en` | CharField(200) | Blank=True | نام انگلیسی |
| `model_identifier` | CharField(100) | Blank=True | شناسه مدل یا شماره فنی کارخانه |
| `power_w` | DecimalField(8,2) | Nullable | توان مصرفی گونه به وات |
| `default_daily_hours` | DecimalField(4,2) | Nullable | ساعت مصرف پیش‌فرض گونه |
| `min_daily_hours` / `max_daily_hours` | DecimalField(4,2) | Nullable | محدوده ساعت کارکرد |
| `image` | ImageField | Upload to: `calculator/variants/` | تصویر اختصاصی گونه (اختیاری) |
| `is_active` | BooleanField | Default=True | وضعیت فعال/غیرفعال |
| `display_order` | IntegerField | Default=0 | ترتیب نمایش میان گونه‌ها |

---

## ۳. مشخصات فیلدهای سامانه PSH و زون‌بندی جغرافیایی

### ۳.۱. استان‌ها (`Province`)
* پشتیبانی از ۳۱ استان رسمی ایران با کد یکتای اسلاگ انگلیسی، نام رسمی فارسی و شمارش خودکار شهرهای زیرمجموعه.

### ۳.۲. زون‌های تابش خورشیدی (`SolarZone`)
| فیلد | نوع داده | مشخصات | توضیحات |
| :--- | :--- | :--- | :--- |
| `code` | CharField(50) | Unique=True | کد یکتای سیستمی زون (مانند `zone_1`, `zone_2`) |
| `name` | CharField(100) | Not null | نام زون |
| `display_name` | CharField(150) | Blank=True | نام نمایشی همراه با برچسب اقلیمی |
| `psh_value` | DecimalField(4,2) | Not null | مقدار نماینده PSH زون بر حسب ساعت تابش اوج در روز |
| `color` | CharField(20) | Hex Color (default: `#3B82F6`) | رنگ شناسایی جهت تمایز در نقشه‌ها و برچسب‌های UI |
| `min_psh` / `max_psh` | DecimalField(4,2) | Nullable | بازه PSH معرف زون جهت تطبیق هوشمند |
| `source_info` | TextField | Blank=True | مستندات و رفرنس زون (ارائه شده در اسناد دستی یا استانداردهای کارفرما) |

### ۳.۳. شهرهای ایران (`City`)
| فیلد | نوع داده | مشخصات | توضیحات |
| :--- | :--- | :--- | :--- |
| `id` | UUID | Primary Key | شناسه یکتای شهر |
| `province` | ForeignKey | on_delete=CASCADE | استان مربوطه |
| `zone` | ForeignKey | Nullable, on_delete=SET_NULL | زون تابش خورشیدی تخصیص یافته |
| `name` | CharField(150) | db_index=True | نام شهر (مطابق فایل رسمی مرجع) |
| `name_en` | CharField(150) | Blank=True | نام انگلیسی |
| `slug` | SlugField(180) | Unique=True | شناسه یکتا |
| `psh` | DecimalField(5,2) | Not null, min=0.01 | مقدار PSH مستند شهر از فایل `Iran-Cities - PSH.xlsx` |
| `average_temperature` | DecimalField(5,2) | Nullable | میانگین دمای سالانه بر حسب درجه سانتیگراد (°C) |
| `optimum_tilt` | IntegerField | Nullable | زاویه شیب بهینه نصب پنل خورشیدی (درجه) |
| `latitude` / `longitude` | DecimalField(9,6) | Nullable | مختصات دقیق جغرافیایی جهت ماژول‌های نقشه آینده |
| `source_reference` | CharField(255) | Default='Iran-Cities - PSH.xlsx' | منبع موثق استخراج رکورد |

---

## ۴. کنترل دسترسی و سطوح امنیتی (RBAC)
دسترسی به بخش مدیریت کاتالوگ و زون‌بندی بر اساس سامانه RBAC شرکت **AbarEnergy** تنظیم شده است:
* `super_admin`: دسترسی کامل CRUD، تغییر وضعیت‌ها و فراخوانی سرویس ایمپورت اکسل.
* `admin` / `content_manager`: دسترسی کامل مدیریتی به کاتالوگ مصرف‌کننده‌ها و زون‌بندی.
* `analyst` / `viewer`: دسترسی فقط خواندنی (Read-only) به داده‌ها.
* `customer` / `anonymous`: عدم دسترسی به پنل ادمین و متدهای ناامن؛ دسترسی فقط به اندپوینت‌های کاتالوگ عمومی (`/calculator/catalog/appliances/`, `/calculator/catalog/provinces/`, `/calculator/catalog/cities/`).
