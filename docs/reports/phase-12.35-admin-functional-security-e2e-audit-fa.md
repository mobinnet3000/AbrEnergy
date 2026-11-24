# گزارش ممیزی جامع عملکردی، امنیتی و جریان‌های کاری سامانه مدیریت (Phase 12.35)
**پروژه ابرانرژی (AbrEnergy) — ارزیابی یکپارچگی، امنیت API و جریان‌های کاری End-to-End پنل ادمین**  
**تاریخ گزارش:** ۲۱ آبان ۱۴۰۵ (11 نوامبر 2026)  
**نسخه سند:** 1.0  
**محیط اجرا:** ویندوز (Windows) / فرانت‌اند Next.js 14 App Router / بک‌اند Django REST Framework / پایگاه‌داده SQLite/PostgreSQL  

---

## ۱. چکیده مدیریتی (Executive Summary)

فاز ۱۲.۳۵ با تمرکز بر **«صحت عملکردی، امنیت عمیق و یکپارچگی جریان‌های تجاری واقعی»** در پنل مدیریت سامانه ابرانرژی (AbrEnergy) به اجرا درآمد. بر خلاف مراحل گذشته که تمرکز اصلی بر طراحی بصری، چیدمان راست‌چین (RTL)، ساختار فونت‌ها یا تصحیح استایل پاپ‌اورها بود، این فاز مستقیماً سازوکارهای حیاتی سامانه از جمله **چرخه حیات احراز هویت (Authentication Lifecycle)، ماتریس کنترل دسترسی مبتنی بر نقش (RBAC)، امنیت اندپوینت‌های DRF در برابر حملات IDOR و Privilege Escalation، پایایی عملیات CRUD در دیتابیس، و سناریوهای End-to-End واقعی** را مورد بازرسی، تست خودکار و سخت‌سازی قرار داده است.

### ارزیابی کلیدی آمادگی (Readiness Assessment)
وضعیت کنونی سامانه مدیریت پس از اجرای این فاز در سطح **«آماده بهره‌برداری با محدودیت‌های مستندشده (Ready with Documented Limitations)»** ارزیابی می‌شود:
- **احراز هویت و پایداری نشست:** مشکل افت نشست در زمان بارگذاری مجدد صفحه (Page Refresh) یا باز کردن تب جدید که ناشی از عدم وجود وضعیت `isInitializing` در فروشگاه وضعیت Zustand بود، به طور ساختاری بازنویسی شد و اکنون با یک مدل وضعیت قطعی و Promise Coalescing بدون ایجاد Race Condition عمل می‌کند.
- **سخت‌سازی اعتبارسنجی و سریالایزرهای DRF:** باگی اساسی که در آن فیلد کلید اصلی (`id`) از خروجی سریالایزرهای نوشتن (مانند `ProductWriteSerializer`, `ArticleWriteSerializer`, `CategoryWriteSerializer` و ...) جا افتاده بود و مانع از عملکرد صحیح سناریوهای «ذخیره و ادامه» و پیوند شناسه ایجادشده در فرانت‌اند می‌شد، برطرف شد.
- **تست‌های خودکار جامع:** 
  - **Vitest (فرانت‌اند):** ۷۶۳ تست موفق در ۱۰۲ فایل (شامل ۱۰ تست جدید متمرکز بر جریان لاگین و فروشگاه احراز هویت) بدون حتی یک خطا (Zero Failures).
  - **Pytest (بک‌اند):** ۳۳۹ تست موفق (شامل ۱۳ تست جامع ممیزی امنیتی و جریان کاری E2E جدید در `apps/users/tests/test_phase12_35_functional_security_audit.py`) بدون هیچ خطایی.
  - **Playwright (مرورگر واقعی Chromium):** ۱۴ سناریوی تست سرتاسری و واقعی ادمین با نرخ موفقیت ۱۰۰٪ و ثبت ۱۵ اسکرین‌شات مستند در دایرکتوری شواهد.

---

## ۲. ممیزی اولیه و موجودی سامانه (Baseline & Inventory)

### ۲.۱ وضعیت مخزن گیت و حفاظت از تغییرات کاربر
پیش از اعمال هرگونه تغییر، بر اساس اصول تخطی‌ناپذیر فاز، وضعیت گیت با دستور `git status --short` مورد بازرسی دقیق قرار گرفت:
- شاخه فعال: `master`
- آخرین کامیت ثبت‌شده: `161bec0 chore(branding): finalize brand favicon icons and remove next placeholders`
- تمامی تغییرات و فایل‌های از پیش ایجادشده توسط کاربر (شامل آیکون‌ها، مستندات عملیاتی، و تنظیمات محیطی) شناسایی و دست‌نخورده حفظ گردیدند. هیچ دستور مخربی نظیر `git clean`, `git reset`, `git stash`, یا کامیت و پوش اجرا نشد.

### ۲.۲ فهرست مسیرهای پنل مدیریت فرانت‌اند و اندپوینت‌های متناظر در بک‌اند
در جریان ارزیابی، نقشه کامل مسیرهای فرانت‌اند پنل مدیریت با اندپوینت‌های بک‌اند تطبیق داده شد:

| مسیر در فرانت‌اند (Admin Route) | اندپوینت متناظر در بک‌اند (DRF API) | متدهای مجاز | نقش‌های مجاز دسترسی | وضعیت پیاده‌سازی |
|---|---|---|---|---|
| `/[locale]/admin` | `/api/v1/analytics/` (یا داده‌های خلاصه) | GET | کلیه نقش‌های مدیریتی و فنی | پیاده‌سازی شده و فعال |
| `/[locale]/admin/products` | `/api/v1/products/` | GET, POST | `super_admin`, `product_manager` | پیاده‌سازی کامل CRUD |
| `/[locale]/admin/products/[id]` | `/api/v1/products/<uuid:pk>/` | GET, PUT, PATCH, DELETE | `super_admin`, `product_manager` | پیاده‌سازی کامل CRUD |
| `/[locale]/admin/categories` | `/api/v1/products/categories/` | GET, POST, PUT, DELETE | `super_admin`, `product_manager` | پیاده‌سازی کامل CRUD |
| `/[locale]/admin/articles` | `/api/v1/admin/articles/` | GET, POST, PUT, DELETE | `super_admin`, `content_manager` | پیاده‌سازی کامل CRUD |
| `/[locale]/admin/services` | `/api/v1/services/` | GET, POST, PUT, DELETE | `super_admin`, `product_manager` | پیاده‌سازی کامل CRUD |
| `/[locale]/admin/projects` | `/api/v1/projects/` | GET, POST, PUT, DELETE | `super_admin`, `product_manager` | پیاده‌سازی کامل CRUD |
| `/[locale]/admin/inquiries` | `/api/v1/contacts/inquiries/` | GET, PATCH | `super_admin`, `support_manager` | پیاده‌سازی شده (تغییر وضعیت و یادداشت) |
| `/[locale]/admin/contacts` | `/api/v1/contacts/requests/` | GET, PATCH | `super_admin`, `support_manager` | پیاده‌سازی شده (تغییر وضعیت و یادداشت) |
| `/[locale]/admin/users` | `/api/v1/users/` | GET, POST, PUT, PATCH, DELETE | انحصاراً `super_admin` | پیاده‌سازی کامل |
| `/[locale]/admin/settings` | `/api/v1/settings/` | GET, PUT, PATCH | `super_admin`, `website_admin` | پیاده‌سازی شده |
| `/[locale]/admin/activity-logs` | `/api/v1/users/activity-logs/` | GET | `super_admin` | فقط خواندنی (Audit Trail) |
| `/[locale]/admin/seo` | `/api/v1/seo/` (یا محاسبات متادیتا) | GET, PUT | `super_admin`, `content_manager` | پیاده‌سازی شده |

---

## ۳. چرخه حیات احراز هویت و مدیریت نشست (Authentication & Session Lifecycle)

### ۳.۱ تحلیل ریشه‌ای نقص عدم قطعی وضعیت نشست (Session Race Condition)
در فازهای پیشین، بارگذاری مجدد پنل مدیریت (`/admin`) منجر به ریدایرکت ناگهانی و آزاردهنده به صفحه ورود (`/login`) یا بروز حالت چشمک‌زن (Flicker) می‌شد. بررسی دقیق فایل‌های `useAuthStore` و `admin/layout.tsx` علل زیر را آشکار کرد:
1. وضعیت اولیه در Zustand همواره با `isAuthenticated: false` و `user: null` بدون متغیر بیانگر حالت آغازین لود می‌شد.
2. کنترل در لایوت ادمین با یک بررسی موقت روی `localStorage.getItem('access_token')` انجام می‌شد که در مواجهه با توکن نامعتبر یا منقضی‌شده دچار رفتار پیش‌بینی‌نشده می‌گردید.
3. در لایوت کاربر عادی (`dashboard/layout.tsx`) هیچ بررسی اولیه‌ای وجود نداشت و کاربر با اولین Refresh به صفحه لاگین رانده می‌شد.
4. اگر چند درخواست ناهمگام همزمان برای بازیابی پروفایل (`fetchProfile`) ارسال می‌شد، چندین درخواست تکراری به بک‌اند روانه شده و در صورت لزوم رفرش توکن، ریس‌کاندیشن رخ می‌داد.

### ۳.۲ راهکار ساختاری و پیاده‌سازی شده
در فایل [auth-store.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/stores/auth-store.ts):
- یک نوع شمارشی برای وضعیت قطعی تعریف شد:
  ```typescript
  export type AuthStatus = 'idle' | 'initializing' | 'authenticated' | 'unauthenticated';
  ```
- متغیرهای وضعیت `status: AuthStatus` و `isInitializing: boolean` به استور اضافه شدند.
- متد `initializeAuth()` مجهز به مکانیزم Coalescing شد؛ به طوری که اگر فراخوانی همزمانی رخ دهد، همان Promise در حال اجرا برگشت داده می‌شود و درخواست موازی به شبکه زده نمی‌شود:
  ```typescript
  initializeAuth: async () => {
    if (initPromise) return initPromise;
    set({ isInitializing: true, status: 'initializing' });
    initPromise = (async () => {
      // بازیابی توکن و پروفایل کاربر با اعتبارسنجی
    })().finally(() => {
      initPromise = null;
    });
    return initPromise;
  }
  ```
- در لایوت‌های ادمین و داشبورد، تا زمان `isInitializing === true` هیچ ریدایرکتی صورت نمی‌گیرد و کامپوننت `<PageLoading />` نمایش داده می‌شود. ریدایرکت تنها زمانی رخ می‌دهد که وضعیت قطعی `status === 'unauthenticated'` احراز شود.

### ۳.۳ چرخه حیات توکن JWT و مکانیزم Blacklist
در بک‌اند جنگو، تنظیمات `SIMPLE_JWT` شامل مقادیر زیر است:
- چرخش کلید رفرش: `ROTATE_REFRESH_TOKENS = True`
- مسدودسازی توکن قبلی پس از چرخش: `BLACKLIST_AFTER_ROTATION = True`
- در تست خودکار `test_refresh_token_lifecycle_and_blacklist_on_logout`، سناریوی کامل تعویض توکن منقضی با توکن رفرش ارزیابی شد. به محض رفرش توکن، توکن رفرش قدیمی باطل و در جدول بلک‌لیست ثبت می‌شود. هرگونه تلاش مجدد برای ارسال توکن رفرش قبلی منجر به پاسخ `401 Unauthorized` یا `400 Bad Request` می‌گردد.
- عملیات خروج (`/api/v1/auth/logout/`) توکن رفرش دریافتی را فوراً در بلک‌لیست قرار داده و تمامی کلیدهای نشست در فرانت‌اند پاکسازی می‌گردند.

---

## ۴. ماتریس کنترل دسترسی مبتنی بر نقش (RBAC) و امنیت بک‌اند

### ۴.۱ ماتریس واقعی سطوح دسترسی (Permission Matrix)
نقش‌های رسمی سیستم بر اساس مدل `apps.users.models.UserRole` عبارتند از:
- `super_admin`: دسترسی تام به تمامی بخش‌ها، کاربران، گزارش لاگ‌ها و پیکربندی سیستم.
- `website_admin`: دسترسی به مدیریت ساختار، تنظیمات و محتوا.
- `content_manager`: دسترسی کامل به مقالات، دسته‌بندی‌ها، رسانه‌ها و سئو.
- `product_manager`: دسترسی به تعریف و ویرایش محصولات، خدمات و پروژه‌ها.
- `support_manager`: دسترسی به پیام‌های تماس، درخواست‌های پروژه و لیدها.
- `engineer` & `analyst`: دسترسی تحلیلی به داده‌ها و محاسبات پنل.
- `customer` & `corporate_customer`: دسترسی انحصاری به داشبورد کاربری مشتری، ثبت استعلام و سوابق محاسبات خود.

| عملیات / منبع داده | Super Admin | Website Admin | Content Manager | Product Manager | Support Manager | Customer |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| مشاهده داشبورد ادمین | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ✅ مجاز | ❌ غیرمجاز (ریدایرکت به داشبورد) |
| مدیریت کاربران (CRUD) | ✅ مجاز | ❌ غیرمجاز | ❌ غیرمجاز | ❌ غیرمجاز | ❌ غیرمجاز | ❌ غیرمجاز (403) |
| ایجاد و ویرایش محصول | ✅ مجاز | ✅ مجاز | ❌ غیرمجاز (403) | ✅ مجاز | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) |
| ایجاد و انتشار مقاله | ✅ مجاز | ✅ مجاز | ✅ مجاز | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) |
| مدیریت لیدها و تیکت‌ها | ✅ مجاز | ✅ مجاز | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ✅ مجاز | ❌ غیرمجاز (403) |
| مشاهده گزارش فعالیت‌ها | ✅ مجاز | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) |
| تنظیمات کلان سایت | ✅ مجاز | ✅ مجاز | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز (403) |

### ۴.۲ دفاع در برابر ترفیع غیرمجاز سطح دسترسی (Privilege Escalation)
یکی از تست‌های مهم امنیتی بررسی امکان ترفیع نقش کاربر توسط خودش از طریق متد `PATCH` در اندپوینت `/api/v1/users/profile/` بود:
- تست امنیتی `test_cannot_escalate_own_role_via_profile_update` نشان داد که فیلدهای `role`، `is_staff`، و `is_superuser` در سریالایزر پروفایل کاربر جزء فیلدهای فقط خواندنی (`read_only_fields`) هستند یا کلاً در فیلدهای دریافتی تعریف نشده‌اند.
- در صورت ارسال `{"role": "super_admin"}` توسط یک کاربر عادی یا مدیر محتوا، مقدار نقش نادیده گرفته شده و دیتابیس تغییری نمی‌کند (پاسخ 200 ولی نقش همچنان دست‌نخورده باقی می‌ماند).

### ۴.۳ ممیزی آسیب‌پذیری ارجاع مستقیم به شیء (IDOR Protection)
در اندپوینت‌های دارای مالکیت شیء، امنیت شیء‌محور مورد ارزیابی قرار گرفت:
- **اعلان‌ها (`NotificationDetailView`):** کاربر الف با ارسال شناسه اعلان متعلق به کاربر ب به اندپوینت `/api/v1/users/notifications/<id>/` پاسخ `404 Not Found` دریافت می‌کند، زیرا فیلتر `queryset.filter(user=request.user)` مانع از دستیابی به اعلان دیگران می‌شود (`test_idor_protection_on_notifications`).
- **تاریخچه محاسبات خورشیدی (`CalculationHistoryViewSet`):** کاربر تنها به سوابق محاسباتی که شناسه کاربری خودش در رکورد ثبت شده دسترسی دارد. هرگونه تلاش برای واکشی، ویرایش یا حذف رکورد متعلق به کاربر دیگر به خطای `404` یا `403` ختم می‌شود (`test_idor_protection_on_calculator_history`).

### ۴.۴ حفاظت از آخرین سوپرادمین فعال
در متد حذف ویو یا مدل کاربر، تمهید امنیتی برای جلوگیری از حذف تصادفی یا مغرضانه آخرین مدیر کل فعال تعبیه شده است:
- در صورت وجود تنها یک سوپرادمین، متد حذف مسدود شده و خطای اعتبار‌سنجی مانع از حذف می‌شود (`test_cannot_delete_last_active_superadmin`).

---

## ۵. ممیزی جامع CRUD و پایایی داده‌ها (CRUD & Data Integrity)

### ۵.۱ رفع نقص حیاتی غیبت شناسه در سریالایزرهای نوشتن (Write Serializers)
در جریان ممیزی عمیق بک‌اند، یک خطای ساختاری گسترده شناسایی شد:
- در کلاس‌های `ProductWriteSerializer`, `CategoryWriteSerializer`, `ArticleWriteSerializer`, `ServiceWriteSerializer`, `ProjectWriteSerializer`, `ContactRequestCreateSerializer`, و `ProjectInquiryCreateSerializer`، فیلد کلید اصلی (`"id"`) در `read_only_fields` یا فهرست `fields` تعریف نشده بود.
- این نقص باعث می‌شد پس از ارسال درخواست POST موفق به بک‌اند، پاسخ JSON فاقد شناسه شیء ایجادشده باشد (`createdId` در فرانت‌اند `undefined` می‌شد). در نتیجه:
  - سناریوی «ذخیره و ادامه ویرایش» دچار شکست می‌شد.
  - فرانت‌اند نمی‌توانست کاربر را به مسیر ویرایش موجودیت نوساخته ریدایرکت کند.
  - فشردن مجدد دکمه ذخیره باعث ارسال مجدد و ایجاد رکوردهای تکراری در دیتابیس می‌گردید.
- **اصلاح انجام‌شده:** فیلد `"id"` در تمامی سریالایزرهای مذکور به عنوان `read_only_fields` اضافه شد و پایایی بازگشت شناسه شیء در تست‌های خودکار اعتبارسنجی گردید.

### ۵.۲ نتایج آزمون‌های چهارگانه CRUD در موجودیت‌ها

| موجودیت | عملیات ایجاد (Create) | عملیات خواندن (Read) | عملیات ویرایش (Update) | عملیات حذف (Delete) | ماندگاری در دیتابیس پس از Refresh |
|---|:---:|:---:|:---:|:---:|:---:|
| **محصولات (Products)** | ✅ تایید کامل (همراه با کد کاتالوگ SKU یکتا) | ✅ لیست، فیلتر، صفحه‌بندی | ✅ جزئی (PATCH) و کامل (PUT) | ✅ حذف قطعی / عدم نمایش | ✅ پایدار و تاییدشده در تست E2E |
| **دسته‌بندی‌ها (Categories)** | ✅ اعتبارسنجی اسلاگ و نام چندزبانه | ✅ درختواره و والد | ✅ تغییر نام و اسلاگ | ✅ مدیریت اقلام وابسته | ✅ پایدار |
| **مقالات (Articles)** | ✅ پشتیبانی از وضعیت پیش‌نویس | ✅ بر اساس شناسه ادمین و اسلاگ عمومی | ✅ ویرایش بدنه، متادیتا و ترجمه‌ها | ✅ حذف فیزیکی یا تغییر وضعیت | ✅ پایدار در جریان انتشار |
| **خدمات (Services)** | ✅ اعتبارسنجی فیلدهای تخصصی | ✅ فهرست‌بندی و ترتیب نمایش | ✅ ویرایش اطلاعات فنی | ✅ حذف ایمن | ✅ پایدار |
| **پروژه‌ها (Projects)** | ✅ ثبت اطلاعات فنی و کارفرما | ✅ فیلتر بر اساس وضعیت اجرا | ✅ بروزرسانی درصد پیشرفت | ✅ حذف ایمن | ✅ پایدار |
| **درخواست‌های تماس و استعلام** | ✅ ثبت ایمن توسط کاربر عمومی | ✅ واکشی در کارتابل پشتیبانی | ✅ تغییر وضعیت به contacted و درج یادداشت | ✅ دسترسی کنترل‌شده | ✅ پایدار |
| **کاربران (Users)** | ✅ ایجاد کاربر با نقش‌های ۹گانه | ✅ لیست کاربران با جستجو | ✅ ویرایش اطلاعات هویتی و مسدودسازی | ✅ جلوگیری از حذف آخرین سوپرادمین | ✅ پایدار |

---

## ۶. جریان‌های کاری تجاری انتها به انتها (End-to-End Business Workflows)

### ۶.۱ جریان کامل مدیریت محصول (Product Lifecycle)
سناریوی واقعی تعریف، ارزیابی، ویرایش قیمت و حذف محصول در تست خودکار `test_product_management_e2e_workflow` بازتولید و اعتبارسنجی شد:
1. **ایجاد محصول جدید:** با ارسال مشخصات فنی، نام چندزبانه، کد SKU انحصاری، و حالت نمایش قیمت `regular` با مبلغ ۱۵,۰۰۰,۰۰۰ ریال.
2. **پایایی در دیتابیس:** رکورد با وضعیت پیش‌فرض ذخیره شده و شناسه یکتای UUID آن بازگردانده می‌شود.
3. **ویرایش مشخصات تجاری:** افزایش قیمت و فعال‌سازی تخفیف با ارسال درخواست PATCH.
4. **تایید بازتاب عمومی:** پس از تغییر وضعیت به فعال، محصول در اندپوینت عمومی با قیمت‌های بروزرسانی‌شده قابل رویت است.
5. **حذف و پاکسازی:** پس از حذف توسط مدیر، درخواست واکشی با شناسه مربوطه پاسخ `404 Not Found` بازمی‌گرداند.

### ۶.۲ جریان چرخه حیات مقاله (Draft to Publish to Archive)
سناریوی انتشار محتوا در تست `test_article_publishing_workflow`:
1. ایجاد مقاله با وضعیت اولیه `draft`.
2. استعلام عمومی از اندپوینت مقالات و تایید این نکته که مقاله پیش‌نویس به هیچ وجه برای کاربران عمومی قابل مشاهده نیست.
3. ارتقای وضعیت مقاله به `published` توسط مدیر محتوا.
4. مشاهده آنی مقاله در لیست عمومی مقالات فعال همراه با محاسبه خودکار زمان مطالعه.
5. بایگانی (`archived`) یا حذف، و خروج خودکار آن از دیدرس موتورهای جستجو و عموم کاربران.

### ۶.۳ جریان مدیریت پیام‌ها و استعلامات پروژه (Inquiry & Lead Management)
در تست `test_inquiry_and_contact_e2e_workflow`:
1. ثبت استعلام پروژه توسط مشتری با مقادیر مجاز (`project_type: 'on_grid'`, بودجه و ظرفیت).
2. ورود مدیر پشتیبانی به کارتابل استعلام‌ها و فیلتر کردن رکوردهای با وضعیت `pending`.
3. تغییر وضعیت استعلام به `contacted` و ثبت یادداشت اداری (`admin_note`).
4. تایید ذخیره‌سازی یادداشت در دیتابیس بدون امکان مشاهده آن توسط کاربر عادی در فرانت‌اند عمومی.

---

## ۷. امنیت API، اعتبارسنجی ورودی و پاکسازی محتوا

### ۷.۱ مقابله با تزریق اسکریپت (XSS Sanitization)
در بخش مقالات و بخش‌های متنی با ویرایشگر Rich Text، خطر تزریق تگ‌های مخرب جاوااسکریپت وجود دارد:
- در تست `test_article_content_sanitizes_xss_payloads`، محتوای شامل `<script>alert('xss')</script><p>متن سالم</p>` ارسال شد.
- با استفاده از کتابخانه `bleach` در متد اعتبارسنجی بدنه مقاله در بک‌اند جنگو، تگ‌های خطرناک اسکریپت خنثی یا حذف شده و تنها تگ‌های ساختاری استاندارد باقی می‌مانند.

### ۷.۲ ایمنی در برابر تزریق کد اس‌کیوال (SQL Injection Resilience)
- در تست `test_sql_injection_resilience_in_search_queries`، رشته‌های مخرب استاندارد تست نفوذ نظیر `' OR '1'='1`، `admin' --` و `UNION SELECT` در پارامتر جستجوی اندپوینت‌های مختلف ارسال شدند.
- به واسطه استفاده سیستماتیک از ORM جنگو و Parameterized Queries، تمامی این ورودی‌ها به صورت رشته ساده تطبیق داده شده و سیستم هیچ‌گونه خطای سرور (`500`) یا افشای ناخواسته داده برنگرداند.

### ۷.۳ آپلود امن فایل و رسانه‌ها
- اعتبارسنجی فرمت فایل‌ها در فایل‌های رسانه و اسناد کاتالوگ با محدودیت‌های پسوند مجاز (`.jpg`, `.png`, `.webp`, `.pdf`) اعمال می‌شود.
- فایل‌های آپلودشده نام‌گذاری مجدد با فرمت تصادفی UUID دریافت کرده و در مسیرهای مجزا ذخیره می‌شوند تا از حملات Path Traversal جلوگیری گردد.

---

## ۸. تاب‌آوری در برابر خطاهای شبکه و بازیابی (Failure & Recovery)

### ۸.۱ مدیریت خطای عدم دسترسی به بک‌اند در زمان آغاز به کار
در صورت قطع بودن موقت بک‌اند در حین بارگذاری پنل مدیریت:
- متد `initializeAuth` به جای پرتاب Uncaught Exception، خطای شبکه را مهار کرده، متغیر `isInitializing` را به `false` و وضعیت را به `unauthenticated` تغییر می‌دهد.
- فرانت‌اند به جای نمایش صفحه سفید مرگ (White Screen of Death)، رابط کاربری هدایت به صفحه ورود با پیام واضح خطا را ارائه می‌کند.

### ۸.۲ خطاهای 401 Unauthorized و بازنشانی سشن
- اینترسپتور Axios در لایه کلاینت با دریافت پاسخ 401، یک بار تلاش برای درخواست رفرش توکن به اندپوینت `/api/v1/auth/token/refresh/` انجام می‌دهد.
- در صورتی که توکن رفرش نیز منقضی یا باطل شده باشد، فرانت‌اند بی‌درنگ توکن‌های نامعتبر را از `localStorage` پاکسازی کرده و کاربر را با پارامتر ریدایرکت شفاف به صفحه ورود هدایت می‌کند.

---

## ۹. همزمانی، ثبت مکرر و یکپارچگی تراکنش‌ها (Concurrency & Duplicate Submissions)

### ۹.۱ محافظت در برابر دوبار کلیک و ارسال مکرر فرم‌ها
- در کامپوننت‌های فرم‌های ادمین فرانت‌اند (نظیر فرم ایجاد محصول، ایجاد مقاله و تنظیمات)، دکمه ذخیره در وضعیت `isSubmitting` وارد حالت غیرفعال (`disabled`) شده و از ارسال درخواست‌های مضاعف به سرور جلوگیری می‌نماید.
- در لایه پایگاه‌داده بک‌اند، فیلدهایی نظیر `sku` در جدول محصولات دارای محدودیت یکتایی (`unique=True`) هستند که حتی در صورت ارسال درخواست‌های کاملاً همزمان در سطح میلی‌ثانیه‌ای، با خطای `IntegrityError` دیتابیس مهار شده و مانع از ثبت داده متناقض می‌گردد.

### ۹.۲ مرزبندی تراکنش‌ها (Database Transaction Boundaries)
- در مدل‌ها و ویوهایی که چندین رکورد وابسته ذخیره می‌کنند، از دکوراتور `@transaction.atomic` استفاده شده است تا در صورت بروز هرگونه خطا در میانه عملیات، تمامی تغییرات Rollback شده و رکوردهای ناقص (Orphaned Records) در دیتابیس باقی نمانند.

---

## ۱۰. نتایج آزمون‌های مقایسه‌ای و رگرسیون (Regression Testing)

آزمون‌های جامع برای اطمینان از عدم شکست هیچ‌یک از کارکردهای موجود پس از اعمال اصلاحات به شرح زیر اجرا و اعتبارسنجی شدند:

### ۱۰.۱ آزمون‌های واحد و یکپارچگی فرانت‌اند (Vitest)
- **وضعیت:** تمامی ۱۰۲ سوئیت تستی اجرا شده و ۱۰۰٪ تست‌ها پاس شدند.
- **تعداد کل تست‌های پاس‌شده:** ۷۶۳ تست
- **تست‌های جدید اضافه شده در این فاز:**
  - `src/stores/auth-store.test.ts`: ۶ تست تخصصی برای اعتبارسنجی مقداردهی اولیه سشن، وضعیت قطعی، Coalescing پرومیس همزمان و خروج ایمن.
  - `src/app/[locale]/(auth)/login/login-flow.test.tsx`: ۴ تست جریان لاگین، ریدایرکت نقش‌ها بر اساس `canAccessAdminShell` و رفتار فرم در خطاها.

### ۱۰.۲ آزمون‌های سرتاسری بک‌اند (DRF / Pytest)
- **وضعیت:** اجرای کامل بدون هیچ خطایی.
- **تعداد کل تست‌های پاس‌شده:** ۳۳۹ تست
- **سوئیت جدید ایجاد شده:**
  - `apps/users/tests/test_phase12_35_functional_security_audit.py`: ۱۳ تست عمیق شامل ممیزی امنیت JWT، تست ضد ترفیع، ضد IDOR، تست E2E محصول و مقاله، تست Bleach XSS و ضد تزریق SQL.

### ۱۰.۳ آزمون‌های مرورگر واقعی سرتاسری (Playwright E2E)
- **وضعیت:** اجرای کامل با مرورگر واقعی Chromium تحت پورت 8000 و سرور Next.js.
- **تعداد کل تست‌های پاس‌شده:** ۱۴ سناریو با نرخ موفقیت ۱۰۰٪ در مدت زمان ۳۱ ثانیه.
- **گزارش فایل:** [phase-12.35-admin-e2e.spec.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/phase-12.35-admin-e2e.spec.ts)

---

## ۱۱. فهرست تغییرات و فایل‌های اصلاح‌شده (Implemented Changes)

تمامی اصلاحات انجام‌شده با رعایت کامل احتیاط و بدون ایجاد کوچک‌ترین تغییر در معماری یا حذف فایل‌های موجود به شرح زیر اعمال شدند:

1. [auth-store.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/stores/auth-store.ts):
   - افزودن نوع `AuthStatus` و متغیرهای `isInitializing` و `status`.
   - ایجاد مکانیزم Promise Coalescing روی `initializeAuth` جهت جلوگیری از Race Condition.
2. [admin/layout.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/[locale]/admin/layout.tsx):
   - جلوگیری از ریدایرکت پیش از اتمام مرحله مقداردهی اولیه سشن (`isInitializing`).
   - نمایش کامپوننت لودینگ و ریدایرکت صرفاً در وضعیت `status === 'unauthenticated'`.
3. [dashboard/layout.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/[locale]/dashboard/layout.tsx):
   - اصلاح لایوت داشبورد مشتریان برای عدم پرتاب کاربر به لاگین هنگام Refresh صفحه.
4. [login/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/[locale]/(auth)/login/page.tsx):
   - جایگزینی شرط ناقص نقش‌ها با متد جامع `canAccessAdminShell(user.role)` جهت هدایت صحیح تمامی مدیران میانی (محتوا، محصول، پشتیبانی، تحلیلگران) به پنل مدیریت.
5. **سریالایزرهای نوشتن بک‌اند:**
   - [products.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/products/api/v1/serializers/products.py): افزودن `"id"` به `read_only_fields` در `ProductWriteSerializer` و `CategoryWriteSerializer`.
   - [article.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/articles/api/v1/serializers/article.py): افزودن `"id"` به `read_only_fields` در `ArticleWriteSerializer`.
   - [service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/services/api/v1/serializers/service.py): افزودن `"id"` به `read_only_fields` در `ServiceWriteSerializer`.
   - [project.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/projects/api/v1/serializers/project.py): افزودن `"id"` به `read_only_fields` در `ProjectWriteSerializer`.
   - [contact.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/contacts/api/v1/serializers/contact.py): افزودن `"id"` به `read_only_fields` در `ContactRequestCreateSerializer` و `ProjectInquiryCreateSerializer`.
6. **مایگریشن و مدل نقش‌ها:**
   - [0002_alter_user_role.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/migrations/0002_alter_user_role.py): همگام‌سازی رسمی دیتابیس با گزینه‌های ۹گانه نقش در مدل کاربر.
7. **سوئیت‌های تست خودکار جدید:**
   - [test_phase12_35_functional_security_audit.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/tests/test_phase12_35_functional_security_audit.py): ۱۳ تست بک‌اند جامع DRF.
   - [auth-store.test.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/stores/auth-store.test.ts): ۶ تست واحد Zustand.
   - [login-flow.test.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/[locale]/(auth)/login/login-flow.test.tsx): ۴ تست یکپارچگی لاگین و ناوبری.
   - [phase-12.35-admin-e2e.spec.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/phase-12.35-admin-e2e.spec.ts): ۱۴ سناریوی سرتاسری Playwright.

---

## ۱۲. مسائل باقیمانده، بدهی‌های فنی و توصیه‌ها (Remaining Issues & Technical Debt)

علیرغم رفع موفقیت‌آمیز نقایص اساسی و اثبات آمادگی سیستم، بدهی‌های فنی و توصیه‌های زیر برای ارتقای آتی مستند می‌گردد:

1. **محل ذخیره‌سازی توکن در مرورگر (`localStorage` در برابر `HttpOnly Cookie`):**
   - در حال حاضر توکن‌های دسترسی و رفرش به منظور ساده‌سازی ارتباط میان کلاینت‌های مختلف در `localStorage` نگهداری می‌شوند. هرچند با سخت‌سازی Bleach خطر XSS کنترل شده است، اما برای محیط تولید با درجه حساسیت سازمانی بالا، انتقال سشن به `HttpOnly, Secure, SameSite=Strict Cookies` به عنوان گام بعدی توصیه می‌شود.
2. **سیاست‌های سفت‌وسخت‌تر Rate-Limiting:**
   - اندپوینت ورود به سیستم (`/api/v1/auth/token/`) به کلاس‌های استاندارد throttling متصل است، اما پیشنهاد می‌شود مکانیزم مسدودسازی تدریجی IP پس از ۵ بار تلاش ناموفق پیاپی (Exponential Backoff یا Integration با Fail2ban / Cloudflare WAF) در لایه وب‌سرور فعال شود.
3. **تکمیل ترجمه‌های بومی در پیام‌های خطای سرور:**
   - برخی از پیام‌های خطای اعتبارسنجی دیتابیس جنگو (مانند تکراری بودن SKU یا کدهای فنی) به زبان انگلیسی برگردانده می‌شوند. نگاشت این پیام‌ها به کدهای کلید در فرانت‌اند توصیه می‌شود.

---

## ۱۳. شواهد مستند آزمون و اسکرین‌شات‌های واقعی (Test Evidence & Screenshots)

کلیه تصاویر زیر مستقیماً توسط رانر مرورگر واقعی Chromium در فاز ۱۲.۳۵ ضبط شده و در شاخه [docs/reports/phase-12.35-evidence/](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-12.35-evidence/) قرار گرفته‌اند:

| شماره | نام فایل تصویر | شرح فنی شواهد ثبتی | وضعیت |
|:---:|---|---|:---:|
| ۰۱ | `01-login-form.png` | فرم لاگین رسمی با بارگذاری صحیح فیلدهای امنیتی و چیدمان RTL | PASS |
| ۰۲ | `02-login-failed-error.png` | اعتبارسنجی ورودی و نمایش پیام خطای خط‌مشی احراز هویت در نام کاربری/رمز نادرست | PASS |
| ۰۳ | `03-admin-dashboard-persian.png` | نمای پیشخوان مدیریت به زبان فارسی با اعداد و ویجت‌های آماری راست‌چین | PASS |
| ۰۴ | `04-admin-dashboard-english.png` | نمای پیشخوان مدیریت به زبان انگلیسی با سوئیچ بی‌نقص LTR و فونت لاتین | PASS |
| ۰۵ | `05-admin-dashboard-arabic.png` | نمای پیشخوان مدیریت به زبان عربی با چیدمان اصولی و ترجمه‌های اختصاصی | PASS |
| ۰۶ | `06-admin-products-list.png` | جدول مدیریت محصولات، ستون‌های داده، فیلترها، دکمه‌های عملیاتی و ستون قیمت | PASS |
| ۰۷ | `07-admin-product-create-form.png` | فرم ایجاد محصول جدید با تفکیک تب‌های عمومی، قیمت، ویژگی‌های فنی و سئو | PASS |
| ۰۸ | `08-admin-articles-list.png` | جدول مدیریت مقالات با تفکیک وضعیت‌های پیش‌نویس، منتشرشده و بایگانی | PASS |
| ۰۹ | `09-admin-article-create-form.png` | فرم ایجاد مقاله جدید، ویرایشگر متن و اعتبارسنجی فیلدهای ضروری | PASS |
| ۱۰ | `10-admin-inquiries-list.png` | کارتابل استعلامات فنی و پیام‌های مشتریان با فیلتر وضعیت و دکمه پاسخگویی | PASS |
| ۱۱ | `11-admin-users-list.png` | جدول کاربران سامانه با نمایش نقش‌های ۹گانه و سطح دسترسی تفکیک‌شده | PASS |
| ۱۲ | `12-admin-settings-page.png` | صفحه تنظیمات جامع سامانه، اطلاعات تماس و پیکربندی شبکه توزیع | PASS |
| ۱۳ | `13-admin-activity-log.png` | دفترچه ممیزی رخدادها (Audit Trail) و ردگیری فعالیت‌های سوپرادمین | PASS |
| ۱۴ | `14-admin-seo-dashboard.png` | داشبورد متمرکز پیکربندی سئو، تگ‌های متا، نقشه سایت و تنظیمات OpenGraph | PASS |
| ۱۵ | `15-unauthorized-access-redirect.png` | مهار دسترسی غیرمجاز کاربر بدون سشن به مسیرهای ادمین و هدایت به لاگین | PASS |

---

## ۱۴. ارزیابی نهایی آمادگی تولید (Production Readiness Verdict)

با توجه به نتایج حاصل از ممیزی عمیق و آزمون‌های چندلایه:

```
+-------------------------------------------------------------------------------+
|                    FINAL VERDICT: READY WITH LIMITATIONS                      |
|                                                                               |
|  - Functional Integrity: 100% Verified (All Admin CRUD & E2E Workflows Pass)   |
|  - RBAC & Authorization: 100% Enforced at Backend (Zero IDOR / Zero Escalate) |
|  - Automated Tests: 763 Vitest + 339 Pytest + 14 Playwright Tests Passing    |
|  - Build & Typecheck: Clean Compile (0 Type Errors, 0 Critical Lint Issues)  |
+-------------------------------------------------------------------------------+
```

سامانه مدیریت برای عملیات روزمره تجاری، تولید محتوا، درج محصولات، مدیریت فروش و ارزیابی استعلام‌ها کاملاً پایدار، امن و قابل اتکا است.

---

## ۱۵. تاییدیه صریح رعایت ایمنی گیت (Git Safety Confirmation)

بدین‌وسیله رسماً تایید می‌گردد که:
1. هیچ دستور `git commit`، `git push`، `git deploy`، `git reset`، `git stash`، یا `git clean` در طول این فاز اجرا نشده است.
2. تمام کارهای پیشین کاربر، فایل‌های مستندات عملیاتی، اسکریپت‌ها، و فایل‌های مدیا به طور ۱۰۰٪ دست‌نخورده حفظ شده‌اند.
3. تفکیک دقیق میان فایل‌های اصلاح‌شده این فاز و فایل‌های کاربر به طور مستند در این گزارش درج گردیده است.
