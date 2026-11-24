# ماتریس قطعی و ممیزی‌شده نقش‌ها و سطوح دسترسی (Authoritative RBAC Matrix)

**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**
این ماتریس منحصراً بر اساس کلاس‌های پرمیشن واقعی بک‌اند جنگو و ارزیابی عینی زمان اجرا تدوین شده است.

| ماژول و اندپوینت | Anonymous | Customer | Analyst | Engineer | SEO Manager | Support Manager | Product Manager | Content Manager | Website Admin | Super Admin |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **احراز هویت عمومی (Register/Login/Refresh)** | مجاز (200/201) | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز |
| **خروج و تغییر رمز (Logout / Password Change)** | 401 Unauthorized | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز |
| **پروفایل شخصی (Me / Profile)** | 401 Unauthorized | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) | مجاز (اطلاعات خود) |
| **کاتالوگ عمومی محصولات (Products Public)** | ❌ 401 | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز |
| **مدیریت محصولات در پنل (Admin Products CRUD)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) |
| **مدیریت مقالات در پنل (Admin Articles CRUD)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) |
| **مدیریت خدمات در پنل (Admin Services CRUD)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) |
| **مدیریت پروژه‌ها در پنل (Admin Projects CRUD)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) |
| **مدیریت چندرسانه‌ای و آپلود (Media Upload)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) |
| **درخواست‌های تماس (Contact Requests Admin)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) |
| **استعلام پروژه‌ها (Project Inquiries Admin)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | ❌ 403 Forbidden | مجاز (PASS) | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) |
| **مدیریت سئو و واژگان کلیدی (SEO Admin)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) | مجاز (PASS) |
| **لاگ فعالیت‌ها و ردپاها (Activity Log Admin)** | ❌ 401 | ❌ 403 Forbidden | مجاز (فقط خواندنی) | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) | مجاز (PASS) |
| **تنظیمات کلان سایت (Site Settings Admin)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) |
| **مدیریت کاربران و تغییر نقش (User Management CRUD)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) |
| **آمار تفصیلی داشبورد (Dashboard Stats)** | ❌ 401 | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | ❌ 403 Forbidden | مجاز (PASS) |
| **سوابق محاسبات کاربر (Calculator History)** | 401 | فقط سوابق خود | همه (در پنل) | همه (در پنل) | همه (در پنل) | همه (در پنل) | همه (در پنل) | همه (در پنل) | همه (در پنل) | همه (در پنل) |
| **اعلانات کاربر (Notifications)** | 401 | فقط اعلانات خود | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز | مجاز |


## نکات کلیدی ممیزی فاز ۱۲.۳۵.۲ درباره انحرافات قبلی

1. **نقش `product_manager`:** به ماژول‌های خدمات (`services`) و پروژه‌ها (`projects`) دسترسی ندارد و با پاسخ **403 Forbidden** مواجه می‌شود. دسترسی او منحصراً به محصولات و دسته‌بندی محصولات محدود است.
2. **نقش `website_admin`:** به ماژول تنظیمات کلان سایت (`/admin/site-config/`) دسترسی ندارد زیرا آن اندپوینت منحصراً به `IsSuperAdmin` محدود است (**403 Forbidden**).
3. **انحصارات `super_admin`:** مدیریت کاربران، تغییر نقش‌ها، تنظیمات کلان سیستم و آمار حساس تجاری داشبورد منحصراً در اختیار سوپرادمین است.
4. **نقش `analyst`:** تنها به لاگ فعالیت‌ها دسترسی خواندنی دارد و به هیچ بخش نوشتاری دیگری دسترسی ندارد.
5. **نقش `corporate_customer`:** وجود خارجی ندارد و تنها نقش مشتری در سامانه `customer` است.
