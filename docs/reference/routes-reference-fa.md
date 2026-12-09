# مرجع کامل مسیرهای رابط کاربری (Frontend Routes Reference)

مبنای استخراج: فایل‌های `page.tsx` در `abr-energy-frontend/src/app/[locale]/` و `src/i18n/config.ts`.
تمام مسیرها دارای پیشوند اجباری زبان `[locale]` شامل `fa` (پیش‌فرض، RTL)، `ar` (RTL) و `en` (LTR) هستند.

---

## ۱. مسیرهای عمومی (`(public)/`)
| مسیر | توضیح | دسترسی |
|---|---|---|
| `/[locale]` | صفحه اصلی | عمومی |
| `/[locale]/about` | درباره ما | عمومی |
| `/[locale]/contact` | تماس با ما | عمومی |
| `/[locale]/articles` و `/[locale]/articles/[slug]` | فهرست و جزئیات مقالات | عمومی (فقط منتشرشده) |
| `/[locale]/services` و `/[locale]/services/[slug]` | فهرست و جزئیات خدمات | عمومی (فقط فعال) |
| `/[locale]/projects` و `/[locale]/projects/[slug]` | فهرست و جزئیات پروژه‌ها | عمومی |
| `/[locale]/products` | فهرست محصولات | عمومی (`published` + `public` + `active`) |
| `/[locale]/products/category` و `/[locale]/products/category/[slug]` | دسته‌بندی محصولات | عمومی |
| `/[locale]/products/[slug]` | جزئیات محصول | عمومی |
| `/[locale]/gallery` | گالری تصاویر | عمومی |
| `/[locale]/downloads` | مرکز دانلود کاتالوگ‌ها و اسناد | عمومی |
| `/[locale]/calculator` | ماشین‌حساب خورشیدی (و حالت `?edit=<id>`) | عمومی |
| `/[locale]/calculator/results/[id]` | نتایج مهندسی، PDF و مشاوره | مالک محاسبه (`user` یا سشن مهمان) |
| `/[locale]/energy-card/[token]` | نمایش عمومی کارت انرژی | عمومی با توکن معتبر |

---

## ۲. مسیرهای احراز هویت و پیش‌نمایش و مخفی
| مسیر | توضیح | دسترسی |
|---|---|---|
| `/[locale]/login` | ورود به حساب | مهمان / عمومی |
| `/[locale]/register` | ثبت‌نام کاربر جدید (`customer`) | مهمان / عمومی |
| `/[locale]/forgot-password` | اطلاع‌رسانی عدم دسترسی بازیابی ایمیلی | مهمان / عمومی |
| `/[locale]/preview/homepage` | پیش‌نمایش صفحه اصلی | توکن امضاشده |
| `/[locale]/preview/products/[id]` | پیش‌نمایش محصول | توکن امضاشده |
| `/[locale]/preview/products/category/[id]` | پیش‌نمایش دسته‌بندی محصول | توکن امضاشده |
| `/[locale]/creator/ilia-jamali` | صفحه مخفی سازنده (Easter Egg) | فقط با ۱۰ کلیک متوالی روی Home (`noindex`) |

---

## ۳. پورتال مشتری (`dashboard/`)
| مسیر | توضیح | دسترسی |
|---|---|---|
| `/[locale]/dashboard` | نمای کلی داشبورد، نمودارها و Gamification | احرازهویت‌شده |
| `/[locale]/dashboard/calculations` | تاریخچه محاسبات ذخیره‌شده | احرازهویت‌شده |
| `/[locale]/dashboard/notifications` | اعلان‌های شخصی | احرازهویت‌شده |
| `/[locale]/dashboard/profile` | ویرایش پروفایل و تغییر رمز عبور | احرازهویت‌شده |

---

## ۴. پنل مدیریت (`admin/`)
*دسترسی پوسته ادمین: ۸ نقش پرسنلی (`customer` به `/dashboard` هدایت می‌شود).*

| مسیر | توضیح | نقش‌های مجاز منو (`navigation.ts`) |
|---|---|---|
| `/[locale]/admin` | نمای کلی پنل ادمین | کل ۸ نقش پرسنلی |
| `/[locale]/admin/analytics` | داشبورد تحلیلی BI و خروجی Excel | `super_admin`, `website_admin`, `analyst`, `engineer` |
| `/[locale]/admin/appliances` | مدیریت لوازم و واریانت‌های ماشین‌حساب | `super_admin`, `website_admin`, `engineer`, `product_manager` |
| `/[locale]/admin/zones` | مدیریت شهرها، زون‌های PSH و ورود اکسل | `super_admin`, `website_admin`, `engineer` |
| `/[locale]/admin/panels` | مدیریت پنل‌های خورشیدی | `super_admin`, `website_admin`, `engineer`, `product_manager` |
| `/[locale]/admin/achievements` | مدیریت دستاوردهای Gamification | `super_admin`, `website_admin`, `engineer`, `product_manager` |
| `/[locale]/admin/products/**` | مدیریت محصولات و دسته‌بندی‌ها (`new`, `[id]/edit`, `categories/**`) | `super_admin`, `website_admin`, `content_manager`, `product_manager` |
| `/[locale]/admin/products/attributes` | **غیرفعال (`disabled: true`) — بدون صفحه** | — |
| `/[locale]/admin/content/homepage` | استودیو صفحه اصلی | `super_admin`, `website_admin`, `content_manager` |
| `/[locale]/admin/articles/**` | مدیریت مقالات (`new`, `[id]`, `[id]/edit`) | `super_admin`, `website_admin`, `content_manager` |
| `/[locale]/admin/services/**` | مدیریت خدمات (`new`, `[id]`, `[id]/edit`) | `super_admin`, `website_admin`, `content_manager` |
| `/[locale]/admin/projects/**` | مدیریت پروژه‌ها (`new`, `[id]`, `[id]/edit`) | `super_admin`, `website_admin`, `content_manager` |
| `/[locale]/admin/gallery` | مدیریت گالری تصاویر | `super_admin`, `website_admin` |
| `/[locale]/admin/media` | کتابخانه رسانه | `super_admin`, `website_admin`, `content_manager` |
| `/[locale]/admin/categories` و `/admin/tags` | دسته‌بندی و تگ مقالات/خدمات | `super_admin`, `website_admin` |
| `/[locale]/admin/seo` | داشبورد سئو/GEO و کلمات کلیدی | `super_admin`, `website_admin`, `seo_manager`, `content_manager`, `analyst` |
| `/[locale]/admin/contacts` و `[id]` | درخواست‌های تماس | `super_admin`, `website_admin`, `support_manager` |
| `/[locale]/admin/inquiries` و `[id]` | استعلام‌های پروژه (ریدایرکت از `project-inquiries`) | `super_admin`, `website_admin`, `support_manager`, `engineer` |
| `/[locale]/admin/notifications` | اعلان‌های پرسنل | کل ۸ نقش پرسنلی |
| `/[locale]/admin/users` | مدیریت کاربران و نقش‌ها | `super_admin` |
| `/[locale]/admin/activity-log` | لاگ فعالیت‌های سیستم | `super_admin`, `website_admin`, `analyst` |
| `/[locale]/admin/settings` | تنظیمات کلان و برندینگ سایت | `super_admin` |
