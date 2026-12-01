# گزارش نهایی ممیزی و کنترل کیفیت فاز ۱۷ — سازنده تعاملی تجهیزات و شماتیک ایزومتریک (AbarEnergy)

## ۱. خلاصه اجرایی و وضعیت کلی

در این مرحله، **ممیزی نهایی و کنترل شواهد فاز ۱۷** بر روی وضعیت نهایی Workspace انجام شد. هیچ بازنویسی گسترده یا توسعه قابلیت جدیدی صورت نگرفته است. تمامی موارد درخواست‌شده به‌صورت دقیق بررسی، تست‌های تعاملی مرورگر واقعی تکمیل، شواهد تصویری یکتا و بدون تکرار بازسازی، موارد باقیمانده برند `AbrEnergy` در متون نمایشی اصلاح و نتایج تمامی مجموعه تست‌ها همراه با **Exit Code** واقعی در لاگ‌های مجزا ثبت گردید.

---

## ۲. ماتریس وضعیت موارد ممیزی‌شده

### الف) تست تعاملی واقعی با مرورگر (Playwright)

فایل تست: [phase-17-interactive-builder.spec.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/phase-17-interactive-builder.spec.ts)  
پیکربندی اجرا: [playwright.phase17.config.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/playwright.phase17.config.ts)  
لاگ اجرا: [playwright.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/playwright.log) (`Exit Code: 0`, `4 passed`)

| # | سناریوی اثبات‌شده در مرورگر واقعی | Assertion مشخص | وضعیت |
|---|---|---|---|
| ۱ | افزودن تجهیز از کاتالوگ، آن را در فهرست انتخاب‌شده و شماتیک نمایش می‌دهد | بررسی افزایش شمارنده `{N+1} از {N+1} فعال`، افزایش `Wh/day` در `LiveEnergySummary` و افزایش تعداد دستگاه‌های فیزیکی در شماتیک | **PASS** |
| ۲ | افزایش و کاهش تعداد، مقدار مصرف و نمایش شماتیک را همزمان به‌روزرسانی می‌کند | کلیک روی `افزایش تعداد` و `کاهش تعداد`؛ بررسی تغییر مقدار `input` تعداد، تغییر متناسب `Wh/day` و بازگشت دقیق به مقدار قبلی | **PASS** |
| ۳ | تغییر Variant، توان واقعی تجهیز و مصرف را تغییر می‌دهد | باز کردن انتخاب‌گر `انتخاب مدل برای ...`، انتخاب گزینه دوم و بررسی تغییر فوری `Wh/day` کل | **PASS** |
| ۴ | تغییر ساعات استفاده، مصرف روزانه را تغییر می‌دهد | تغییر اسلایدر `input[type="range"][aria-label^="ساعت کارکرد"]` در محدوده مجاز و بررسی تغییر فوری `Wh/day` کل | **PASS** |
| ۵ | خاموش کردن تجهیز، آن را از محاسبه و مصرف مؤثر خارج می‌کند و وضعیت خاموش در شماتیک قابل‌مشاهده می‌شود | کلیک روی `غیرفعال کردن تجهیز`؛ بررسی نمایش برچسب `غیرفعال`، کاهش `Wh/day` و شمارنده فعال، و نمایش متن `خاموش` در `svg[role="img"]` | **PASS** |
| ۶ | روشن کردن مجدد، وضعیت و محاسبه را به مقدار صحیح بازمی‌گرداند | کلیک روی `فعال کردن تجهیز`؛ بررسی ناپدید شدن `خاموش` در شماتیک و بازگشت دقیق `Wh/day` و شمارنده فعال به مقدار پیشین | **PASS** |
| ۷ | تجهیزات غیرفعال کاتالوگ و Variantهای غیرفعال در انتخابگر عمومی نمایش داده نمی‌شوند | بررسی پاسخ واقعی `GET /api/v1/calculator/catalog/appliances/` و تایید `is_active === true` برای تمام تجهیزات و تمام Variantها | **PASS** |
| ۸ | درخواست محاسبه و PDF فقط تجهیزات فعال و مقادیر معتبر را ارسال می‌کند | غیرفعال‌سازی یک تجهیز و رهگیری `POST /api/v1/calculator/calculate/` و `POST /api/v1/calculator/pdf/`؛ تایید طول آرایه `appliances` برابر با تعداد تجهیزات فعال و اعتبار `power_w > 0`, `quantity >= 1`, `0 < usage_hours <= 24` و دریافت `application/pdf` | **PASS** |
| ۹ | پاسخ Backend با مقادیر ارسالی هماهنگ است | مقایسه `resData.energy.total_energy_wh` و `resData.solar.required_panel_power_w` با مجموع مقادیر ارسالی و رابطه `P = E / (PSH × 0.76)` | **PASS** |

---

### ب) بررسی صحت داده و امنیت محاسبات

| مورد بررسی | نتیجه بازرسی کد منبع | وضعیت |
|---|---|---|
| عدم اعتماد Backend به توان ارسالی Frontend و خواندن توان معتبر از کاتالوگ/Variant | در معماری فعلی، `ApplianceItemSerializer` ([serializers/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/serializers/calculator.py#L6-L15)) فقط فیلدهای `name`, `power_w`, `quantity`, `usage_hours` را دریافت می‌کند و شناسه کاتالوگ/Variant (`appliance_id`/`variant_id`) ارسال یا بررسی نمی‌شود. همچنین `solar_calculate` و `export_calculation_pdf` در [views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py#L53-L67) مقدار `power_w` و در صورت ارسال `panel_rated_power_w` را مستقیماً از ورودی کلاینت می‌پذیرند. | **FAIL** *(در معماری فعلی پشتیبانی نمی‌شود)* |
| اعتبارسنجی ساعات کار و Variant در سمت سرور | `ApplianceItemSerializer` تنها محدوده عمومی `0.01 <= usage_hours <= 24.00` را اعتبارسنجی می‌کند و بررسی محدوده `min_daily_hours` / `max_daily_hours` تجهیز یا اعتبارسنجی `variant_id` در `/calculate/` و `/pdf/` وجود ندارد (هرچند در API عمومی کاتالوگ، تجهیزات و Variantهای غیرفعال با `is_active=True` فیلتر می‌شوند). | **FAIL** *(در معماری فعلی پشتیبانی نمی‌شود)* |
| اعمال واقعی خاموش کردن تجهیز در درخواست محاسبه و PDF | در [calculator/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/calculator/page.tsx#L354) (`handleCalculate`) و خط ۵۵۴ (`handleDownloadPdf`)، تجهیزات با `a.isActive !== false` فیلتر می‌شوند و تجهیزات خاموش به سرور ارسال نمی‌گردند (در تست Playwright نیز تایید شد). | **PASS** |
| حفظ فرمول‌های مصوب فازهای ۱۳ و ۱۶ | روابط `Energy = Power × Quantity × Usage Hours`، `P = E / (PSH × 0.76)`، `B = (1.25 × E × D) / V` و `Panel Count = ceil(P / Panel Rated Power)` در [services.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/services.py#L40-L185) بدون تغییر حفظ شده‌اند. | **PASS** |

---

## ۳. کنترل شواهد تصویری (مسیر `docs/reports/phase-17/evidence/`)

پوشه تکراری `after/` حذف شد تا تمامی تصاویر به‌صورت یکتا، بدون شماره‌گذاری تکراری و با پوشش کامل **Before / After**، **Desktop / Tablet / Mobile** و سناریوهای **کم‌مصرف / متوسط / پرمصرف** در مسیر `docs/reports/phase-17/evidence/` نگهداری شوند:

| نام فایل | حجم (بایت) | وضعیت فیزیکی | توضیح آنچه تصویر اثبات می‌کند |
|---|---|---|---|
| [01-before-initial-state-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/01-before-initial-state-desktop.png) | `435,391` | **PASS** (موجود) | **Before (1440px):** وضعیت اولیه ماشین‌حساب پیش از افزودن تجهیز، تغییر Variant/ساعات، خاموش/روشن کردن یا محاسبه سرور |
| [02-after-medium-load-calculated-desktop.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/02-after-medium-load-calculated-desktop.png) | `159,947` | **PASS** (موجود) | **After / سناریوی متوسط (1440px):** وضعیت پس از تعاملات کاتالوگ، خاموش/روشن کردن، محاسبه سمت سرور و نمایش نتایج مهندسی |
| [03-desktop-low-load-scenario.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/03-desktop-low-load-scenario.png) | `191,411` | **PASS** (موجود) | **سناریوی کم‌مصرف (1440px):** پیش‌تنظیم «بدون یخچال» با مصرف پایین در فهرست و شماتیک |
| [04-desktop-high-load-isometric.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/04-desktop-high-load-isometric.png) | `229,351` | **PASS** (موجود) | **سناریوی پرمصرف (1440px):** پیش‌تنظیم «با کولر گازی» و نمایش زون تهویه در شماتیک ایزومتریک |
| [05-responsive-tablet-768.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/05-responsive-tablet-768.png) | `264,985` | **PASS** (موجود) | **نمای تبلت (768px):** چیدمان واکنش‌گرا بدون اسکرول افقی و حفظ کامل شماتیک ایزومتریک |
| [06-responsive-mobile-390.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/06-responsive-mobile-390.png) | `158,636` | **PASS** (موجود) | **نمای موبایل (390px):** چیدمان تک‌ستونه موبایل بدون سرریز افقی |
| [07-responsive-mobile-360.png](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/07-responsive-mobile-360.png) | `147,802` | **PASS** (موجود) | **نمای موبایل کوچک (360px):** پایداری بصری و خوانایی کنترل‌ها در کوچک‌ترین عرض هدف |

---

## ۴. بررسی سراسری نام برند (`AbrEnergy` / `ABRENERGY` → `AbarEnergy`)

### الف) موارد اصلاح‌شده در این مرحله
- [auth-split-shell.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/components/auth/auth-split-shell.tsx#L82): اصلاح عنوان انگلیسی صفحه احراز هویت به `AbarEnergy Integrated Solar Engineering Portal`.
- [admin_site.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/core/admin_site.py#L13-L14): اصلاح `site_title` و `site_header` پنل ادمین به `AbarEnergy Admin` و `AbarEnergy Admin Panel`.
- [base.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/settings/base.py#L196): اصلاح `SPECTACULAR_SETTINGS["TITLE"]` به `AbarEnergy API` و مقدار پیش‌فرض `SITE_NAME` به `AbarEnergy`.
- [base_site.html](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/templates/admin/base_site.html#L4-L12): اصلاح عنوان، `alt` لوگو و هدر قالب ادمین جنگو به `AbarEnergy`.
- اسناد ریشه مخزن ([README.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/README.md)، [AbrEnergy/README.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/README.md)، [CHANGELOG.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/CHANGELOG.md)، [CONTRIBUTING.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/CONTRIBUTING.md)، [LICENSE](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/LICENSE)، [SECURITY.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/SECURITY.md)): اصلاح نام برند در تیترها و متن برند به `AbarEnergy` (با حفظ دستورات `cd AbrEnergy` و مسیر پوشه‌ها).
- خروجی PDF ([pdf_service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/pdf_service.py)) بررسی شد و از پیش با نام `AbarEnergy` تنظیم شده است.

### ب) موارد فنی باقیمانده (تغییر داده نشدند همراه با دلیل)
- **نام پوشه‌ها و مسیرهای مخزن (`AbrEnergy/`, `abr-energy-frontend/`):** تغییر نام پوشه باعث شکستن ساختار مخزن، مسیرهای ایمپورت و اسکریپت‌های CI می‌شود.
- **شناسه‌های فنی داخلی و کلیدهای قفل/نمک:** `AbrEnergyAdminSite` و `name="abrenergy_admin"` در `admin_site.py`، `PREVIEW_SALT = "abrenergy-preview-v1"` در `preview_tokens.py`، کلیدهای قفل `_LOCK_PRODUCT` / `_LOCK_CATEGORY` در `duplication.py` (تغییر آن‌ها توکن‌ها و رفرنس‌های URL موجود را می‌شکند).
- **مایگریشن تاریخی (`AbrEnergy/apps/core/migrations/0001_initial.py`):** تغییر فایل‌های مایگریشن تاریخی مجاز نیست.
- **تست‌های رگرسیون برند و دامنه‌های تستی (`https://abrenergy.example`):** در `phase-12-43-shell-branding.test.tsx` و `phase-12.45-products-qa.spec.ts` برای تست تبدیل/جلوگیری از `AbrEnergy` استفاده شده‌اند و تغییر آن‌ها هدف تست را از بین می‌برد.
- **مستندات قدیمی‌تر فازهای قبل در `docs/user-guides/`:** به دلیل ارجاعات مسیر `AbrEnergy/` و اسکرین‌شات‌های دوره‌های قبل دست‌نخورده باقی ماندند.

---

## ۵. نتایج اجرای مجدد تست‌ها و بیلد (پس از آخرین ویرایش)

| بررسی | دستور اجراشده | نتیجه | تعداد تست | Exit Code | فایل لاگ |
|---|---|---|---|---|---|
| تست‌های بک‌اند ماشین‌حساب | `python -m pytest apps/calculator/tests/` | **PASS** | **64 passed** | `0` | [backend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/backend-tests.log) |
| تست‌های واحد فرانت‌اند | `npm run test` (`vitest run`) | **PASS** | **114 files / 829 passed** | `0` | [frontend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/frontend-tests.log) |
| بررسی تایپ TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | — | `0` | [typecheck.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/typecheck.log) |
| بررسی کیفیت کد ESLint | `npm run lint` | **PASS** | 0 errors (53 warnings) | `0` | [eslint.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/eslint.log) |
| بیلد تولیدی Next.js | `npm run build` (`next build`) | **PASS** | — | `0` | [next-build.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/next-build.log) |
| تست واقعی مرورگر Playwright | `npx playwright test -c e2e/playwright.phase17.config.ts` | **PASS** | **4 passed** (شامل ۹ اثبات تعاملی و ۳ نمای واکنش‌گرا) | `0` | [playwright.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/playwright.log) |

---

## ۶. وضعیت Git

- هیچ Commit یا Push انجام نشده است.
- فایل‌های تغییریافته و جدید در Workspace شامل پیاده‌سازی فازهای ۱۵ تا ۱۷، اصلاحات برندینگ در فایل‌های نمایشی/تنظیمات و مستندات ریشه، تست کامل‌شده `phase-17-interactive-builder.spec.ts`، شواهد `docs/reports/phase-17/evidence/` و این گزارش نهایی هستند.

---

## Phase 17.1 — Server-Authoritative Calculation Integrity

در این فاز اصلاحی، نقص بحرانی اعتبارسنجی سمت سرور که در ممیزی فاز ۱۷ شناسایی شده بود به‌طور کامل برطرف گردید. از این پس، **بک‌اند مرجع واحد حقیقت (Single Source of Truth)** برای هویت تجهیز (`appliance_id`)، مدل (`variant_id`)، توان نامی (`power_w` / `default_power_w`)، وضعیت فعال بودن (`is_active`)، مالکیت Variant و محدوده مجاز ساعات کارکرد روزانه (`min_daily_hours` / `max_daily_hours`) است.

### ۱. فایل‌های تغییریافته و اضافه‌شده

- **بک‌اند:**
  - [services.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/services.py): افزودن `MAX_APPLIANCE_QUANTITY = 1000` و درج `appliance_id` / `variant_id` در خروجی پردازش‌شده تجهیزات.
  - [serializers/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/serializers/calculator.py): پیاده‌سازی `resolve_catalog_appliance_item` و به‌روزرسانی `ApplianceItemSerializer` برای حل و اعتبارسنجی کاتالوگی در سرور و رد `power_w` ارسالی کلاینت در درخواست‌های کاتالوگی.
  - [views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py): استخراج `_resolve_solar_panel` و استفاده یکسان از `SolarEngineeringCalculateSerializer` در هر دو مسیر `/calculator/calculate/` و `/calculator/pdf/`.
  - [test_phase17_1_server_authoritative.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/tests/test_phase17_1_server_authoritative.py): ۱۳ تست یکپارچه و امنیتی بک‌اند (پوشش کامل موارد ۱ تا ۱۲ و ۱۵).
- **فرانت‌اند و تست‌ها:**
  - [calculator/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/calculator/page.tsx): افزودن `hydrateApplianceFromCatalog` و `buildApplianceRequestPayload`؛ ارسال `appliance_id` و `variant_id` (یا `null` برای تجهیزات بدون Variant) بدون ارسال `power_w` برای تجهیزات کاتالوگی و حذف تجهیزات غیرفعال در `/calculate/` و `/pdf/`.
  - [phase-17-1-payload-integrity.test.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/__tests__/calculator/phase-17-1-payload-integrity.test.tsx): تست واحد Vitest برای صحت‌سنجی Payload و حذف تجهیزات غیرفعال.
  - [phase-17-interactive-builder.spec.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/e2e/phase-17-interactive-builder.spec.ts): ارتقای تست Playwright برای بررسی عدم ارسال `power_w` و تطابق محاسبات واقعی سرور با خلاصه زنده و خروجی PDF.

### ۲. قرارداد دقیق درخواست و پاسخ (Request / Response Contract)

**درخواست کاتالوگی (`POST /api/v1/calculator/calculate/` و `POST /api/v1/calculator/pdf/`):**
```json
{
  "appliances": [
    {
      "appliance_id": "<UUID>",
      "variant_id": "<UUID | null>",
      "quantity": 4,
      "usage_hours": 6
    }
  ],
  "psh": 5.0,
  "autonomy_days": 1.0,
  "battery_type": "lithium",
  "city": "تهران",
  "panel_id": "<UUID>"
}
```
- برای تجهیزاتی که **فاقد Variant فعال** هستند، `variant_id` برابر `null` (یا حذف‌شده) ارسال می‌شود و توان از `Appliance.default_power_w` خوانده می‌شود.
- برای تجهیزاتی که **دارای Variant فعال** هستند، ارسال `variant_id` معتبر و متعلق به همان تجهیز الزامی است.
- اگر `power_w` همراه با `appliance_id` ارسال شود، سرور با کد `400 Bad Request` آن را رد می‌کند.

### ۳. رفتار اعتبارسنجی سمت سرور

1. بررسی وجود `Appliance` و فعال بودن آن (`is_active=True`).
2. در صورت وجود `variant_id`: بررسی وجود `ApplianceVariant`، تعلق آن به `appliance_id` (`variant.appliance_id == appliance.id`) و فعال بودن آن (`is_active=True`).
3. خواندن توان نامی از پایگاه داده (`variant.power_w` یا `appliance.default_power_w`) و اطمینان از مثبت بودن آن.
4. اعتبارسنجی `usage_hours` در بازه `[max(0.01, min_daily_hours), min(24.00, max_daily_hours)]`.
5. اعتبارسنجی `quantity` به‌عنوان عدد صحیح در بازه `[1, 1000]`.
6. حفظ کامل فرمول‌های مهندسی مصوب (`E = P × Q × H`, `P = E / (PSH × 0.76)`, `B = (1.25 × E × D) / V` با `48V` لیتیوم و `12V` لیداسید).

### ۴. نمونه مقایسه قبل/بعد و تست توان جعلی (Forged Wattage)

- **قبل از فاز ۱۷.۱ (آسیب‌پذیر):** کلاینت می‌توانست `{"name": "لامپ", "power_w": 99999, "quantity": 2, "usage_hours": 5}` ارسال کند و سرور انرژی را `999,990 Wh/day` محاسبه می‌کرد.
- **بعد از فاز ۱۷.۱ (مرجع سرور):**
  - درخواست معتبر کاتالوگی (`variant_15w`, `quantity=2`, `usage_hours=5`) بدون `power_w` ارسال می‌شود و سرور توان `15.00 W` را از پایگاه داده می‌خواند: `E = 15 × 2 × 5 = 150.00 Wh/day`.
  - درخواست جعلی با `power_w: 99999` در کنار `appliance_id` و `variant_id` در هر دو اندپوینت `/calculator/calculate/` و `/calculator/pdf/` با **HTTP 400** رد می‌شود (`test_03_forged_power_w_cannot_manipulate_calculated_energy`).

### ۵. نتایج تست‌ها و Exit Code (فاز ۱۷.۱)

| بررسی | دستور اجراشده | نتیجه | تعداد تست | Exit Code | فایل لاگ |
|---|---|---|---|---|---|
| تست‌های بک‌اند ماشین‌حساب | `python -m pytest apps/calculator/tests/ -v` | **PASS** | **77 passed** (شامل ۱۳ تست جدید فاز ۱۷.۱) | `0` | [phase17-1-backend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-backend-tests.log) |
| تست‌های واحد فرانت‌اند | `npm run test` (`vitest run`) | **PASS** | **115 files / 830 passed** | `0` | [phase17-1-frontend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-frontend-tests.log) |
| بررسی تایپ TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | — | `0` | [phase17-1-typecheck.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-typecheck.log) |
| بررسی کیفیت کد ESLint | `npm run lint` | **PASS** | 0 errors (53 warnings) | `0` | [phase17-1-eslint.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-eslint.log) |
| بیلد تولیدی Next.js | `npm run build` (`next build`) | **PASS** | — | `0` | [phase17-1-next-build.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-next-build.log) |
| تست واقعی مرورگر Playwright | `npx playwright test -c e2e/playwright.phase17.config.ts` | **PASS** | **4 passed** | `0` | [phase17-1-playwright.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-playwright.log) |

شواهد تصویری Playwright در مسیر `docs/reports/phase-17/evidence/` نیز همگی بازتولید و تأیید شدند (`01-before-initial-state-desktop.png` تا `07-responsive-mobile-360.png`).

### ۶. محدودیت‌ها و مسیر سازگاری قدیمی (Legacy Compatibility)

- برای حفظ سازگاری با مصرف‌کنندگان قدیمی فازهای ۱۳ و ۱۶ (مانند `test_engineering_calculator.py` و `test_phase16_solar_sizing.py`) و همچنین «بار دلخواه دستی» (`CustomApplianceDialog` که شناسه کاتالوگ ندارد)، در صورت **نبود `appliance_id` و `variant_id`**، مسیر قدیمی `{name, power_w, quantity, usage_hours}` همچنان پذیرفته می‌شود. این مسیر برای بارهای سفارشی خارج از کاتالوگ در نظر گرفته شده و به محض ارسال `appliance_id`، اعتبارسنجی سخت‌گیرانه کاتالوگی اعمال می‌گردد.

---

## Phase 17.1 Final Audit — Custom Appliance Contract

در ممیزی نهایی فاز ۱۷.۱، رفتار «بار دلخواه دستی» (`CustomApplianceDialog.tsx`)، نحوه ساخت Payload در فرانت‌اند (`calculator/page.tsx`)، سریالایزر `ApplianceItemSerializer`، تابع `resolve_catalog_appliance_item`، اندپوینت‌های `/calculate/`، `/pdf/` و مسیر قدیمی `/off-grid/`، و مرز عددی `MAX_APPLIANCE_QUANTITY = 1000` بررسی و سخت‌سازی شدند.

### ۱. پاسخ مستند به ۶ پرسش ممیزی امنیتی

| # | پرسش ممیزی | پاسخ و شواهد کد | وضعیت پس از اصلاح |
|---|---|---|---|
| ۱ | آیا بار سفارشی همچنان می‌تواند `power_w` ارسالی کلاینت را ثبت کند؟ | بله؛ از طریق `CustomApplianceDialog.tsx` و افزودن سریع (`handleAddQuickAppliance`) که فاقد شناسه کاتالوگ هستند. | **PASS** (با قرارداد صریح `is_custom: true`) |
| ۲ | آیا این قابلیت عمدی و مستند است؟ | بله؛ در گزارش فاز ۱۵ ([phase-15/final-report-fa.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-15/final-report-fa.md)) و تست `phase-15-load-builder.test.tsx` به‌عنوان قابلیت رسمی محصول مستند شده است. | **PASS** |
| ۳ | آیا یک تجهیز کاتالوگی می‌تواند با حذف `appliance_id` اعتبارسنجی کاتالوگ را دور بزند؟ | پیش از این اصلاح، حذف `appliance_id` به‌صورت خاموش به مسیر `{name, power_w}` فال‌بک می‌زد. اکنون حذف `appliance_id` بدون `is_custom: true` با **HTTP 400** رد می‌شود و در فرانت‌اند (`buildApplianceRequestPayload`) نیز هیچ تجهیز دارای `catalogId` اجازه فال‌بک به `power_w` ندارد. | **PASS** (برطرف شد) |
| ۴ | آیا یک بار سفارشی می‌تواند خود را به‌جای تجهیز کاتالوگی جا بزند؟ | ارسال `is_custom: true` همراه با `appliance_id` یا `variant_id` با **HTTP 400** رد می‌شود و در خروجی سرور (`calculate_total_daily_energy`) فیلد `is_custom: true` به‌صورت صریح از تجهیزات کاتالوگی (`is_custom: false` + `appliance_id`) متمایز می‌گردد. | **PASS** |
| ۵ | آیا اندپوینت PDF دقیقاً همان قوانین اعتبارسنجی و اعتماد را اعمال می‌کند؟ | در مسیر محاسبه (`appliances` + `psh` + `battery_type`)، اندپوینت `/api/v1/calculator/pdf/` دقیقاً از همان `SolarEngineeringCalculateSerializer` و `_resolve_solar_panel` استفاده می‌کند (تست Parity برای کاتالوگی، سفارشی و ترکیبی پاس شد). | **PASS** *(با محدودیت ثبت‌شده برای شاخه Precomputed)* |
| ۶ | آیا Payloadهای مخدوش یا ترکیبی کاتالوگ/سفارشی می‌توانند اعتبارسنجی را دور بزنند؟ | هر آیتم در آرایه `appliances` به‌صورت مستقل اعتبارسنجی می‌شود: ترکیب دو آیتم سالم (یک کاتالوگی + یک سفارشی) مجاز است؛ اما ترکیب فیلدهای کاتالوگی و سفارشی در یک آیتم (`is_custom: true` + `appliance_id`) یا `variant_id` بدون `appliance_id` با **HTTP 400** رد می‌شود. | **PASS** |

### ۲. قراردادهای صریح درخواست (Explicit Request Contracts)

**الف) قرارداد تجهیز کاتالوگی (`is_custom` غایب یا `false`):**
```json
{
  "appliance_id": "<UUID>",
  "variant_id": "<UUID | null>",
  "quantity": 4,
  "usage_hours": 6
}
```
- وجود `appliance_id` الزامی است؛ حذف آن با **HTTP 400** رد می‌شود.
- ارسال `power_w` در این مسیر ممنوع است و با **HTTP 400** رد می‌شود؛ توان نامی و بازه `min_daily_hours` / `max_daily_hours` منحصراً از پایگاه‌داده (`resolve_catalog_appliance_item`) خوانده می‌شوند.

**ب) قرارداد بار سفارشی (`is_custom: true`):**
```json
{
  "is_custom": true,
  "name": "پمپ آکواریوم اختصاصی",
  "power_w": 250,
  "quantity": 1,
  "usage_hours": 4
}
```
- ارسال `is_custom: true`، `name` غیرخالی (حداکثر ۱۵۰ کاراکتر) و `power_w > 0` الزامی است.
- ارسال `appliance_id` یا `variant_id` همراه با `is_custom: true` با **HTTP 400** رد می‌شود.
- تعداد (`quantity`) در بازه `[1, 1000]` و ساعات کارکرد (`usage_hours`) در بازه `[0.01, 24.00]` اعتبارسنجی می‌شوند.

### ۳. مرزهای اعتماد و اعتبارسنجی (Validation & Trust Boundaries)

- **فرانت‌اند ([calculator/page.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/app/%5Blocale%5D/(public)/calculator/page.tsx#L225-L243)):** تابع `buildApplianceRequestPayload` در صورت وجود `a.catalogId` منحصراً قرارداد کاتالوگی را ارسال می‌کند (بدون امکان فال‌بک به `power_w` حتی در صورت وجود پرچم داخلی) و تنها برای تجهیزات فاقد `catalogId` قرارداد صریح `is_custom: true` را می‌سازد.
- **بک‌اند ([serializers/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/serializers/calculator.py#L86-L155)):** `ApplianceItemSerializer.validate` مسیر کاتالوگی و سفارشی را به‌طور کامل جدا کرده و هیچ مسیر فال‌بک بدون `appliance_id` و بدون `is_custom: true` باقی نگذاشته است.
- **مسیر قدیمی `/api/v1/calculator/off-grid/` ([views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py#L171-L178)):** در صورت وجود `appliances` در بدنه درخواست، مستقیماً به `solar_calculate` ارجاع داده می‌شود و تحت همین قوانین قرار دارد.

### ۴. بررسی حد تعداد (`MAX_APPLIANCE_QUANTITY = 1000`)

- **محل تعریف:** `MAX_APPLIANCE_QUANTITY = 1000` در [services.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/services.py#L43-L44) تعریف و در `ApplianceItemSerializer.quantity` اعمال شده است.
- **منبع و الزامات:** در مدل‌های پایگاه‌داده (`models.py`)، پنل ادمین (`admin.py`) و مستندات الزامات محصول، حد عددی دیگری برای تعداد تجهیزات تعریف نشده است.
- **دلیل فنی و وضعیت:** این مقدار صرفاً یک **محدودیت حفاظتی فنی (Technical Protective Guard)** برای جلوگیری از سوءاستفاده، سرریز عددی و محاسبات غیرواقعی (DoS) است و به‌عنوان یک قانون دائمی کسب‌وکار تلقی نمی‌شود؛ با افزودن توضیح صریح در کد مستندسازی گردید و بدون تغییر دلخواه حفظ شد.

### ۵. تست‌های جدید و نتایج واقعی اجرا

تست‌های زیر در [test_phase17_1_server_authoritative.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/tests/test_phase17_1_server_authoritative.py#L345-L493) (`test_16` تا `test_20`) و [phase-17-1-payload-integrity.test.tsx](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/__tests__/calculator/phase-17-1-payload-integrity.test.tsx#L220-L265) اضافه و اجرا شدند:

| بررسی | دستور اجراشده | نتیجه | تعداد تست | Exit Code | فایل لاگ |
|---|---|---|---|---|---|
| تست‌های بک‌اند ماشین‌حساب | `python -m pytest apps/calculator/tests/ -v` | **PASS** | **82 passed** (شامل ۵ تست جدید `test_16`–`test_20`) | `0` | [phase17-1-final-backend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-final-backend-tests.log) |
| تست‌های واحد فرانت‌اند | `npm run test` (`vitest run`) | **PASS** | **115 files / 831 passed** | `0` | [phase17-1-final-frontend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-final-frontend-tests.log) |
| بررسی تایپ TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | — | `0` | [phase17-1-final-typecheck.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-final-typecheck.log) |

### ۶. محدودیت‌های باقیمانده (Remaining Limitations)

1. **شاخه Precomputed در اندپوینت PDF (`export_calculation_pdf`):** در [views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py#L132-L135)، در صورت ارسال مستقیم آبجکت‌های `energy`, `solar`, `battery` (بدون `appliances`)، خروجی از روی داده‌های از پیش محاسبه‌شده رندر می‌شود؛ هرچند فرانت‌اند فعلی فقط از مسیر معتبر `appliances` استفاده می‌کند.
2. **عدم پیکربندی حد تعداد در پنل ادمین:** `MAX_APPLIANCE_QUANTITY = 1000` در کد ثابت تعریف شده و در صورت نیاز به تغییر در سطح کسب‌وکار باید در آینده به تنظیمات ادمین منتقل شود.
3. **به‌روزرسانی تست‌های قدیمی برای قرارداد صریح:** تست‌های قدیمی‌تر در `test_engineering_calculator.py`، `test_phase14_foundation.py`، `test_phase16_solar_sizing.py` و `test_phase17_catalog_builder.py` که مستقیماً `/calculate/` و `/pdf/` را با بار دستی فراخوانی می‌کردند، به ارسال صریح `"is_custom": True` به‌روزرسانی شدند تا قرارداد جدید بدون شکست رگرسیون اعمال شود.

---

## Phase 17.1.2 — Legacy PDF Trust Boundary

در این مرحله اصلاحی، آخرین شکاف مرز اعتماد در اندپوینت عمومی تولید گزارش PDF (`POST /api/v1/calculator/pdf/`، تابع `export_calculation_pdf` در [views/calculator.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/api/v1/views/calculator.py#L108-L162)) بررسی و به‌طور کامل بسته شد.

### ۱. نتیجه بررسی استفاده از شاخه قدیمی (Legacy Branch Audit)

- **شاخه بررسی‌شده:** `elif "energy" in data and "solar" in data and "battery" in data:` که بدون دریافت `appliances`، آبجکت‌های `energy`، `solar` و `battery` ارسالی کلاینت را مستقیماً به `generate_calculation_pdf` پاس می‌داد.
- **جستجوی سراسری مخزن:** هیچ مصرف‌کننده‌ای در فرانت‌اند (`calculator/page.tsx`)، بک‌اند یا تست‌های واحد/یکپارچه/Playwright از این شاخه استفاده نمی‌کرد؛ تمامی مسیرهای فعال فرانت‌اند و تست‌ها از مسیر `appliances` (یا `history_id` ذخیره‌شده در سرور) استفاده می‌کنند.
- **ریسک امنیتی پیشین:** از آنجا که `/api/v1/calculator/pdf/` یک اندپوینت عمومی (`AllowAny`) است، هر کلاینت می‌توانست مقادیر دلخواه و جعلی `energy`، `solar` و `battery` ارسال کرده و خروجی PDF رسمی AbarEnergy را با اعداد تاییدنشده دریافت کند.

### ۲. تصمیم نهایی سازگاری و تغییرات امنیتی

- **حذف شاخه Precomputed بدون مصرف‌کننده:** شاخه `elif "energy" in data and "solar" in data and "battery" in data:` به‌طور کامل از `export_calculation_pdf` حذف گردید.
- **اجبار اعتبارسنجی یکسان بر پایه `appliances`:** شرط ورود به مسیر محاسبه از `if "appliances" in data and "psh" in data and "battery_type" in data:` به `if "appliances" in data:` تغییر یافت تا هر درخواستی که شامل `appliances` باشد (حتی در صورت نقص پارامترها یا همراه داشتن آبجکت‌های جعلی `energy`/`solar`/`battery`) حتماً از `SolarEngineeringCalculateSerializer` عبور کرده و با محاسبه واقعی سرور (`calculate_solar_system`) تولید شود.
- **حفظ مسیر معتبر `history_id`:** مسیر `elif "history_id" in data:` که صرفاً از رکورد ذخیره‌شده `CalculationHistory` در پایگاه‌داده می‌خواند حفظ شد و خطای فرمت نامعتبر UUID (`ValueError` / `DjangoValidationError`) نیز با **HTTP 404** مدیریت گردید.

### ۳. قراردادهای پذیرفته‌شده و ردشده در `POST /api/v1/calculator/pdf/`

- **قراردادهای پذیرفته‌شده (HTTP 200 + `application/pdf`):**
  1. درخواست محاسباتی کامل با `appliances` (شامل تجهیزات کاتالوگی بدون `power_w` و/یا تجهیزات سفارشی با `is_custom: true`) + `psh` + `autonomy_days` + `battery_type` (+ اختیاری `city` و `panel_id`).
  2. درخواست مبتنی بر رکورد ذخیره‌شده سرور: `{"history_id": "<UUID>"}`.
- **قراردادهای ردشده (HTTP 400 / HTTP 404):**
  - ارسال مستقیم `{"energy": ..., "solar": ..., "battery": ...}` بدون `appliances` ← **HTTP 400 Bad Request** (بدون فراخوانی `generate_calculation_pdf`).
  - ارسال بدنه خالی `{}` یا نقص هر یک از فیلدهای الزامی (`appliances`, `psh`, `autonomy_days`, `battery_type`) ← **HTTP 400 Bad Request**.
  - ارسال `power_w` برای تجهیز کاتالوگی، یا حذف `appliance_id` بدون `is_custom: true` ← **HTTP 400 Bad Request**.
  - ارسال `history_id` ناموجود یا با فرمت نامعتبر ← **HTTP 404 Not Found**.

### ۴. تست‌های اضافه‌شده (`TestPhase1712PdfTrustBoundary`)

۵ تست جدید (`test_21` تا `test_25`) در [test_phase17_1_server_authoritative.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/tests/test_phase17_1_server_authoritative.py#L494-L742) اضافه و اجرا شدند (با بررسی واقعی فراخوانی/عدم فراخوانی `generate_calculation_pdf`، مقادیر محاسبه‌شده ارسال‌شده به رندر PDF، و ساختار باینری `%PDF` و `%%EOF`):
- `test_21_arbitrary_precomputed_energy_solar_battery_rejected`: رد کامل payload جعلی `energy`/`solar`/`battery` با HTTP 400 و عدم تولید PDF.
- `test_22_arbitrary_solar_or_battery_cannot_bypass_sizing`: اطمینان از نادیده‌گرفته‌شدن آبجکت‌های جعلی `energy`/`solar`/`battery` در کنار `appliances` و تطابق دقیق داده‌های رندرشده PDF با خروجی `/calculate/`.
- `test_23_missing_required_inputs_rejected_for_pdf`: رد درخواست‌های ناقص یا خالی با HTTP 400 و عدم تولید PDF.
- `test_24_history_id_pdf_uses_server_persisted_record`: تایید تولید PDF از رکورد ذخیره‌شده `history_id` و رد UUID ناموجود/نامعتبر با HTTP 404.
- `test_25_catalog_custom_and_mixed_pdf_parity_and_content`: تایید هم‌ارزی کامل کاتالوگی، سفارشی (`is_custom: true`) و ترکیبی بین `/calculate/` و `/pdf/` و رد `power_w` جعلی روی تجهیز کاتالوگی.

### ۵. نتایج نهایی دروازه‌های رگرسیون (پس از آخرین ویرایش)

| بررسی | دستور اجراشده | نتیجه | تعداد تست | Exit Code | فایل لاگ |
|---|---|---|---|---|---|
| تست‌های بک‌اند ماشین‌حساب | `python -m pytest apps/calculator/tests/ -v` | **PASS** | **87 passed** (شامل ۵ تست جدید `test_21`–`test_25`) | `0` | [phase17-1-2-backend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-2-backend-tests.log) |
| تست‌های واحد فرانت‌اند | `npm run test` (`vitest run`) | **PASS** | **115 files / 831 passed** | `0` | [phase17-1-2-frontend-tests.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-2-frontend-tests.log) |
| بررسی تایپ TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** | — | `0` | [phase17-1-2-typecheck.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-2-typecheck.log) |
| بررسی کیفیت کد ESLint | `npm run lint` | **PASS** | 0 errors (53 warnings) | `0` | [phase17-1-2-eslint.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-2-eslint.log) |
| بیلد تولیدی Next.js | `npm run build` (`next build`) | **PASS** | — | `0` | [phase17-1-2-next-build.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-2-next-build.log) |
| تست واقعی مرورگر Playwright | `npx playwright test -c e2e/playwright.phase17.config.ts` | **PASS** | **4 passed** | `0` | [phase17-1-2-playwright.log](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-17/evidence/phase17-1-2-playwright.log) |

### ۶. محدودیت‌های باقیمانده

- **مسیر قدیمی `/api/v1/calculator/off-grid/`:** برای درخواست‌های بدون `appliances` همچنان با `CalculatorInputSerializer` سازگار باقی مانده است؛ هرگونه درخواست دارای `appliances` به `solar_calculate` هدایت می‌شود.
- **پیکربندی حد تعداد (`MAX_APPLIANCE_QUANTITY = 1000`):** به‌عنوان محافظ فنی در `services.py` باقی مانده است.
