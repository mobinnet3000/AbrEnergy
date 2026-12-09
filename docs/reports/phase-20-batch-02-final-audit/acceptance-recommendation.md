# Acceptance Recommendation — Batch 02 Final Audit

**Audit Date:** 2026-12-02  
**Mode:** Strict Read-Only Audit

## ۱. وضعیت نهایی هر بخش ممیزی

| بخش | عنوان | وضعیت نهایی | توضیح |
|---|---|---|---|
| بخش ۱ | بررسی Git و یکپارچگی تغییرات | **PASS WITH KNOWN LIMITATIONS** | Branch `master` و HEAD `098c0f7f2bc3dafa5191f95eaec5c904436f1b7a` دست‌نخورده و تمام تغییرات Batch 02 حفظ شده‌اند؛ وجود تغییرات uncommitted از فازهای 19.8–20.3 و فایل‌های `media/` به‌عنوان وضعیت فعلی مخزن ثبت شد. |
| بخش ۲ | بررسی شکست‌های اولیه تست‌ها و اجرای مجدد | **PASS WITH KNOWN LIMITATIONS** | تمام تست‌های Retry و اجرای مستقل ممیزی (`pytest`: 649 passed؛ `tsc`: 0 errors؛ Vitest هدفمند: 84/84 passed) موفق بودند، اما Log اجراهای شکست‌خورده اولیه روی دیسک موجود نیست و علت اولیه آن‌ها `UNRESOLVED` باقی می‌ماند. |
| بخش ۳ | ممیزی RBAC (Backend & Frontend) | **PASS WITH KNOWN LIMITATIONS** | جداسازی `IsCalculatorCatalogAdmin` و `IsCalculatorAdmin` با Frontend هماهنگ است، `product_manager` به زون‌ها دسترسی ندارد و `analyst` در Backend فقط‌خواندنی است. شکاف جزئی در پوشش تست صریح برخی Endpointها (Categories, Achievements, `PUT/PATCH/DELETE` برای `analyst`) وجود دارد. |
| بخش ۴ | ممیزی حذف رکوردهای تاریخچه‌دار | **PASS WITH KNOWN LIMITATIONS** | محافظت `409 Conflict` و نمایش پیام Backend در UI برای موارد استاندارد صحیح است؛ ریسک‌های سطح Low شامل عدم بررسی مستقیم `variants` هنگام حذف `Appliance` و نبود `transaction.atomic()` در `destroy` مشاهده شد. |
| بخش ۵ | Release Gateها (`RG-01`, `RG-02`) | **BLOCKED / DEFERRED** | `RG-01` (Docker/Linux) به‌دلیل نبود Docker روی میزبان ویندوز در وضعیت **`BLOCKED / NOT VERIFIED`** و `RG-02` (Migrations `users.0003`, `calculator.0011`, `0012`) در وضعیت **`DEFERRED TO RELEASE`** قرار دارند. |

---

## ۲. تصمیم پیشنهادی نهایی

### **`ACCEPT WITH DEFERRED RELEASE GATES`**

**استدلال:**
- پیاده‌سازی کدهای Batch 02 (Phases 20.4 – 20.6) از نظر عملکردی، امنیتی، فرمول‌های مهندسی مصوب و پایداری تست‌ها (649 تست Backend، `tsc` بدون خطا و تست‌های Frontend) قابل قبول است و هیچ باگ مسدودکننده (Blocker) در منطق برنامه یافت نشد.
- با این حال، بسته شدن نهایی برای **انتشار در Staging/Production** منوط به بستن دو Release Gate باز (`RG-01`: ساخت و تست دود Docker/Linux و `RG-02`: بکاپ و اجرای Migrationهای `users.0003`، `calculator.0011` و `0012`) است.

---

## ۳. اصلاحات اختیاری با اولویت پایین (Non-Blocking Hardening — بدون اجرا در این ممیزی)

در صورت تمایل مالک پروژه پیش از انتشار یا در فاز بعدی، موارد زیر برای سخت‌سازی بیشتر پیشنهاد می‌شوند (هیچ‌کدام در این ممیزی اعمال نشده‌اند):

1. **بررسی Variantهای فرزند در حذف `Appliance` و اتمیک کردن `destroy`:**
   - **فایل/Endpoint:** `AbrEnergy/apps/calculator/api/v1/views/catalog.py` → `AdminApplianceDetailView.destroy` (خطوط 91–98) و سایر متدهای `destroy` (خطوط 139–146، 184–192، 410–420).
   - **مسئله:** بررسی `CalculationHistory` فقط `instance.id` را چک می‌کند و شناسه Variantهای فرزند را چک نمی‌کند؛ همچنین بین `.exists()` و `super().destroy()` بلاک `transaction.atomic()` وجود ندارد.
   - **حداقل اصلاح پیشنهادی:** افزودن بررسی `instance.variants.values_list("id", flat=True)` در `AdminApplianceDetailView.destroy` و قرار دادن بررسی + `super().destroy()` داخل `with transaction.atomic():`.
   - **تأثیر و ریسک:** ریسک بسیار پایین؛ از حذف ناخواسته `Appliance` در حالتی که فقط `variant_id` در تاریخچه ثبت شده باشد جلوگیری می‌کند.

2. **تکمیل پوشش تست RBAC برای `categories`, `achievements`, `analyst` و `admin-permissions.test.ts`:**
   - **فایل‌ها:** `AbrEnergy/apps/calculator/tests/test_phase20_4_catalog_admin.py` و `abr-energy-frontend/src/lib/admin-permissions.test.ts`.
   - **مسئله:** `product_manager` روی `/admin/categories/` و `/admin/achievements/` و `analyst` روی متدهای `PUT/PATCH/DELETE` و `canManageCalculatorCatalog`/`canManageZoning` به‌طور صریح تست نشده‌اند.
   - **حداقل اصلاح پیشنهادی:** افزودن Assertهای صریح برای تمام نقش‌ها و Endpointهای باقی‌مانده در فایل‌های تست موجود.
   - **تأثیر و ریسک:** بدون ریسک روی کد تولیدی؛ صرفاً افزایش اطمینان رگرسیون.
