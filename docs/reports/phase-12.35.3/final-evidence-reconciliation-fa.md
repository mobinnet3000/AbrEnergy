# تطبیق و راستی‌آزمایی نهایی شواهد فاز 12.35.3 (Final Evidence Reconciliation)

**پروژه:** ابرانرژی (AbrEnergy)  
**فاز:** 12.35.3 — بازبینی فقط‌خواندنی و تطبیق شواهد (Read-Only Evidence Reconciliation)  
**تاریخ ارزیابی:** ۲۲ آبان ۱۴۰۵ (12 نوامبر 2026)  
**شاخه و کامیت پایه:** `master` @ `161bec01a7759a7913d2c3c61c2e27a656166bbf`  
**نتیجه بازبینی:** **`GO WITH LIMITATIONS`** (با درج دقیق انحرافات ماتریس‌ها، شکاف‌های زیرساخت استقرار و وضعیت **`NOT VERIFIED`** برای Backup & Recovery)

---

## ۱. خلاصه اجرایی حکم (Executive Verdict)

بررسی مستقل، فقط‌خواندنی و کد-محور بر روی سورس‌کد بک‌اند، فرانت‌اند، اسکریپت‌های ممیزی، پیکربندی استقرار و خروجی‌های خام آزمون‌ها نشان می‌دهد که **نتیجه کلی `GO WITH LIMITATIONS` برای کیفیت کارکردی هسته نرم‌افزار و مهار آسیب‌پذیری‌های اصلی (IDOR، آپلود فایل، و دفاع چندلایه XSS روی رندر) پشتیبانی می‌شود**؛ با این حال، در گزارش‌های پیشین (`phase-12.35.2` و `phase-12.35.3`) **مغایرت‌های مشخصی** در جزئیات ماتریس RBAC، دامنه دسترسی `GET` برخی اندپوینت‌های اشتراکی محتوا، نام فایل sanitizer فرانت‌اند، وجود باقیمانده تست در `abrenv_db` از فاز 12.35.2، سرویس‌های `docker-compose.prod.yml` و قالب لاگ‌های خلاصه‌شده وجود دارد که در این سند بدون کوچک‌ترین پنهان‌کاری مستند و اصلاح می‌گردند.

وضعیت **Backup & Recovery** به دلیل نبود هیچ‌گونه اجرای واقعی پشتیبان‌گیری، نبود اسکریپت یا آزمون بازیابی (Restore) و نبود زمان‌بندی خودکار، صراحتاً **`NOT VERIFIED`** باقی می‌ماند.

---

## ۲. تطبیق RBAC و مغایرت‌های کشف‌شده (RBAC Discrepancies & Authoritative Results)

بازرسی مستقیم [AbrEnergy/apps/users/api/v1/permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py)، تمامی ۹۵ مسیر [AbrEnergy/config/api_v1.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/api_v1.py)، گاردهای فرانت‌اند در [abr-energy-frontend/src/lib/admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts)، منوی کناری در [abr-energy-frontend/src/config/navigation.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/config/navigation.ts) و صفحات پنل مدیریت نتایج زیر را اثبات کرد:

### ۲.۱ بررسی موارد چهارگانه الزامی

1. **`content_manager` → محصولات (`products` & `product-categories`):**
   - **بک‌اند:** کلاس‌های `AdminProductListView`, `AdminProductDetailView`, `AdminProductDuplicateView`, `AdminCategoryListView`, `AdminCategoryDetailView`, `AdminCategoryDuplicateView`, `AdminAttributeDefinitionView` در [apps/products/api/v1/views/products.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/products/api/v1/views/products.py) از `permission_classes = [IsAuthenticated, IsProductManager]` استفاده می‌کنند. کلاس `IsProductManager` در [permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py#L49-L61) صراحتاً شامل `UserRole.CONTENT_MANAGER` است.
   - **فرانت‌اند:** `PRODUCT_MANAGER_ROLES` در [admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts#L34-L49) شامل `'content_manager'` است.
   - **تطبیق گزارش‌ها:** `phase-12.35.2/role-permission-matrix.md` و `phase-12.35.3/authoritative-rbac-matrix.md` دسترسی `content_manager` به محصولات را **مجاز** ثبت کرده‌اند (صحیح)؛ در حالی که جدول متن فارسی گزارش `phase-12.35.2-security-evidence-crud-verification-fa.md` (سطر ۷۹) به اشتباه `❌ 403` نوشته بود.

2. **`product_manager` → محصولات:**
   - **بک‌اند و فرانت‌اند:** هر دو لایه `IsProductManager` و `PRODUCT_MANAGER_ROLES` نقش `product_manager` را برای CRUD محصولات و دسته‌بندی محصولات تایید می‌کنند.
   - **نکته رسانه‌ای مرتبط:** `MediaUploadView` و `MediaListView` در [apps/media_manager/api/v1/views/media.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/media_manager/api/v1/views/media.py#L16-L40) دارای `permission_classes = [IsContentManager]` هستند؛ بنابراین `product_manager` روی `POST /api/v1/media/upload/` و `GET /api/v1/media/` با `403 Forbidden` مواجه می‌شود و صرفاً می‌تواند از فیلدهای آپلود/مدیریت درون سریالایزر محصول استفاده کند.

3. **`product_manager` → مقالات، خدمات و پروژه‌ها (`articles` / `services` / `projects`):**
   - **بک‌اند (`POST` / `PUT` / `PATCH` / `DELETE`):** کلاس‌های `ArticleListView`, `ArticleDetailView` ([article.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/articles/api/v1/views/article.py#L30-L33))، `ServiceListView`, `ServiceDetailView` ([service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/services/api/v1/views/service.py#L25-L28)) و `ProjectListView`, `ProjectDetailView` ([project.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/projects/api/v1/views/project.py#L24-L27)) برای متدهای نوشتاری `[IsAuthenticated(), IsContentManager()]` را اعمال می‌کنند. چون `IsContentManager` شامل `product_manager` نیست، هرگونه ایجاد/ویرایش/حذف توسط `product_manager` با **`403 Forbidden`** مسدود می‌شود.
   - **شکاف مهم در متد `GET` (مغایرت با جدول‌های قبلی):** این شش کلاس بین مسیرهای عمومی (`/api/v1/articles/`, `/services/`, `/projects/`) و مسیرهای ادمین (`/api/v1/admin/articles/`, `/admin/services/`, `/admin/projects/`) **مشترک** هستند و متد `get_permissions()` در آن‌ها برای `GET` مقدار `[AllowAny()]` برمی‌گرداند! علاوه بر این، در `ArticleListView.get_queryset()` و `ServiceListView.get_queryset()` شرط فیلتر `status="published"` / `"active"` فقط وقتی `not self.request.user.is_authenticated` اعمال می‌شود (و در `ProjectListView` حتی این فیلتر هم وجود ندارد). در نتیجه، **هر کاربر احرازهویت‌شده از جمله `customer` یا `product_manager` در متد `GET /api/v1/admin/articles/` یا `GET /api/v1/articles/` نه تنها `403` نمی‌گیرد، بلکه `200 OK` دریافت کرده و به رکوردهای غیرمنتشر (`draft`/`scheduled`/`inactive`) نیز دسترسی خواندن دارد.**

4. **`website_admin` → تمامی ماژول‌های مرتبط:**
   - **مجاز در بک‌اند:** `IsAdminUser`, `IsContentManager`, `IsProductManager`, `IsSupportManager`, `IsSEOManager`, `IsSeoAccess`, `IsActivityLogViewer`, `IsEngineer`, `IsStaffOrAnalyst`, `IsOwner` همگی شامل `UserRole.WEBSITE_ADMIN` هستند (به علاوه ماژول‌های `CategoryListCreateView`, `TagListCreateView`, `ServiceCategoryListView`, `GalleryCategoryListView`, `GalleryAdminListView`, `GalleryAdminDetailView`, `MediaDetailView (DELETE)`, `cleanup_temp_media`, `AdminCalculationHistoryView` که از `IsAdminUser` استفاده می‌کنند).
   - **مسدود (`403 Forbidden`):** سه حوزه انحصاراً با `IsSuperAdmin` محافظت می‌شوند:
     - `SiteSettingsAdminView` (`/api/v1/admin/site-config/`)
     - `UserListView`, `UserDetailView`, `change_user_role` (`/api/v1/admin/users/...`)
     - `dashboard_stats` (`/api/v1/admin/dashboard/stats/`)

### ۲.۲ جدول کامل مغایرت‌های ثبت‌شده در ماتریس‌های 12.35.2 و 12.35.3

| ماژول / اندپوینت | فایل منبع و کلاس واقعی | متد و پرمیشن موثر | ادعای قبلی (`12.35.2` / `12.35.3`) | واقعیت کد منبع |
|---|---|---|---|---|
| **سوابق محاسبات ادمین** (`/api/v1/admin/calculator/history/`) | `apps/calculator/api/v1/views/calculator.py` (`AdminCalculationHistoryView`) | `GET`: `IsAdminUser` (`super_admin`, `website_admin`) | `12.35.2`: همه نقش‌های پرسنلی مجاز؛ `12.35.3`: فقط `super_admin` و `403` برای `website_admin` | هر دو نادرست؛ **`super_admin` و `website_admin`** مجاز و مابقی `403` |
| **سئو ادمین** (`/api/v1/admin/seo/...`) | `apps/core/api/v1/views/seo.py` (`IsSeoAccess`) | `GET/HEAD/OPTIONS`: +`analyst`؛ Write: `super_admin`, `website_admin`, `content_manager`, `seo_manager` | هر دو گزارش برای `analyst` مقدار `❌ 403` نوشته بودند | `analyst` مجاز به **خواندن (`GET`)** است (`200 OK`) و در نوشتن `403` می‌گیرد |
| **دسته‌بندی مقالات، تگ‌ها، دسته‌بندی خدمات و گالری** | `Article/Service/Gallery` Category/Tag views و `GalleryAdminListView` | `GET` (عمومی بجز گالری ادمین): `AllowAny`؛ Write (و گالری ادمین): `IsAdminUser` | گزارش‌ها به طور کلی برای محتوا دسترسی `content_manager` فرض کرده بودند | `content_manager` روی این زیرمنابع نوشتاری با **`403 Forbidden`** مسدود است (فقط `super_admin` و `website_admin`) |
| **داشبورد نمای کلی** (`/api/v1/admin/dashboard/overview/`) | `apps/core/api/v1/views/site.py` (`dashboard_overview`) | `GET`: `IsContentManager \| IsSupportManager` | - | مجاز برای `super_admin`, `website_admin`, `content_manager`, `support_manager` |
| **گاردهای فرانت‌اند در برابر بک‌اند** | `admin/content/homepage/page.tsx` و `admin/page.tsx` و `config/navigation.ts` | UI از `canManageHomepage` (`+seo_manager`) و `canWriteContent = canManageProductCategories` (`+product_manager`) استفاده می‌کند | همگام‌سازی کامل ادعا شده بود | `seo_manager` در صفحه اصلی و `product_manager` در Quick Actions دکمه نوشتن می‌بینند، اما بک‌اند آن‌ها را با `403` رد می‌کند؛ همچنین اکثر لینک‌های سایدبار فاقد فیلتر `roles` هستند |
| **کاتالوگ عمومی محصولات** (`/api/v1/products/`) | `apps/products/api/v1/views/products.py` (`ProductListView`) | `GET`: `AllowAny` | `12.35.2/role-permission-matrix.md` سطر ۱۱ به اشتباه برای Anonymous مقدار `❌ 401` نوشته بود | عمومی و مجاز (`200 OK`) |

---

## ۳. نتیجه‌گیری ایزولاسیون پایگاه داده (Database Isolation Conclusion)

بررسی فایل‌های [AbrEnergy/config/settings/base.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/base.py)، [dev.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/dev.py)، [test.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/test.py)، [pytest.ini](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/pytest.ini)، [scripts/inspect_db_isolation.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/scripts/inspect_db_isolation.py)، [abr-energy-frontend/e2e/auth-token.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/auth-token.ts) و کوئری‌های فقط‌خواندنی PostgreSQL:

1. **موتور و شناسه‌ها:**
   - موتور فعال: `django.db.backends.postgresql` روی `localhost:5432` با کاربر `postgres`.
   - دیتابیس توسعه (`config.settings.dev` / `base.py`): `abrenv_db`.
   - دیتابیس تست (`config.settings.test`): `NAME = "abrenv_test"` که رانر `pytest-django` به صورت خودکار به `test_abrenv_test` نگاشت می‌کند.
2. **ایزولاسیون Pytest و اسکریپت‌های ممیزی:**
   - `pytest.ini` تنظیم `DJANGO_SETTINGS_MODULE = config.settings.test` و `addopts = --reuse-db --nomigrations -v` را اعمال می‌کند؛ بنابراین تمام ۳۳۹ تست Pytest منحصراً روی `test_abrenv_test` اجرا شده‌اند.
   - اسکریپت `scripts/audit_idor_scenarios.py` صراحتاً `TEST_DB_NAME = "test_abrenv_test"` و `config.settings.test` را تنظیم و در پایان کاربران `_test@abrenv.com` را پاک می‌کند. اسکریپت‌های XSS و File Upload نوشتاری روی دیتابیس ندارند.
   - وضعیت فعلی `test_abrenv_test`: **۵۴ جدول**، **۰ کاربر پایدار**.
3. **توضیح تفاوت ۵۵ در برابر ۵۴ جدول:**
   - استعلام مستقیم `information_schema.tables` تایید کرد که اختلاف فقط یک جدول است: **`django_migrations`**. این جدول در `abrenv_db` (ایجادشده با `manage.py migrate`) حضور دارد اما در `test_abrenv_test` وجود ندارد زیرا `pytest.ini` از فلگ `--nomigrations` استفاده می‌کند.
4. **اتصال واقعی Playwright E2E به `abrenv_db` (تصحیح ادعای مطلق قبلی):**
   - برخلاف تست‌های Pytest، سرور محلی `manage.py runserver` و فایل کمکی `abr-energy-frontend/e2e/auth-token.ts` (`python manage.py shell`) با تنظیمات پیش‌فرض `manage.py` (`config.settings.dev`) اجرا می‌شوند؛ یعنی **آزمون‌های مرورگر Playwright مستقیماً روی `abrenv_db` اجرا شده‌اند.**
   - تست `phase-12.35.3-browser-crud.spec.ts` پس از اجرا، رکوردهای دسته‌بندی (`b7ad2e0e-...`) و مقاله (`c1bed33f-...`) خود را به طور کامل از `abrenv_db` حذف کرد (`count = 0`).
   - با این حال، در بازرسی فقط‌خواندنی `abrenv_db` مشخص شد که **۱ مقاله تستی یتیم از اجرای قبلی فاز 12.35.2** با شناسه `8f64fe3c-a438-48b5-92d0-98b498eb1e12` و عنوان `مقاله تستی فاز 781496` همچنان در جدول `articles_article` باقی مانده (مجموع مقالات: ۷ عدد)، و ۹ ردیف در `core_activitylog` ثبت شده است. تعداد کاربران `users_user` در `abrenv_db` برابر با ۴ کاربر توسعه و تعداد دسته‌بندی محصولات برابر با ۲۳ عدد بدون تغییر است.

---

## ۴. تطبیق شواهد ضد XSS و امنیت رسانه (XSS & Media Implementation Evidence)

بازرسی کل کدهای فرانت‌اند و بک‌اند موارد زیر را تایید و نام‌گذاری‌های متناقض قبلی را رفع کرد:

1. **رفع تناقض مسیر فایل‌های Sanitizer:**
   - **بک‌اند:** مسیر واقعی [AbrEnergy/apps/core/sanitizer.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/core/sanitizer.py) است (مسیر ادعایی `apps/common/utils/sanitizer.py` در گزارش 12.35.2 وجود ندارد). تابع `clean_html()` با لیست سفید `bleach` در متد `save()` مدل‌های `ArticleTranslation`, `ProductCategoryTranslation`, `ProductTranslation`, `ProjectTranslation`, و `ServiceTranslation` فراخوانی می‌شود.
   - **فرانت‌اند:** مسیر واقعی [abr-energy-frontend/src/lib/sanitize.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/sanitize.ts) است (در هر دو گزارش `12.35.2` و `12.35.3/security-release-audit.md` به اشتباه `src/lib/sanitizer.ts` نوشته شده بود). تابع `sanitizeHtml()` از `DOMPurify.sanitize` با `ALLOWED_URI_REGEXP` سخت‌گیرانه استفاده می‌کند.
2. **بازرسی هر ۸ رخداد واقعی `dangerouslySetInnerHTML` در فرانت‌اند:**
   - گزارش اصلی `12.35.2` نام کامپوننت‌های نادرستی (`rich-text-editor.tsx`, `article-card.tsx`, `json-ld.tsx`, `dialog.tsx`) را ذکر کرده بود. رخدادهای واقعی در کد منبع به شرح زیر است:
     1. [src/app/layout.tsx:30](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/layout.tsx#L30): اسکریپت ایستا برای خواندن `locale` از `localStorage` و تنظیم `lang`/`dir` (بدون ورودی کاربر).
     2. [src/app/[locale]/(public)/articles/[slug]/page.tsx:257](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/articles/%5Bslug%5D/page.tsx#L257): رندر `contentWithIds` که از `sanitizeHtml(article.content || '')` عبور کرده و سپس با regex یک ویژگی `id` به تگ‌های `h2`/`h3` اضافه می‌کند.
     3. [src/app/[locale]/(public)/products/category/[slug]/category-client.tsx:234](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/category/%5Bslug%5D/category-client.tsx#L234): رندر `sanitizeHtml(category.content ?? '')`.
     4. [src/app/[locale]/(public)/products/[slug]/product-detail-client.tsx:61](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/%5Bslug%5D/product-detail-client.tsx#L61): خروجی JSON-LD داخل `<script type="application/ld+json">` با فرار کاراکتر `JSON.stringify(data).replace(/</g, '\\u003c')`.
     5. [src/app/[locale]/(public)/products/[slug]/product-detail-client.tsx:246](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/%5Bslug%5D/product-detail-client.tsx#L246): رندر `sanitizeHtml(product.description ?? '')`.
     6. [src/app/[locale]/(public)/products/[slug]/product-detail-client.tsx:255](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/products/%5Bslug%5D/product-detail-client.tsx#L255): رندر `sanitizeHtml(product.features ?? '')`.
     7. [src/app/[locale]/(public)/projects/[slug]/page.tsx:214](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/projects/%5Bslug%5D/page.tsx#L214): رندر `sanitizeHtml(project.description || '')`.
     8. [src/app/[locale]/(public)/services/[slug]/page.tsx:192](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/services/%5Bslug%5D/page.tsx#L192): رندر `sanitizeHtml(service.description || '')`.
   - هر ۵ صفحه و کامپوننت رندر محتوای غنی دارای دایرکتیو `'use client'` هستند و داده‌ها را پس از لود کلاینت با `DOMPurify` پاکسازی می‌کنند.
3. **آپلود و سرو رسانه ([media.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/media_manager/api/v1/serializers/media.py) و [models.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/media_manager/models.py)):**
   - پسوندهای مجاز فقط `jpg, jpeg, png, webp, pdf` (فرمت `svg` مسدود است)؛ هدر جادویی `%PDF-` (۵ بایت) و ساختار تصویر با `Image.open().verify()` بررسی و فایل با نام `{subfolder}/{uuid}.{ext}` (یا `documents/{uuid}.{ext}`) ذخیره می‌شود.
4. **چرا نمی‌توان ادعای ریسک صفر XSS کرد (ریسک‌های باقیمانده):**
   - نگهداری توکن‌های JWT در `localStorage` به این معناست که در صورت هرگونه XSS آتی، توکن‌ها در دسترس اسکریپت خواهند بود.
   - دستکاری رشته‌ای `.replace()` پس از `sanitizeHtml()` در صفحه جزئیات مقاله، اگرچه محدود به الگوی `h2/h3` است، اما از نظر اصل «عدم تغییر HTML پس از Sanitization» یک نقطه نیازمند مراقبت است.
   - فایل `sanitize.ts` متکی به `dompurify` سمت مرورگر است (نه `isomorphic-dompurify`)؛ در حال حاضر به دلیل `'use client'` و لود داده با `useQuery` مشکل SSR ایجاد نمی‌کند، اما نباید در Server Component استفاده شود.

---

## ۵. وضعیت راستی‌آزمایی پشتیبان‌گیری و بازیابی (Backup & Recovery Verification)

بازرسی فایل‌های [AbrEnergy/scripts/backup_db.sh](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/scripts/backup_db.sh)، [AbrEnergy/scripts/backup_media.sh](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/scripts/backup_media.sh)، [AbrEnergy/docker-compose.prod.yml](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/docker-compose.prod.yml)، [AbrEnergy/docker/Dockerfile](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/docker/Dockerfile) و [AbrEnergy/config/celery.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/celery.py) نشان داد:

| معیار راستی‌آزمایی | وضعیت واقعی | شواهد |
|---|---|---|
| **آیا فایل پشتیبان واقعی ایجاد شده؟** | **خیر** | هیچ فایل بکاپی یا لاگ اجرای `backup_db.sh` / `backup_media.sh` وجود ندارد. |
| **آیا عملیات بازیابی (Restore) اجرا شده؟** | **خیر** | هیچ اسکریپت `restore` یا گزارش اجرای بازیابی در مخزن وجود ندارد. |
| **آیا دیتابیس بازیابی‌شده به طور مستقل بررسی شده؟** | **خیر** | بازیابی اجرا نشده است. |
| **آیا رویه خودکارسازی شده یا صرفاً مستند است؟** | **مستندسازی / اسکریپت خام بدون زمان‌بندی** | اسکریپت‌های `backup_db.sh` و `backup_media.sh` وجود دارند، اما هیچ Cron Job یا تسک زمان‌بندی در `celery.py` یا `docker/` به آن‌ها متصل نیست. |
| **آیا زمان‌بندی بکاپ پروداکشن پیکربندی شده؟** | **خیر (معلق)** | علاوه بر نبود زمان‌بندی، بازرسی کد نشان داد: در `Dockerfile` (`python:3.12-slim`) پکیج `postgresql-client` (`pg_dump`) نصب نشده، `backup_db.sh` فاقد `mkdir -p` و `PGPASSWORD` است و مسیر مونت `db_backups` بین کانتینر `db` (`/backups`) و `django` (`/app/backups`) متفاوت است. |

**حکم صریح بخش پشتیبان‌گیری و بازیابی:** **`NOT VERIFIED`** (بدون تغییر و بدون تبدیل به PASS).

---

## ۶. تطبیق دقیق آمار و لاگ‌های آزمون‌ها (Test-Count Reconciliation)

با تطبیق فایل‌های خلاصه در `docs/reports/phase-12.35.3/raw-logs/` با خروجی‌های مستقیم و کامل ابزارها در سیستم (`.system_generated/steps/`):

| سوئیت آزمون | ادعای گزارش `12.35.3` | خروجی واقعی و مستقیم رانر | وضعیت تطبیق و نکات کیفی |
|---|---|---|---|
| **Backend Pytest** | ۳۳۹ پاس / ۰ خطا (`8.39s`) | `339 passed in 8.39s` (خروجی کامل در `steps/182/output.txt`) | **تعداد تایید شد.** نکته: فایل `raw-logs/backend-pytest.log` به صورت خلاصه دستی ذخیره شده و حاوی ۸۶ سطر نام تست است نه کل ۳۳۹ سطر stdout. |
| **Frontend Vitest** | ۷۶۳ پاس در ۱۰۲ فایل (`42.86s`) | `Test Files 102 passed (102)`, `Tests 763 passed (763)` (خروجی در `steps/170/output.txt`) | **تعداد تایید شد.** نکته اصلاحی: فایل `raw-logs/frontend-vitest.log` به اشتباه سطر `- sanitize.test.ts: passed` را ذکر کرده بود، در حالی که فایل `sanitize.test.ts` در `src/lib/` وجود ندارد. |
| **TypeScript Typecheck** | ۰ خطا (`tsc --noEmit`) | خروج با کد `0` و بدون خطای تایپ (`steps/174/output.txt`) | **تایید شد.** |
| **ESLint** | ۰ خطا، ۴۱ هشدار | `41 problems (0 errors, 41 warnings)` (`steps/174/output.txt`) | **تایید شد.** |
| **Next.js Production Build** | موفق، ۶.۸s، ۵۸ مسیر | کامپایل موفق در ۶.۸s، تولید بیلد صفحات (`steps/178/output.txt`) | **تایید شد.** |
| **Playwright E2E** | ۱۷ تست (۳ CRUD + ۱۴ Admin) | `phase-12.35.3-browser-crud.spec.ts` (**۳ تست مجزا** در `26.5s`) + `phase-12.35-admin-e2e.spec.ts` (**۱۴ تست مجزا** در `31.4s`) = **۱۷ تست متمایز** | **تایید شد.** ۳ تست CRUD **علاوه بر** ۱۴ تست ادمین هستند و تکراری نیستند. سایر فایل‌های `e2e/` (`smoke.spec.ts`, `overlay-scenarios.spec.ts`, `admin-dashboard-audit.spec.ts`, `phase-12.35.2-real-crud.spec.ts`) جزو این ۱۷ تست نبودند. |

**تاکید فنی:** عبور این آزمون‌ها کیفیت واحدها و جریان‌های آزمایش‌شده را نشان می‌دهد، اما **به‌تنهایی آمادگی استقرار عملیاتی (Production Readiness) را اثبات نمی‌کند** (زیرا تست‌های زیرساخت، بازیابی بکاپ و SSL زنده در محیط محلی اجرا نشده‌اند).

---

## ۷. یکپارچگی گیت و وضعیت مخزن (Git Integrity)

بررسی فقط‌خواندنی وضعیت فعلی مخزن:
- **شاخه فعال:** `master` (ادعای `main` در فاز 12.35.2 رسماً رد شده باقی می‌ماند).
- **کامیت HEAD:** `161bec01a7759a7913d2c3c61c2e27a656166bbf`.
- **شاخه ریموت ردیابی‌شده:** `origin/master` (همگام با HEAD).
- **وضعیت درخت کاری (Working Tree):**
  - ۳۲ فایل ردگیری‌شده دارای تغییرات از پیش موجود (مربوط به فازهای قبل، بدون هیچ تغییر جدید کد برنامه در فاز 12.35.3 و مرحله تطبیق).
  - تحویلی‌های فاز 12.35.3 همگی موجودند: ۱۰ فایل گزارش مارک‌داون، ۱۰ اسکرین‌شات در `screenshots/`، ۵ فایل در `raw-logs/`، و این سند تطبیق نهایی.
  - هیچ تغییر غیرمنتظره‌ای در سورس‌کد برنامه رخ نداده است.

---

## ۸. ریسک‌های باقیمانده و شکاف‌های زیرساخت استقرار (Remaining Risks)

1. **پشتیبان‌گیری و بازیابی تاییدنشده (`NOT VERIFIED`):** اسکریپت `backup_db.sh` بدون `postgresql-client` در Dockerfile و بدون زمان‌بندی خودکار، خطر از دست رفتن داده در پروداکشن دارد.
2. **شکاف‌های `docker-compose.prod.yml` و `nginx.conf`:** برخلاف ادعای `production-readiness-matrix.md` سطر ۴۵، فایل `AbrEnergy/docker-compose.prod.yml` فاقد سرویس `frontend` (Next.js) است و `nginx.conf` هنوز بلاک TLS روی پورت `443` ندارد (در حالی که `production.py` مقدار `SECURE_SSL_REDIRECT=True` دارد).
3. **افشای رکوردهای غیرمنتشر در `GET` برای کاربران احرازهویت‌شده:** به دلیل استفاده مشترک از `ArticleListView`/`ServiceListView`/`ProjectListView` با `AllowAny` روی `GET` و بررسی ناکافی نقش در `get_queryset()`، کاربر `customer` یا `product_manager` در صورت ارسال `GET` به لیست مقالات/خدمات/پروژه‌ها می‌تواند موارد `draft`/`inactive` را بخواند (امکان ویرایش/حذف ندارد).
4. **نگهداری توکن JWT در `localStorage`:** ریسک سرقت سشن در صورت بروز XSS (نیازمند مهاجرت آتی به الگوی BFF با کوکی `HttpOnly`).
5. **همگام‌سازی جزئی گاردهای UI و بک‌اند:** دکمه‌های نوشتن برای `seo_manager` در صفحه اصلی و `product_manager` در داشبورد ادمین قابل مشاهده است و در بک‌اند با `403` رد می‌شود.
6. **رکورد یتیم فاز 12.35.2 در `abrenv_db`:** وجود یک مقاله آزمایشی (`8f64fe3c-a438-48b5-92d0-98b498eb1e12`) در دیتابیس توسعه محلی.

---

## ۹. تصمیم نهایی انتشار (Final Release Decision)

### **حکم نهایی تطبیق‌شده: `GO WITH LIMITATIONS`**

**توجیه دقیق تصمیم:**
- در سطح **کد کاربردی، منطق تجاری، حفاظت از دستکاری داده‌ها (RBAC نوشتاری)، مهار IDOR، امنیت آپلود فایل، دفاع رندر XSS و تست‌های رگرسیون**، تمام شواهد با نتایج قابل تکرار تایید شده‌اند و خطای مسدودکننده کارکردی در هسته نرم‌افزار وجود ندارد.
- با این وجود، **تاییدیه کامل استقرار عملیاتی منوط به پذیرش و رفع موارد زیر پیش از ترافیک واقعی کاربران است:**
  1. حفظ وضعیت **`NOT VERIFIED`** برای **Backup & Recovery** و الزام اجرای آزمایشی بکاپ و بازیابی روی سرور هدف (همراه با افزودن `postgresql-client` و زمان‌بندی Cron/Beat).
  2. تکمیل پیکربندی استقرار برای سرویس فرانت‌اند Next.js و گواهی TLS در Nginx (بلاک 443).
  3. اعمال محدودیت نقش در `get_queryset()` متدهای `GET` مقالات/خدمات/پروژه‌ها جهت پنهان‌سازی رکوردهای غیرمنتشر از کاربران غیرمدیر محتوا.
  4. برنامه‌ریزی فاز آتی برای انتقال توکن‌های احراز هویت از `localStorage` به کوکی‌های `HttpOnly` (BFF).
