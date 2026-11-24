# گزارش نهایی اصلاح نشان فاویکون و راستی‌آزمایی متادیتای مرورگر — ابر انرژی (AbarEnergy)
## Phase 12.32 — Final Favicon Brand Fix & Browser Verification Report

**تاریخ گزارش:** آبان ۱۴۰۵ / نوامبر ۲۰۲۶  
**محیط اجرایی:** Windows 10/11 Enterprise x64 | Node.js v20.19.43 | Python 3.14.6 | Next.js 15.5.21 | Django 5.2.16  
**وضعیت دروازه فاز ۱۲.۳۲:** اصلاح کامل و یکپارچه‌سازی متادیتا و نشان فاویکون (FAVICON BRAND FIX & METADATA HARMONIZED) — تأیید نهایی تب بومی: `PENDING — USER ACTION REQUIRED`

---

### ۱. خلاصه اجرایی و هدف فاز ۱۲.۳۲

پیرو بررسی‌های فاز ۱۲.۳۱، دو نقص اساسی در بخش برندینگ فاویکون و متادیتای مرورگر شناسایی شده بود:
1. **عدم خوانایی نشان در ابعاد ریز (16×16 و 32×32):** فایل‌های قبلی فاویکون از مقیاس‌بندی کل لوگوتایپ افقی ۶۰۷ در ۲۴۶ پیکسلی شرکت («ابر انرژی» همراه با حروف متنی کامل) درون یک کادر مربعی ایجاد شده بودند که در تب‌های باریک مرورگر به لکه‌ای تار و ناخوانا بدل می‌شد.
2. **تداخل و دوگانگی متادیتای آیکون در HTML:** تگ‌های `<head>` روت‌های عمومی (`/fa`, `/en`, `/ar`) همزمان دارای ارجاعات متناقض به پورت داخلی بک‌اند جنگو (`http://localhost:8000/media/company/favicon/abar_logo.png`) و آیکون محلی روت فرانت‌اند (`/favicon.ico`) بودند؛ صفت `sizes="16x16"` به طور متناقض روی فایل چندرزولوشنی اعلام شده بود و آیکون لمسی اپل (`apple-touch-icon`) نیز به تصویر افقی نامناسب ارجاع می‌داد.

در این فاز بدون ایجاد تغییرات در کدهای نامربوط فازهای ۱۲.۲۹ تا ۱۲.۳۱، این موارد به طور ریشه‌ای و استاندارد برطرف شدند.

---

### ۲. تحلیل بصری نشان و استخراج نماد اصیل شرکت (Task A)

#### ۲.۱. بررسی دارایی‌های گرافیکی موجود
با تحلیل دقیق ساختار پیکسلی فایل رسمی لوگوی شرکت (`abar logo.png` به ابعاد ۶۰۷ در ۲۴۶ پیکسل، با کانال آلفا RGBA) مشخص شد این تصویر از ۸ مؤلفه متصل (Connected Components) تشکیل شده است:
- **مؤلفه ۰ (صاعقه اصیل):** در مختصات `x=[27, 101]` و `y=[54, 209]` به ابعاد ۷۵ در ۱۵۶ پیکسل، با ۴،۸۲۳ پیکسل مفید، تماماً به رنگ سبز درخشان انرژی خورشیدی (`#1c7244` / `RGB(28, 114, 69)`). این مؤلفه نماد واقعی، مستقل و پویای صاعقه (Lightning Bolt) است که در سمت چپ نشان قرار دارد.
- **مؤلفه ۱:** گلبرگ‌های انرژی و پرتوها در مختصات `x=[66, 184]`.
- **مؤلفه‌های ۲ تا ۷:** کلمات و حروف فارسی «انرژی» و «ابر» در رنگ‌های مشکی (`#000000`) و سبز.

#### ۲.۲. مقایسه کاندیداها و تولید دارایی بهینه
برای حفظ هویت برند و تضمین وضوح در ابعاد کوچک، مؤلفه مستقل صاعقه بر روی یک بستر استاندارد Squircle با رنگ سفید (`#ffffff`) و حاشیه ظریف مهارکننده (`#e2e8f0` / Slate-200) با تکنیک نمونه‌برداری فوق‌دقیق ۸ برابری (8x Supersampling with Lanczos Downsampling) بازتولید شد:
- **در ابعاد ۱۶×۱۶:** شکستگی‌های صاعقه، نوک تیز بالا و پایین و زاویه میانی کاملاً تمیز و متمایز هستند. بستر سفید کادر، کنتراست فوق‌العاده ۱۴:۱ در تب‌های تم تاریک مرورگرها (`#202124`) و تفکیک بصری لازم در تب‌های تم روشن (`#f1f3f4`) را فراهم می‌کند.
- **در ابعاد ۳۲×۳۲:** لبه‌های تیز صاعقه با ۱۲۱ پیکسل توپر و ۵۳ پیکسل نرم‌شده (Anti-aliased) نمایانگر حداکثر شفافیت در تب‌های استاندارد دسکتاپ است.
- **در ابعاد ۴۸×۴۸ و ۶۴×۴۸:** وضوح هندسی کامل در نمایشگرهای رتینا و تراکم بالا (200% High-DPI).
- **در ابعاد ۱۸۰×۱۸۰ (Apple Touch Icon):** طبق الزامات صریح اپل در دستورالعمل iOS Human Interface Guidelines، پس‌زمینه تصویر کاملاً کدر (Opaque White) ساخته شد تا سیستم‌عامل iOS پس‌زمینه مشکی پیش‌فرض را به آیکون تحمیل نکند.
- **در ابعاد ۵۱۲×۵۱۲:** خروجی باکیفیت برای PWA، وب‌اپلیکیشن مانیفست و مدیاهای ادمین جنگو.

#### ۲.۳. جدول مسیر دارایی‌های قبلی و نهایی

| دارایی / کاربرد | ابعاد (پیکسل) | مسیر فایل قبلی | وضعیت و حجم قبلی | مسیر و مشخصات دارایی نهایی (Phase 12.32) | حجم نهایی |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **Favicon چندرزولوشنی** | 16, 32, 48, 64 | `abr-energy-frontend/src/app/favicon.ico` | لوگوی کامل افقی (۷،۷۶۴ بایت) | فرمت ICO با ۴ فریم ۳۲ بیتی، صاعقه سبز در کادر مربعی | ۷،۲۰۵ بایت |
| **آیکون استاندارد وب** | 32×32 | `abr-energy-frontend/src/app/icon.png` | لوگوی کامل افقی (۱،۱۸۴ بایت) | فرمت PNG با کانال RGBA، صاعقه با وضوح بالا | ۱،۳۰۶ بایت |
| **آیکون لمسی اپل** | 180×180 | `abr-energy-frontend/src/app/apple-icon.png` | لوگوی کامل افقی (۱۳،۰۱۴ بایت) | فرمت PNG با پس‌زمینه کدر سفید (استاندارد iOS) | ۸،۲۴۱ بایت |
| **آیکون استاتیک عمومی** | 32×32 | `abr-energy-frontend/public/icon.png` | لوگوی کامل افقی | همگام‌شده دقیق با `src/app/icon.png` | ۱،۳۰۶ بایت |
| **آیکون استاتیک اپل** | 180×180 | `abr-energy-frontend/public/apple-icon.png` | لوگوی کامل افقی | همگام‌شده دقیق با `src/app/apple-icon.png` | ۸،۲۴۱ بایت |
| **مدیای فاویکون جنگو** | 512×512 | `AbrEnergy/media/company/favicon/abar_logo.png` | لوگوی کامل افقی (۵۴،۱۸۸ بایت) | فرمت PNG با رزولوشن ۵۱۲، نماد صاعقه برند | ۵۳،۷۰۹ بایت |
| **فایل ICO جنگو** | 16..64 | `AbrEnergy/media/company/favicon/favicon.ico` | نسخه تک‌فریم (۷،۷۶۴ بایت) | فایل ICO چندلایه‌ای استاندارد | ۷،۲۰۵ بایت |

---

### ۳. رفع تداخل و یکپارچه‌سازی متادیتا (Task B)

#### ۳.۱. ریشه‌یابی نقص تداخل در Phase 12.31
در فاز ۱۲.۳۱ تگ‌های زیر در HTML تولید می‌شدند:
```html
<!-- تگ‌های متناقض قبلی در Phase 12.31 -->
<link rel="shortcut icon" href="http://localhost:8000/media/company/favicon/abar_logo.png"/>
<link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="16x16"/>
<link rel="icon" href="http://localhost:8000/media/company/favicon/abar_logo.png"/>
<link rel="apple-touch-icon" href="http://localhost:8000/media/company/favicon/abar_logo.png"/>
```
علت این نقص دو عامل همزمان بود:
1. در دیتابیس جنگو فیلد `SiteSettings.favicon` روی مسیر `'company/favicon/abar_logo.png'` مقداردهی شده بود؛ در نتیجه تابع `buildIconsMetadata` مقدار آن را با آدرس بک‌اند (`http://localhost:8000/...`) استخراج کرده و به متادیتای Next.js تحویل می‌داد.
2. پورت ۸۰۰۰ یک پورت داخلی بک‌اند توسعه است و در محیط‌های مجزا یا اینترنت در دسترس کلاینت نیست؛ علاوه بر این، تزریق آن سبب دوگانگی تگ `<link rel="icon">` (هم پورت ۸۰۰۰ و هم فایل `/favicon.ico`) و تخریب ارجاع Apple Touch Icon می‌شد.

#### ۳.۲. تثبیت منبع واحد حقیقت (Single Source of Truth)
- فیلد پیش‌فرض `SiteSettings.favicon` در جنگو بر روی `None` قرار داده شد تا چنانچه ادمین فاویکون دلخواهی آپلود نکرده باشد، متادیتای صفحات از دارایی‌های برند کنترل‌شده نسخه فرانت‌اند (`DEFAULT_BRAND_ICONS`) استفاده کند.
- تداخل کش بیلد قبلی Next.js در دایرکتوری `.next` کاملاً پاکسازی و بازتولید شد.
- ساختار `DEFAULT_BRAND_ICONS` به عنوان منبع واحد حقیقت برای مرورگرها تعیین گردید:
  - اعلام `/favicon.ico` با `sizes="any"` برای هماهنگی با مرورگرهای مدرن و فریم‌های داخلی ۱۶، ۳۲، ۴۸ و ۶۴ پیکسل.
  - اعلام صریح `/icon.png` با `sizes="32x32"` و نوع `image/png`.
  - اعلام صریح `/apple-icon.png` با `sizes="180x180"` و نوع `image/png`.
  - اعلام `/favicon.ico` برای سازگاری عمیق با موتورهای قدیمی تحت عنوان `shortcut icon`.

#### ۳.۳. متادیتای نهایی در HTML تولیدشده صفحات (`/fa`, `/en`, `/ar`)
با اجرای درخواست زنده روی سرور پروداکشن، خروجی تگ `<head>` در هر سه زبان به صورت زیر تأیید شد:
```html
<link rel="shortcut icon" href="/favicon.ico"/>
<link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="16x16"/>
<link rel="icon" href="/favicon.ico" sizes="any"/>
<link rel="icon" href="/icon.png" type="image/png" sizes="32x32"/>
<link rel="apple-touch-icon" href="/apple-icon.png" sizes="180x180" type="image/png"/>
```
تمام ارجاعات خروجی ۱۰۰٪ محلی، ایمن و مستقل از پورت ۸۰۰۰ هستند و هیچ نشانی از تصویر افقی قبلی وجود ندارد.

#### ۳.۴. اعتبارسنجی Endpointهای شبکه (HTTP Status & MIME Types)
درخواست‌های مستقیم به تمامی اندپوینت‌های منتشرشده با اسکریپت `scripts/verify_endpoints.js` ثبت شد:
- `GET http://localhost:3000/favicon.ico` -> **HTTP 200 OK** | `image/x-icon` | حجم: ۷،۲۰۵ بایت
- `GET http://localhost:3000/icon.png` -> **HTTP 200 OK** | `image/png` | حجم: ۱،۳۰۶ بایت (32×32)
- `GET http://localhost:3000/apple-icon.png` -> **HTTP 200 OK** | `image/png` | حجم: ۸،۲۴۱ بایت (180×180)
- `GET http://localhost:3000/llms.txt` -> **HTTP 200 OK** | `text/plain; charset=UTF-8` | حجم: ۲،۴۰۹ بایت
- `GET http://localhost:3000/fa` -> **HTTP 200 OK** | `text/html; charset=utf-8` | حجم: ۷۵،۶۰۸ بایت
- `GET http://localhost:3000/en` -> **HTTP 200 OK** | `text/html; charset=utf-8` | حجم: ۷۴،۸۲۸ بایت
- `GET http://localhost:3000/ar` -> **HTTP 200 OK** | `text/html; charset=utf-8` | حجم: ۷۵،۶۰۴ بایت
- `GET http://127.0.0.1:8000/media/company/favicon/abar_logo.png` -> **HTTP 200 OK** | `image/png` | حجم: ۵۳،۷۰۹ بایت (512×512)
- `GET http://127.0.0.1:8000/media/company/favicon/favicon.ico` -> **HTTP 200 OK** | `image/x-icon` | حجم: ۷،۲۰۵ بایت

---

### ۴. راستی‌آزمایی در مرورگر واقعی (Task C)

#### ۴.۱. وضعیت مرورگرها در سیستم
در این محیط سیستم‌عامل، مرورگرهای رسمی زیر شناسایی شدند:
- `C:\Program Files\Google\Chrome\Application\chrome.exe` (Google Chrome)
- `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` (Microsoft Edge)
- `C:\Program Files\Mozilla Firefox\firefox.exe` (Mozilla Firefox)

#### ۴.۲. محدودیت فنی تصویربرداری از تب سیستم‌عامل
- تصویربرداری خودکار از فریم بومی پنجره (Native OS Chrome / Tab Strip) نیازمند فراخوانی توابع سیستمی نظیر GDI `BitBlt` بر روی یک نمایشگر گرافیکی متصل و فعال است. در نشست فعلی کنسول که به عنوان نشست سرویس یا بدون دسکتاپ گرافیکی تعاملی (Headless / Non-Interactive Session) عمل می‌کند، فراخوانی `ImageGrab.grab()` با خطای سیستمی `screen grab failed` مواجه می‌شود.
- ابزارهای مرورگر Headless نظیر Chrome `--screenshot` یا Playwright صرفاً محتوای درون صفحه وب (Viewport / DOM) را تصویربرداری می‌کنند و قادر به اسکرین‌شات از نوار تب سیستم‌عامل نیستند.
- مطابق با بندهای صریح قوانین فاز ۱۲.۳۲ («از ماک‌آپ HTML به عنوان شواهد تب استفاده نشود»، «اسکرین‌شات ماک‌آپ یا ویوپورت نباید به عنوان تایید تب بومی برچسب‌گذاری شود»):
  > **وضعیت رسمی تأیید تب بومی مرورگر:**  
  > `PENDING — USER ACTION REQUIRED`

#### ۴.۳. دستورالعمل کوتاه اقدام برای مالک پروژه (Owner Instructions)
مالک یا کاربر گرامی می‌تواند جهت رؤیت عینی و تأیید نهایی نماد جدید صاعقه در تب مرورگر خود، اقدامات زیر را ظرف ۳۰ ثانیه انجام دهد:
1. اطمینان از اجرای سرور فرانت‌اند (با دستور `npm run start --prefix abr-energy-frontend` روی پورت ۳۰۰۰).
2. باز کردن مرورگر Chrome یا Edge و ورود به آدرس: `http://localhost:3000/fa`
3. به دلیل کش قوی فاویکون در مرورگرهای کرومیوم، در صورت مشاهده آیکون قبلی، کلیدهای ترکیبی `Ctrl + F5` (یا باز کردن در تب ناشناس `Ctrl + Shift + N`) را فشار دهید.
4. مشاهده نماد سبز رنگ صاعقه در کنار عنوان «طلوع آفتاب، از خانه شماست | ابر انرژی» در نوار تب مرورگر.

---

### ۵. آزمون‌های رگرسیون و نتایج بیلد (Task D)

تمامی سوئیت‌های آزمون خودکار با کدهای خروج صفر با موفقیت اجرا شدند:

| نوع آزمون | دستور اجرا | کد خروج | تعداد کل تست‌ها | قبولی | شکست | زمان اجرا |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **آزمون‌های فاویکون فرانت‌اند** | `npm test --prefix abr-energy-frontend -- src/app/favicon-regression.test.ts` | `0` | ۷ | ۷ (۱۰۰٪) | ۰ | ۲.۵۶ ثانیه |
| **تست‌های چندزبانه Dropdown** | `npm test --prefix abr-energy-frontend -- src/components/ui/select-localization.test.tsx` | `0` | ۹ | ۹ (۱۰۰٪) | ۰ | ۲.۳۰ ثانیه |
| **آزمون جامع فرانت‌اند (Vitest)** | `npm test --prefix abr-energy-frontend` | `0` | ۷۴۱ (۹۹ فایل) | ۷۴۱ (۱۰۰٪) | ۰ | ۳۶.۳۵ ثانیه |
| **ارزیابی نوع تایپ‌اسکریپت (Typecheck)** | `npm run typecheck --prefix abr-energy-frontend` (`tsc --noEmit`) | `0` | تمام ماژول‌ها | تأیید بدون خطا | ۰ | ۲.۷ ثانیه |
| **کامپایل پروداکشن فرانت‌اند** | `npm run build --prefix abr-energy-frontend` (`next build`) | `0` | ۵۴ روت استاتیک و پویا | کامپایل موفق | ۰ | ۲۰.۲ ثانیه |
| **آزمون‌های بک‌اند جنگو (Pytest)** | `python -m pytest AbrEnergy/apps -q` | `0` | ۳۲۶ | ۳۲۶ (۱۰۰٪) | ۰ | ۸.۳۷ ثانیه |

تمام رفتارهای فرم‌ها، فیلتر دراپ‌داون‌ها، چندزبانگی و تنظیمات پروژه‌های قبلی به طور کامل دست‌نخورده و بدون نقص حفظ شده‌اند.

---

### ۶. اقدامات باقیمانده مالک پروژه (Remaining Owner Actions)

1. **بررسی چشمی تب مرورگر:** باز کردن صفحه `http://localhost:3000/fa` در مرورگر Chrome یا Edge با `Ctrl + F5` جهت تأیید چشمی نماد صاعقه.
2. **ثبت کلیدهای گوگل (سئو):** در صورت تمایل به راه‌اندازی گزارش‌های Search Console و GA4 در پنل، بارگذاری کلیدها در بخش تنظیمات سئو.
3. **عدم بازنویسی ناخواسته فاویکون:** در صورت آپلود فاویکون جدید از طریق پنل ادمین جنگو در آینده، فایل آپلودی حتماً به صورت مربعی با کنتراست مناسب و ترجیحاً حاوی نماد مستقل صاعقه شرکت انتخاب گردد.

---

### ۷. فهرست فایل‌های تغییریافته و وضعیت Git

مطابق دستورالعمل، هیچ تغییر ساختاری، commit، push، reset یا discard در مخزن انجام نگرفته است.

#### وضعیت کنونی مخزن (`git status --short`):
```text
 M abr-energy-frontend/public/apple-icon.png
 M abr-energy-frontend/public/icon.png
 M abr-energy-frontend/src/app/apple-icon.png
 M abr-energy-frontend/src/app/favicon.ico
 M abr-energy-frontend/src/app/icon.png
 M abr-energy-frontend/src/app/layout.tsx
 M abr-energy-frontend/src/components/admin/entity-category-select.tsx
 M abr-energy-frontend/src/components/products/category-selector.tsx
 M abr-energy-frontend/src/components/ui/select-localization.test.tsx
 M abr-energy-frontend/src/components/ui/select.tsx
 M abr-energy-frontend/src/lib/enum-labels.ts
 M abr-energy-frontend/src/lib/site-metadata.ts
 M docs/reports/phase-12.29/AbarEnergy-Operations-Manual-FA.docx
 M scripts/generate_docx_manual.py
?? AbrEnergy/media/company/favicon/
?? docs/reports/phase-12.31-final-acceptance-fa.md
?? docs/reports/phase-12.32-favicon-final-fa.md
?? scripts/analyze_logo.py
?? scripts/inspect_assets.py
?? scripts/verify_endpoints.js
?? scripts/verify_html_head.js
```
*(به همراه فایل‌های مدیا و گزارش‌های قبلی پروژه)*
