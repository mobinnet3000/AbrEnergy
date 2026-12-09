# گزارش تجمیعی نهایی Batch 02 (Phases 20.4 – 20.6)

**تاریخ:** 2026-12-02  
**وضعیت نهایی Batch 02:** **`COMPLETED (READY FOR OWNER REVIEW)`**  
**شاخه Git:** `master` (`098c0f7f2bc3dafa5191f95eaec5c904436f1b7a` — بدون Commit و Push)

---

## ۱. خلاصه دستاوردهای سه فاز

### Phase 20.4 — کاتالوگ تجهیزات و مدیریت ادمین
- **هماهنگی کامل RBAC در Backend و Frontend:** کلاس دسترسی `IsCalculatorCatalogAdmin` اضافه شد تا نقش `product_manager` (هم‌سو با `admin-permissions.ts` و `navigation.ts`) مجوز مدیریت تجهیزات، دسته‌بندی‌ها، گونه‌ها، پنل‌های خورشیدی و دستاوردها را داشته باشد، در حالی که مدیریت زون‌ها و شهرها (`IsCalculatorAdmin`) همچنان محدود به `super_admin`، `website_admin` و `engineer` (و `analyst` فقط‌خواندنی) باقی ماند.
- **ممانعت از حذف فیزیکی رکوردهای تاریخچه‌دار:** حذف فیزیکی (`DELETE`) برای `Appliance`، `ApplianceVariant`، `ApplianceCategory` و `SolarPanel` در صورت استفاده در `CalculationHistory` با کد `409 Conflict` و پیام راهنمای فارسی مسدود شد و خطای برگشتی در Admin UI نمایش داده می‌شود.
- **بهینه‌سازی کوئری و حفظ سیاست‌های مصوب:** کوئری N+1 در `ApplianceCategorySerializer.get_appliances_count` با استفاده از `annotated_appliances_count` برطرف شد؛ بومی‌سازی `fa/en/ar` با زنجیره Fallback مصوب Batch 01 و جداسازی کامل `Custom Appliance` تأیید شدند.

### Phase 20.5 — یکپارچه‌سازی موتور ماشین‌حساب و جریان کاربر
- **حفظ کامل فرمول‌های مهندسی مصوب:**
  - `E = Σ (Power × Quantity × Hours)`
  - `P = E / (PSH × 0.76)`
  - `Panel Count = ceil(P / panel_w)` و `Actual Array Power = Panel Count × panel_w`
  - `B = 1.25 × E × D / V` (لیتیوم: `48V`، اسید-سرب: `12V`)
  - محاسبات با `Decimal` و `ROUND_HALF_UP` در Backend به‌عنوان مرجع واحد.
- **حذف نتایج منقضی‌شده با تغییر ورودی‌ها:** با افزودن `invalidateResult()` روی تمام رویدادهای تغییر ورودی کاربر در ماشین‌حساب (`calculator/page.tsx`)، تغییر شهر، استان، PSH، نوع باتری، روزهای استقلال، تجهیزات یا سناریو بلافاصله نتیجه قبلی را پاک می‌کند تا نتیجه نامعتبر باقی نماند.
- **رعایت مرزهای مهندسی:** هیچ خروجی تأییدنشده‌ای (Surge اینورتر، سلول/سری-موازی باتری، On-Grid/Hybrid، ROI یا CO₂) به‌عنوان نتیجه قطعی نمایش داده نمی‌شود.

### Phase 20.6 — تاریخچه محاسبات، داشبورد، PDF و کارت انرژی
- **تاریخچه و داشبورد:** تاریخچه محاسبات با Snapshot واقعی ورودی‌ها، تجهیزات و نتایج کار می‌کند و داشبورد کاربر صرفاً داده‌های واقعی API را بدون مقادیر ساختگی نمایش می‌دهد.
- **تولید و بازبینی تصویری PDF و Energy Card:** خروجی‌های PDF (`fa`, `en`, `ar`) با فونت Embedشده‌ی `Vazirmatn` و تصاویر PNG کارت انرژی در هر سه زبان تولید و **به‌صورت تصویری** بررسی و تأیید شدند.
- **حریم خصوصی و مالکیت:** مالکیت محاسبات و کارت‌های انرژی، هش SHA-256 توکن‌های اشتراک‌گذاری، عدم اجبار شماره تلفن برای دانلود خصوصی PNG و عدم افشای PII در خروجی عمومی تأیید شدند.

---

## ۲. خلاصه نتایج تست‌های نهایی Batch 02
- **Backend (`pytest`):** **649 passed** (`Exit Code: 0`)
- **Frontend TypeScript (`npx tsc --noEmit`):** **0 errors** (`Exit Code: 0`)
- **Frontend Unit/Integration (`npx vitest run`):** **874 passed** across **123 test files** (`Exit Code: 0`)
- **Frontend ESLint (`npm run lint`):** **0 errors** (53 pre-existing warnings, `Exit Code: 0`)
- **Frontend Production Build (`npm run build`):** **Compiled successfully** (`Exit Code: 0`)
- **Release Gate `RG-01` (Docker/Linux):** همچنان **`BLOCKED / NOT VERIFIED`** (عدم وجود Docker روی میزبان ویندوز).
- **Release Gate `RG-02` (Staging/Production Migrations):** **`DEFERRED TO RELEASE`**.

---

## ۳. گزارش‌های مستقل هر فاز
- [Phase 20.4 Final Report](../phase-20.4/final-report-fa.md)
- [Phase 20.5 Final Report](../phase-20.5/final-report-fa.md)
- [Phase 20.6 Final Report](../phase-20.6/final-report-fa.md)
