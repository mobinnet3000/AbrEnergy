# راهنمای جامع مدیریت و عملیات سامانه ابر انرژی (Admin & Operational Guide)

> [!IMPORTANT]
> این سند ویژه نقش‌های مدیریتی و عملیاتی (`super_admin`، `website_admin`، `content_manager`، `product_manager`، `support_manager`، `seo_manager`، `engineer`، `analyst`) تدوین شده و نحوه مدیریت ماژول‌ها و تحویل کار (Handoff) بین نقش‌ها را بر اساس مجوزهای واقعی بک‌اند شرح می‌دهد.

---

## ۱. نقشه تحویل کار میان نقش‌های مدیریتی (Cross-Role Handoffs)

```mermaid
flowchart LR
    SA["super_admin (کاربران و تنظیمات)"] --> WA["website_admin (عملیات روزانه)"]
    WA --> CM["content_manager (محتوا و استودیو)"]
    WA --> PM["product_manager (محصولات و اسناد)"]
    CM --> SEO["seo_manager (کلمات کلیدی و سئو)"]
    PM --> SEO
    SM["support_manager (تماس و استعلام)"] -->|ارجاع فنی| ENG["engineer (طراحی فنی)"]
    ENG -->|ثبت نتیجه quoted| SM
    AN["analyst (ممیزی فقط‌خواندنی)"] -.->|گزارش تخلف/افت سئو| WA
```

---

## ۲. مدیریت کاربران، نقش‌ها و دسترسی‌ها

- **مسئول انحصاری:** `super_admin` (`IsSuperAdmin`)
- **مسیر:** `/fa/admin/users` ← APIهای `/api/v1/admin/users/` و `/api/v1/admin/users/{pk}/change-role/`
- **فرآیند استاندارد:**
  1. تعریف حساب کاربری جدید با ایمیل یکتا، رمز عبور و یکی از ۹ نقش `UserRole`.
  2. استفاده از فیلترهای نقش (`role`) و وضعیت (`is_active`) برای بازبینی پرسنل.
  3. **قاعده حفاظتی آخرین سوپرادمین:** سیستم در داخل تراکنش دیتابیس (`select_for_update`) اجازه نمی‌دهد آخرین حساب فعال `super_admin` حذف، غیرفعال یا تنزل نقش یابد.

---

## ۳. مدیریت کاتالوگ محصولات و دسته‌بندی‌ها

- **نقش‌های مجاز:** `super_admin`، `website_admin`، `content_manager`، `product_manager` (`IsProductManager`)
- **مسیر:** `/fa/admin/products` و `/fa/admin/products/categories`
- **اجزای محصول:**
  - مشخصات پایه (`sku` یکتا، `category`، `status`: `draft`/`published`/`archived`، `visibility`: `public`/`hidden`، `is_featured`، `is_active`).
  - شرط نمایش عمومی محصول: `status == "published"` و `visibility == "public"` و `is_active == True`.
  - ترجمه‌ها (`fa`, `ar`, `en`) با پاکسازی HTML توسط `bleach` و ثبت خودکار تاریخچه تغییر اسلاگ (`SlugHistory` -> ریدایرکت ۳۰۸).
  - قیمت‌گذاری (`ProductPrice` با حالت‌های `contact`، `regular`، `discounted`، `hidden`).
  - تصاویر (`ProductImage` با محدودیت یک تصویر `is_cover=True` یکتا) و اسناد PDF (`ProductDocument` متصل به `/fa/downloads`).
  - قابلیت **تکثیر (Duplicate)** برای ساخت سریع پیش‌نویس از محصولات مشابه.
- **نکته Handoff رسانه‌ای:** اگر `product_manager` نیاز به انتخاب فایل از کتابخانه اشتراکی رسانه داشته باشد، چون `/api/v1/media/` با `IsContentManager` قفل شده، باید از آپلود مستقیم داخل فرم محصول استفاده کند یا از `content_manager` بخواهد فایل را در رسانه بارگذاری کند.

---

## ۴. مدیریت محتوا: مقالات، خدمات، پروژه‌ها، گالری و تگ‌ها

| ماژول | مسیر | ایجاد/ویرایش/حذف | نکات و تحویل کار |
|---|---|---|---|
| **مقالات** | `/fa/admin/articles` | `super_admin`, `website_admin`, `content_manager` | وضعیت‌ها: `draft`, `published`, `scheduled`. اکشن‌های اختصاصی `/publish/` و `/archive/`. |
| **خدمات** | `/fa/admin/services` | `super_admin`, `website_admin`, `content_manager` | وضعیت‌ها: `active`, `inactive`. دارای فهرست JSON ویژگی‌ها و ترتیب (`order`). |
| **پروژه‌ها** | `/fa/admin/projects` | `super_admin`, `website_admin`, `content_manager` | وضعیت‌ها: `planning`, `in_progress`, `completed`, `on_hold`, `cancelled`. انواع: `on_grid`, `off_grid`, `hybrid`, `large_scale`. |
| **استودیو صفحه اصلی** | `/fa/admin/content/homepage` | `super_admin`, `website_admin`, `content_manager` | مدیریت ۸ بخش استاندارد، دکمه‌های CTA، پیوندهای ویژه، تصاویر شناور و صدور توکن پیش‌نمایش موقت. |
| **دسته‌بندی مقاله/خدمت، تگ و گالری** | `/admin/categories`, `/tags`, `/gallery` | **فقط** `super_admin` و `website_admin` (`IsAdminUser`) | `content_manager` برای ساخت تگ، دسته‌بندی مقاله/خدمت یا افزودن تصویر گالری باید به `website_admin` درخواست دهد. |
| **کتابخانه رسانه** | `/fa/admin/media` | آپلود/لیست: `IsContentManager` / **حذف: `IsAdminUser`** | پسوندهای مجاز: `jpg, jpeg, png, webp, pdf`. حذف و پاکسازی فایل‌های موقت (`/media/cleanup/`) فقط توسط ادمین. |

---

## ۵. مدیریت درخواست‌های تماس و استعلام‌های پروژه

1. **پیام‌های تماس (`/fa/admin/contacts`):**
   - قابل مدیریت توسط `support_manager`، `website_admin` و `super_admin`.
   - وضعیت‌ها: `pending` → `in_review` → `completed` یا `rejected`.
   - قابلیت ثبت یادداشت ادمین (`admin_note`) و ارجاع به کارشناس (`PATCH .../assign/`).
2. **استعلام‌های پروژه (`/fa/admin/inquiries`):**
   - قابل مشاهده و ویرایش وضعیت/یادداشت توسط `support_manager`، `engineer`، `website_admin` و `super_admin`.
   - **تحویل کار (Handoff):** `support_manager` استعلام `new` را بررسی اولیه کرده، با مشتری تماس می‌گیرد (`contacted`) و با دستور `assign` آن را به `engineer` می‌سپارد. `engineer` وضعیت را به `in_design` و سپس `quoted` می‌برد و تیم فروش/پشتیبانی پس از توافق با مشتری وضعیت را `accepted` یا `rejected` ثبت می‌کند.

---

## ۶. داشبوردها، گزارش‌گیری، پیکربندی و پایش عملیاتی

- **داشبورد عملیاتی (`/fa/admin`):** تغذیه از `/api/v1/admin/dashboard/overview/` (برای `super_admin`، `website_admin`، `content_manager`، `support_manager`) شامل شمارنده‌های واقعی کیفیت محتوا (محصولات بدون تصویر/PDF/عنوان سئو، مقالات بدون کاور) و توزیع وضعیت‌ها.
- **آمار کلان (`/api/v1/admin/dashboard/stats/`):** فقط `super_admin` (از طریق API).
- **تنظیمات کلان سایت (`/fa/admin/settings`):** فقط `super_admin`. شامل اطلاعات تماس سه‌زبانه، نشانی و کد پستی فوتر، لوگو، فاویکون، شبکه‌های اجتماعی و متادیتای پیش‌فرض سئو.
- **پایش امنیتی و ممیزی (`/fa/admin/activity-log`):** قابل مشاهده توسط `super_admin`، `website_admin` و `analyst`. ثبت خودکار عملیات به همراه IP و User-Agent.
- **پایش سلامت سرویس (`/api/v1/health/`):** اندپوینت عمومی بدون نرخ محدودیت برای بررسی اتصال دیتابیس (`200 ok` یا `503 unavailable`).
