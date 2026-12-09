# ممیزی جامع محصول و ماتریس مسیرها — Phase 23.1

## ۱. خلاصه معماری
- **Backend:** Django 5.2 + DRF (`AbrEnergy/apps/` شامل 13 اپلیکیشن: `articles`, `calculator`, `contacts`, `core`, `gallery`, `homepage`, `media_manager`, `notifications`, `products`, `projects`, `services`, `users`)، احراز هویت مبتنی بر `CookieJWTAuthentication` + CSRF + RBAC 9 نقشه.
- **Frontend:** Next.js App Router (`abr-energy-frontend/src/app/[locale]/`) با پشتیبانی از سه زبان `fa`، `ar` (RTL) و `en` (LTR).

## ۲. ماتریس کامل مسیرهای Frontend

| دسته | مسیر (`/[locale]/...`) | وضعیت ممیزی کدی/تستی | نکات و یافته‌های کلیدی |
|---|---|---|---|
| عمومی | `/` (Home) | PARTIAL | وجود نوشته‌های `AbarEnergy • PV / EPC` و `SOLAR ARCHITECTURE` در `HomepageShowcase.tsx` (نیازمند حذف در ۲۳.۲) |
| عمومی | `/about` | PASS | متصل به ترجمه و تنظیمات سایت |
| عمومی | `/articles` و `/articles/[slug]` | PASS | فیلتر وضعیت `published` برای مهمان/مشتری اعمال شده |
| عمومی | `/calculator` | PASS | ماشین‌حساب خورشیدی + نمای ایزومتریک ۳بعدی + بازیابی ویرایش `?edit=<id>` |
| عمومی | `/calculator/results/[id]` | PASS | صفحه مستقل نتایج، PDF، Energy Card |
| عمومی | `/contact` | PASS | فرم درخواست تماس و مشاوره متصل به API |
| عمومی | `/downloads` | PASS | لیست دانلودها |
| عمومی | `/energy-card/[token]` | PASS | اشتراک عمومی کارت انرژی با توکن |
| عمومی | `/gallery` | PASS | گالری تصاویر عمومی |
| عمومی | `/products`, `/products/category`, `/products/category/[slug]`, `/products/[slug]` | PASS | کاتالوگ محصولات و دسته‌بندی‌ها |
| عمومی | `/projects`, `/projects/[slug]` | PASS | پروژه‌ها و جزئیات |
| عمومی | `/services`, `/services/[slug]` | PASS | خدمات و جزئیات |
| احراز هویت | `/login`, `/register`, `/forgot-password` | PASS | ورود/ثبت‌نام با Cookie JWT |
| داشبورد کاربر | `/dashboard` | PARTIAL | KPIها و نمودارها از `useCalcHistory()` استفاده می‌کنند؛ یک کاما فارسی `،` در عنوان خوشامدگویی حتی در `en` hardcoded است و `StatusDonutChart` فرمت عدد `en-US` دارد |
| داشبورد کاربر | `/dashboard/calculations` | PASS | تاریخچه محاسبات، لینک ویرایش `?edit=<id>`، PDF |
| داشبورد کاربر | `/dashboard/notifications` | PASS | اعلان‌های کاربر |
| داشبورد کاربر | `/dashboard/profile` | PASS | ویرایش پروفایل و تغییر رمز |
| ادمین | `/admin` | PASS | داشبورد مدیریت با گاردهای نقش و داده‌های واقعی `/admin/dashboard/overview/` |
| ادمین | `/admin/analytics` | PARTIAL | داده‌ها واقعی از DB؛ ۱۲ tooltip کارت‌های KPI به انگلیسی hardcoded هستند؛ دو نمودار XAxis فاقد `reversed={isRTL}`؛ لینک تکراری در `adminNavSections` |
| ادمین | `/admin/seo` | PARTIAL | بسیاری از برچسب‌ها و عنوان‌های UI به‌صورت فارسی hardcoded هستند (عدم پشتیبانی `en`/`ar`) |
| ادمین | `/admin/panels`, `/admin/appliances`, `/admin/zones`, `/admin/achievements` | PARTIAL | چند متن توضیحی/خطای فارسی hardcoded در `panels/page.tsx` و `appliances/page.tsx` |
| ادمین | `/admin/gallery`, `/admin/media`, `/admin/categories`, `/admin/tags`, `/admin/settings` | PARTIAL | برخی توضیحات هدر به‌صورت فارسی hardcoded یا fallback |
| ادمین | `/admin/articles/**`, `/admin/products/**`, `/admin/projects/**`, `/admin/services/**`, `/admin/contacts/**`, `/admin/inquiries/**`, `/admin/content/homepage`, `/admin/users`, `/admin/activity-log`, `/admin/notifications` | PASS | گاردهای RBAC و CRUD متصل به API |
| پیش‌نمایش | `/preview/homepage`, `/preview/products/[id]`, `/preview/products/category/[id]` | PASS | توکن پیش‌نمایش امضاشده و گارد نقش |
| ناوبری | لینک پروفایل هدر (`header.tsx`) | PARTIAL | نقش‌های پرسنلی غیر از `super_admin`/`website_admin` به `/dashboard` هدایت می‌شوند به جای `/admin` |
| E2E زنده | تمام مسیرها در مرورگر واقعی با بک‌اند فعال | NOT TESTED | در محیط پایه تست واحد PASS است؛ E2E زنده در ۲۳.۲ اجرا و ثبت می‌شود |
