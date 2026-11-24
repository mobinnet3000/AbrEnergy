# گزارش نهایی فاز ۱۲.۳۷ — اصلاحات امنیتی و هم‌ترازی کنترل دسترسی مبتنی بر نقش (Security & RBAC Remediation)

**پلتفرم:** ابرانرژی (`AbrEnergy` بک‌اند Django 5.2 + `abr-energy-frontend` فرانت‌اند Next.js 15)  
**شاخه و مبنا:** `master` @ `161bec0`  
**تاریخ:** ۱۴۰۵/۰۸/۲۲ (۲۰۲۶-۱۱-۱۲)  
**وضعیت نهایی فاز:** **COMPLETE (تاییدشده با تست‌های رگرسیون، بیلد تولیدی و بررسی فیزیکی فایل‌ها)**

---

## ۱. خلاصه مدیریتی (Executive Summary)

فاز ۱۲.۳۷ به‌عنوان یک فاز تثبیت امنیتی متمرکز، با هدف رفع نشت محتوای منتشرنشده در APIهای عمومی/مشترک و برطرف کردن ناهماهنگی‌های تاییدشده میان مجوزهای فرانت‌اند و بک‌اند از گزارش فاز ۱۲.۳۶ اجرا شد. بدون تغییر در منطق تجاری مشروع یا موتور ماشین‌حساب خورشیدی (`PENDING CLIENT INPUT`)، تمامی یافته‌های امنیتی و RBAC در کد منبع واقعی بررسی و اصلاح شدند:

1. **نشت پیش‌نویس و محتوای منتشرنشده (`UX-SEC-01` / `DISC-04`):** دسترسی کاربران احراز هویت‌شده غیرمدیر محتوا (شامل `customer` و سایر نقش‌های غیرمرتبط) به مقالات `draft`/`scheduled`، خدمات `inactive` و پروژه‌های `cancelled` در لیست، جست‌وجو، فیلتر و جزئیات بسته شد و صرفاً برای نقش‌های `IsContentManager` (`super_admin`، `website_admin`، `content_manager`) حفظ گردید.
2. **ناهم‌ترازی استودیوی صفحه اصلی (`UX-RBAC-04` / `DISC-02`):** نقش `seo_manager` از `CONTENT_MANAGER_ROLES` حذف شد تا با کلاس مجوز `IsContentManager` در بک‌اند (`HomepageAdminView` و `PreviewTokenIssueView`) هم‌تراز شود.
3. **ناهم‌ترازی دسترسی سریع داشبورد (`UX-RBAC-05` / `DISC-03`):** متغیر `canWriteContent` در داشبورد ادمین از `canManageProductCategories` جدا و به `canManageContent` متصل شد تا `product_manager` دکمه‌های ایجاد مقاله/خدمت/پروژه/رسانه (که در بک‌اند `403` می‌گرفتند) را نبیند.
4. **ناهم‌ترازی منوی کناری ادمین (`UX-RBAC-02` / `DISC-01`):** برای تمام آیتم‌های `adminNavSections` در `navigation.ts` آرایه `roles` متناظر با مجوزهای واقعی بک‌اند تعریف شد.

پس از آخرین ویرایش، **۳۷۱ تست بک‌اند (`pytest`)** و **۷۶۸ تست فرانت‌اند (`Vitest`)** در کنار `typecheck`، `lint` و `next build` با موفقیت کامل عبور کردند.

---

## ۲. وضعیت اولیه مخزن (Initial Repository State)

- **شاخه فعال:** `master` (همگام با `origin/master`).
- **آخرین کامیت:** `161bec0` (`chore(branding): finalize brand favicon icons and remove next placeholders`).
- **تغییرات قبلی ثبت‌نشده:** فایل‌های تغییریافته و پیگیری‌نشده مربوط به فازهای پیشین (از جمله گزارش‌ها و مستندات فاز ۱۲.۳۶) دست‌نخورده حفظ شدند.
- **تست پایه پیش از شروع تغییرات:**
  - بک‌اند: `339 passed` در `10.61s`
  - فرانت‌اند: `102 test files passed, 763 passed` در `38.36s`
- **موتور ماشین‌حساب (`AbrEnergy/apps/calculator/`):** وضعیت Git کاملاً تمیز و بدون هیچ‌گونه تغییر.

---

## ۳. یافته‌های بررسی‌شده از فاز ۱۲.۳۶ (Findings Verified from Phase 12.36)

| شناسه | یافته مستندشده در فاز ۱۲.۳۶ | وضعیت تایید در کد منبع | نتیجه نهایی |
|---|---|---|---|
| **UX-SEC-01 / DISC-04** | فیلتر نشدن محتوای منتشرنشده برای کاربران لاگین‌شده در `ArticleListView`، `ArticleDetailView`، `ServiceListView`، `ServiceDetailView` و نبود فیلتر وضعیت لغوشده در `Project` | تایید شد (`not self.request.user.is_authenticated` و نبود فیلتر `cancelled` در پروژه) | **CONFIRMED AND FIXED** |
| **UX-RBAC-02 / DISC-01** | نبود آرایه `roles` برای اکثر آیتم‌های `adminNavSections` در `navigation.ts` | تایید شد (۱۴ آیتم بدون `roles` بودند) | **CONFIRMED AND FIXED** |
| **UX-RBAC-04 / DISC-02** | حضور `seo_manager` در `CONTENT_MANAGER_ROLES` و `canManageHomepage` در تضاد با `IsContentManager` بک‌اند | تایید شد (`admin-permissions.ts` خط ۵۶) | **CONFIRMED AND FIXED** |
| **UX-RBAC-05 / DISC-03** | استفاده `canWriteContent` از `canManageProductCategories` در `admin/page.tsx` | تایید شد (`admin/page.tsx` خط ۲۸۳) | **CONFIRMED AND FIXED** |
| **DISC-05** | نمایش `/admin/gallery`، `/admin/categories` و `/admin/tags` به `content_manager` در حالی که نوشتن نیازمند `IsAdminUser` است | تایید شد؛ در `navigation.ts` به `super_admin` و `website_admin` محدود شد | **CONFIRMED AND FIXED** |
| **DISC-06** | استفاده `CalculationHistoryView` از `X-Session-ID` برای کاربران مهمان | طراحی عمدی و خارج از محدوده تغییر این فاز | **NOT REPRODUCIBLE** *(به‌عنوان باگ غیرمجاز؛ طراحی عمدی)* |
| **UX-CALC-03 / UX-CALC-07** | قالب‌بندی دلار در تاریخچه محاسبات و انتخاب حالت‌های `on_grid`/`hybrid` | صراحتاً خارج از محدوده فاز امنیتی (مربوط به ماشین‌حساب / UI) | **CONFIRMED BUT NOT FIXED** *(خارج از محدوده مجاز فاز)* |
| **UX-AUTH-06** | ارسال نشدن ایمیل واقعی در `forgot-password` | خارج از محدوده تثبیت RBAC/محتوای منتشرنشده | **CONFIRMED BUT NOT FIXED** *(خارج از محدوده مجاز فاز)* |

---

## ۴. یافته‌هایی که دیگر قابل بازتولید نبودند (Findings No Longer Reproducible)

در بررسی کامل کد منبع:
- نقش `corporate_customer` در سیستم وجود ندارد (`UserRole` دقیقاً شامل ۹ نقش است).
- اندپوینت‌های `CategoryArticlesView`، `TagArticlesView`، `ProductListView`، `ProductDetailView`، `ProductFeaturedView`، `ProductSlugResolveView` و `GalleryPublicView` پیش‌تر فیلتر انتشار/فعال بودن خود را به‌درستی اعمال می‌کردند و نشت جدیدی در آن‌ها مشاهده نشد.

---

## ۵. مشکلات امنیتی تاییدشده (Security Issues Confirmed)

1. **افشای مقالات پیش‌نویس و زمان‌بندی‌شده (`Article` — `draft` / `scheduled`):** هر کاربر احراز هویت‌شده (از جمله `customer`، `engineer`، `product_manager`، `support_manager`، `seo_manager`، `analyst`) می‌توانست از طریق `/api/v1/articles/`، `/api/v1/admin/articles/`، پارامتر `?status=draft`، جست‌وجوی `?search=...` و مسیر جزئیات `/api/v1/articles/<slug>/` یا `/api/v1/admin/articles/<uuid>/` به مقالات منتشرنشده دسترسی پیدا کند.
2. **افشای خدمات غیرفعال (`Service` — `inactive`):** هر کاربر احراز هویت‌شده می‌توانست از طریق `/api/v1/services/`، `/api/v1/admin/services/`، `?status=inactive`، جست‌وجو و جزئیات به خدمات غیرفعال دسترسی داشته باشد.
3. **افشای پروژه‌های لغوشده (`Project` — `cancelled`):** با وجود اینکه در `build_homepage_payload` پروژه‌های `cancelled` از دید عمومی حذف می‌شوند، ویوهای `ProjectListView`، `ProjectDetailView`، `ProjectFeaturedView` و `ProjectByTypeView` هیچ فیلتری برای حذف `status="cancelled"` نداشتند و پروژه‌های لغوشده حتی برای بازدیدکننده مهمان نیز قابل بازیابی بودند.

---

## ۶. تحلیل علت ریشه‌ای (Root Cause Analysis)

- **بک‌اند (`articles`, `services`, `projects`):**
  - در `ArticleListView`، `ArticleDetailView`، `ServiceListView` و `ServiceDetailView` شرط نمایش محتوای منتشرنشده به جای بررسی نقش مجاز (`IsContentManager`)، صرفاً روی `not self.request.user.is_authenticated` گذاشته شده بود. در نتیجه احراز هویت بودن به تنهایی باعث دور زدن فیلتر انتشار می‌شد.
  - در `ProjectListView`، `ProjectDetailView`، `ProjectFeaturedView` و `ProjectByTypeView` فیلتر `exclude(status="cancelled")` برای کاربران غیرمدیر محتوا پیاده‌سازی نشده بود.
- **فرانت‌اند (`admin-permissions.ts`, `admin/page.tsx`, `navigation.ts`):**
  - `CONTENT_MANAGER_ROLES` به اشتباه `seo_manager` را شامل می‌شد، در حالی که بک‌اند `IsContentManager` فقط `super_admin`، `website_admin` و `content_manager` را می‌پذیرد.
  - داشبورد ادمین برای کنترل دکمه‌های ایجاد محتوا (`canWriteContent`) از `canManageProductCategories` استفاده می‌کرد که شامل `product_manager` است.
  - آرایه `adminNavSections` فاقد فیلد `roles` برای اکثر بخش‌ها بود، بنابراین سایدبار بر اساس مجوز واقعی نقش‌ها فیلتر نمی‌شد.

---

## ۷. فایل‌ها و کامپوننت‌های تغییریافته (Files & Components Changed)

| فایل | نوع تغییر | شرح کوتاه |
|---|---|---|
| [article.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/articles/api/v1/views/article.py) | اصلاح بک‌اند | محدودسازی مشاهده `draft`/`scheduled` در `get_queryset()` به `IsContentManager` |
| [service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/services/api/v1/views/service.py) | اصلاح بک‌اند | محدودسازی مشاهده `inactive` در `get_queryset()` به `IsContentManager` |
| [project.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/projects/api/v1/views/project.py) | اصلاح بک‌اند | حذف `status="cancelled"` برای غیرمدیران محتوا در لیست، جزئیات، ویژه و بر اساس نوع |
| [test_phase12_37_security_rbac_remediation.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/tests/test_phase12_37_security_rbac_remediation.py) | تست جدید بک‌اند | ۳۲ تست رگرسیون پوشش‌دهنده تمام نقش‌ها و مسیرهای محتوا و APIهای مستقیم |
| [admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts) | اصلاح فرانت‌اند | حذف `seo_manager` از `CONTENT_MANAGER_ROLES` |
| [page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/[locale]/admin/page.tsx) | اصلاح فرانت‌اند | اتصال `canWriteContent` به `canManageContent(role)` |
| [navigation.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/config/navigation.ts) | اصلاح فرانت‌اند | افزودن آرایه صریح `roles` به تمام آیتم‌های `adminNavSections` |
| [admin-permissions.test.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.test.ts) | به‌روزرسانی تست فرانت‌اند | هم‌ترازی تست‌های `canManageHomepage`، `canManageContent` و `services`/`projects` |
| [phase-12-37-rbac-consistency.test.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/[locale]/admin/phase-12-37-rbac-consistency.test.tsx) | تست جدید فرانت‌اند | ۵ تست رگرسیون برای `adminNavSections` و دکمه‌های سریع `AdminDashboardPage` |

---

## ۸. تغییرات مجوزدهی بک‌اند (Backend Authorization Changes)

1. **`ArticleListView` و `ArticleDetailView`:**
   - بررسی `IsContentManager().has_permission(self.request, self)`.
   - برای درخواست‌های `GET` از سوی بازدیدکننده مهمان یا هر کاربر غیر از `super_admin` / `website_admin` / `content_manager`، کوئری‌ست به `status="published"` محدود می‌شود.
   - فیلتر `?status=draft` یا جست‌وجوی متنی روی رکوردهای غیرمنتشرشده برای غیرمدیران محتوا خروجی خالی برمی‌گرداند.
2. **`ServiceListView` و `ServiceDetailView`:**
   - برای درخواست‌های `GET` از سوی کاربران غیر از `IsContentManager`، کوئری‌ست به `status="active"` محدود می‌شود.
3. **`ProjectListView`، `ProjectDetailView`، `ProjectFeaturedView` و `ProjectByTypeView`:**
   - برای کاربران غیر از `IsContentManager`، پروژه‌های دارای `status="cancelled"` با `exclude(status="cancelled")` حذف می‌شوند.

---

## ۹. تغییرات هم‌ترازی RBAC فرانت‌اند (Frontend RBAC Consistency Changes)

1. **`CONTENT_MANAGER_ROLES` در `admin-permissions.ts`:**
   - محدود به `['super_admin', 'website_admin', 'content_manager']` (حذف `seo_manager`).
2. **`AdminDashboardPage` در `admin/page.tsx`:**
   - `canWriteContent = canManageContent(role)` جایگزین `canManageProductCategories(role)` شد؛ بنابراین `product_manager` فقط دکمه‌های محصول و دسته‌بندی محصول را می‌بیند و `seo_manager` هیچ دکمه نوشتن محتوا یا استودیوی صفحه اصلی نمی‌بیند.
3. **`adminNavSections` در `navigation.ts`:**
   - محصولات و دسته‌بندی محصولات: `['super_admin', 'website_admin', 'content_manager', 'product_manager']`
   - استودیوی صفحه اصلی، مقالات، خدمات، پروژه‌ها، کتابخانه رسانه: `['super_admin', 'website_admin', 'content_manager']`
   - گالری، دسته‌بندی مقالات، برچسب‌ها: `['super_admin', 'website_admin']`
   - داشبورد سئو: `['super_admin', 'website_admin', 'seo_manager', 'content_manager', 'analyst']`
   - پیام‌های تماس: `['super_admin', 'website_admin', 'support_manager']`
   - درخواست‌های پروژه: `['super_admin', 'website_admin', 'support_manager', 'engineer']`
   - مدیریت کاربران و تنظیمات سایت: `['super_admin']`
   - گزارش فعالیت‌ها: `['super_admin', 'website_admin', 'analyst']`
   - داشبورد ادمین و اعلان‌های شخصی: تمام ۸ نقش داخلی ادمین (`ADMIN_SHELL_ROLES`).

---

## ۱۰. تست‌های اضافه‌شده یا به‌روزرسانی‌شده (Test Cases Added or Updated)

- **بک‌اند (`test_phase12_37_security_rbac_remediation.py` — ۳۲ تست):**
  - `TestPhase1237ArticleVisibility`: تست ۷ نقش غیرمجاز/مهمان روی لیست عمومی، لیست ادمین، `?status=draft`، `?search=...` و جزئیات (slug و UUID) + تایید دسترسی ۳ نقش `IsContentManager`.
  - `TestPhase1237ServiceVisibility`: تست ۷ نقش غیرمجاز/مهمان روی لیست، فیلتر `?status=inactive`، جست‌وجو و جزئیات + تایید دسترسی ۳ نقش `IsContentManager`.
  - `TestPhase1237ProjectVisibility`: تست ۷ نقش غیرمجاز/مهمان روی لیست، لیست ادمین، `featured`، `by-type`، فیلتر `?status=cancelled`، جست‌وجو و جزئیات + تایید دسترسی ۳ نقش `IsContentManager`.
  - `TestPhase1237RoleConsistencyBackend`: تایید `403 Forbidden` برای `seo_manager` روی `/api/v1/admin/homepage/` و `preview-tokens/` و برای `product_manager` روی ایجاد مقاله/خدمت/پروژه و آپلود رسانه.
- **فرانت‌اند:**
  - به‌روزرسانی `admin-permissions.test.ts` (تست‌های `canManageHomepage`، `canManageContent` و `services`/`projects`).
  - ایجاد `phase-12-37-rbac-consistency.test.tsx` (۵ تست برای `roles` در `adminNavSections`، فیلتر سایدبار برای `product_manager`، `seo_manager`، `analyst`، `engineer`، `customer` و دکمه‌های سریع داشبورد).

---

## ۱۱. نتایج کامل تست‌ها و بیلد (Full Test and Build Results)

| بررسی | دستور اجراشده | نتیجه پایه (فاز ۱۲.۳۶) | نتیجه نهایی (فاز ۱۲.۳۷) |
|---|---|---|---|
| **تست‌های بک‌اند (`pytest`)** | `python -m pytest` (در `AbrEnergy/`) | `339 passed` | **`371 passed` (۰ خطا، در `11.30s`)** |
| **تست‌های فرانت‌اند (`Vitest`)** | `npm test -- --run` (در `abr-energy-frontend/`) | `102 files, 763 passed` | **`103 files, 768 passed` (۰ خطا، در `42.53s`)** |
| **بررسی تایپ TypeScript** | `npm run typecheck` | `PASS (0 errors)` | **`PASS (0 errors)`** |
| **بررسی ESLint** | `npm run lint` | `PASS (0 errors, 43 warnings)` | **`PASS (0 errors, 43 warnings)`** |
| **بیلد تولیدی Next.js** | `npm run build` | `PASS` | **`PASS` (کامپایل موفق در `12.9s`)** |

---

## ۱۲. رفتار قبل و بعد برای هر مورد اصلاح‌شده (Before/After Behavior)

| مورد | رفتار قبل از اصلاح | رفتار بعد از اصلاح |
|---|---|---|
| **مقالات `draft`/`scheduled`** | هر کاربر لاگین‌شده (`customer` و ...) با `GET` به پیش‌نویس‌ها دسترسی داشت | فقط `super_admin`، `website_admin` و `content_manager` دسترسی دارند؛ سایرین `404` / لیست بدون پیش‌نویس می‌گیرند |
| **خدمات `inactive`** | هر کاربر لاگین‌شده خدمات غیرفعال را در لیست و جزئیات می‌دید | فقط `IsContentManager` دسترسی دارد؛ سایرین `404` / فقط `active` می‌بینند |
| **پروژه‌های `cancelled`** | پروژه‌های لغوشده در همه اندپوینت‌های پروژه برای عموم قابل مشاهده بود | پروژه‌های `cancelled` برای غیرمدیران محتوا مخفی است و در جزئیات `404` برمی‌گرداند |
| **استودیوی صفحه اصلی برای `seo_manager`** | فرانت‌اند اجازه ورود و ویرایش می‌داد ولی ذخیره با `403` خطا می‌خورد | `canManageHomepage('seo_manager') === false`؛ دکمه و لینک سایدبار مخفی و بک‌اند همچنان `403` |
| **عملیات محتوا برای `product_manager`** | داشبورد ادمین دکمه‌های ایجاد مقاله/خدمت/پروژه/رسانه را نشان می‌داد ولی بک‌اند `403` می‌داد | دکمه‌ها و لینک‌های سایدبار مخفی هستند و `product_manager` فقط ابزارهای محصول را می‌بیند |
| **سایدبار ادمین (`navigation.ts`)** | اکثر لینک‌ها بدون `roles` به همه ۸ نقش داخلی نمایش داده می‌شدند | هر لینک دقیقاً مطابق مجوز بک‌اند خود فقط برای نقش‌های مجاز نمایش داده می‌شود |

---

## ۱۳. ریسک‌ها و محدودیت‌های باقی‌مانده (Remaining Risks and Limitations)

- اجرای تست‌های Playwright E2E در مرورگر زنده در این فاز اجرا نشد (پوشش رگرسیون از طریق تست‌های API واقعی Django `APIClient` و تست‌های واحد/کامپوننت `Vitest` تامین شده است).
- موارد خارج از محدوده مانند ارسال واقعی ایمیل در `forgot-password` (`UX-AUTH-06`)، نمایش واحد پول در صفحه تاریخچه محاسبات (`UX-CALC-03`) و موتور ماشین‌حساب خورشیدی (`UX-CALC-07`) همچنان در وضعیت قبلی باقی مانده‌اند.

---

## ۱۴. موارد خارج از محدوده فاز (Explicit Out-of-Scope Items)

- بازطراحی ظاهری (UI/UX Redesign) یا تغییر استایل صفحات
- افزودن نقش‌ها یا سیستم مجوزدهی جدید
- هرگونه تغییر در موتور ماشین‌حساب خورشیدی (همچنان `PENDING CLIENT INPUT`)
- پیاده‌سازی سرویس ایمیل بازیابی رمز عبور (`forgot-password`)
- تغییرات استقرار تولیدی (`docker-compose.prod.yml` / TLS / بکاپ)

---

## ۱۵. ارزیابی نهایی امنیتی (Final Security Assessment)

در محدوده فاز ۱۲.۳۷، **تمامی نشت‌های تاییدشده محتوای منتشرنشده و ناهماهنگی‌های RBAC فرانت‌اند/بک‌اند به‌طور کامل برطرف شدند**. بک‌اند به‌عنوان منبع حقیقت مجوزدهی باقی مانده است، تست‌های رگرسیون جدید تمام نقش‌ها و مسیرهای دور زدن (فیلتر وضعیت، جست‌وجو، جزئیات با slug و UUID) را پوشش می‌دهند، و هیچ رگرسیونی در قابلیت‌های مشروع مدیران یا مشتریان ایجاد نشده است.

---

## ۱۶. پیشنهاد فاز بعدی (Recommended Next Phase)

بر اساس نقشه راه پروژه، فاز بعدی پیشنهادی **فاز تحول بصری و تجربه کاربری (Visual UI/UX Transformation)** است که با استناد به مراجع بصری واقعی، اسکرین‌شات‌های قبل/بعد مرورگر و اصلاح موارد باقی‌مانده ظاهری/بومی‌سازی (`UX-L10N-08`) انجام شود؛ و پس از دریافت مشخصات رسمی کارفرما، فاز اختصاصی پیاده‌سازی موتور ماشین‌حساب خورشیدی اجرا گردد.
