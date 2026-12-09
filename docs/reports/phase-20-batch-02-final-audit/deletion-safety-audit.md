# Deletion Safety Audit — History-Linked Catalog Records

**Audit Date:** 2026-12-02  
**Inspected Views (`AbrEnergy/apps/calculator/api/v1/views/catalog.py`):**
- `AdminApplianceDetailView` (lines 86–98)
- `AdminApplianceVariantDetailView` (lines 134–146)
- `AdminApplianceCategoryDetailView` (lines 179–192)
- `AdminSolarPanelDetailView` (lines 405–420)

**Inspected Models (`AbrEnergy/apps/calculator/models.py`):**
- `CalculationHistory` (`appliances = JSONField`, `calculation_details = JSONField`)
- `Appliance` (`category = ForeignKey(..., on_delete=models.SET_NULL)`)
- `ApplianceVariant` (`appliance = ForeignKey(..., on_delete=models.CASCADE)`)
- `SolarPanel` (`product = ForeignKey(..., on_delete=models.SET_NULL)`)

## ۱. ارزیابی ۸ محور ممیزی

| محور بررسی | وضعیت | تحلیل و شواهد |
|---|---|---|
| ۱. بررسی تمام ارتباطات مستقیم و غیرمستقیم با `CalculationHistory` | **RISK** | در `AdminApplianceDetailView` فقط `appliances__icontains=str(instance.id)` بررسی می‌شود و شناسه Variantهای زیرمجموعه (`instance.variants`) به‌طور جداگانه چک نمی‌شود (در جریان عادی محاسبه‌گر `appliance_id` همراه `variant_id` ذخیره می‌شود، اما اگر رکوردی فقط `variant_id` داشته باشد پوشش داده نمی‌شود). در `AdminApplianceCategoryDetailView` تمام `app_id`های زیرمجموعه بررسی می‌شوند. در `AdminSolarPanelDetailView` هم `instance.id` و هم `instance.model_name` در `calculation_details` بررسی می‌شوند. |
| ۲. پوشش FKها و مدل‌های واسط | **PASS** | `CalculationHistory` ارجاع FK به `Appliance`/`ApplianceVariant`/`SolarPanel` ندارد و به‌صورت Snapshot در `JSONField` ذخیره می‌شود. `Appliance.category` از `SET_NULL` استفاده می‌کند و `SolarPanel.product` از `SET_NULL` استفاده می‌کند. |
| ۳. امکان حذف آبشاری (Cascade) ناخواسته | **RISK** | `ApplianceVariant.appliance` دارای `on_delete=models.CASCADE` است؛ اگر حذف `Appliance` به هر دلیل عبور کند (مثلاً در سناریوی نادر بند ۱)، Variantهای آن نیز Cascade Delete می‌شوند. حذف `ApplianceCategory` به‌دلیل `SET_NULL` باعث حذف دستگاه‌ها نمی‌شود. حذف `Appliance`/`SolarPanel`/`Category` هیچ‌گاه باعث حذف رکورد `CalculationHistory` نمی‌شود. |
| ۴. وجود Race Condition بین بررسی سابقه و حذف | **RISK** | هیچ‌یک از ۴ متد `destroy` در `transaction.atomic()` قرار ندارند و قفل دیتابیسی روی `JSONField` وجود ندارد. بین اجرای `.exists()` و `super().destroy()` به‌صورت تئوریک پنجره TOCTOU برای ثبت محاسبه هم‌زمان وجود دارد (احتمال عملی پایین، ریسک Low). |
| ۵. مجاز و امن بودن حذف رکورد بدون سابقه | **PASS** | در صورت نبود ارجاع در `CalculationHistory`، `super().destroy()` اجرا شده و پاسخ `204 No Content` برمی‌گردد (تأییدشده در `test_phase20_4_catalog_admin.py:177-178`). |
| ۶. صحت پاسخ `409 Conflict` در تمام موارد | **PASS** | هر ۴ View در صورت وجود سابقه دقیقاً `status.HTTP_409_CONFLICT` با کلید `{"detail": "..."}` و پیام فارسی راهنما برمی‌گردانند (تأییدشده در `test_phase20_4_catalog_admin.py:163-166`). |
| ۷. نمایش صحیح پیام خطای Backend در Frontend | **PASS** | در `abr-energy-frontend/src/app/[locale]/admin/appliances/page.tsx` (خطوط 228–231 و 273–276) برای حذف دستگاه و گونه، و در `abr-energy-frontend/src/app/[locale]/admin/panels/page.tsx` (خطوط 180–183) برای حذف پنل، `errRes?.detail` استخراج و از طریق `toast.error(...)` نمایش داده می‌شود. |
| ۸. سازگاری غیرفعال‌سازی (`is_active=False`) به‌عنوان جایگزین حذف | **PASS** | Endpointهای `toggle-active` وضعیت `is_active` را تغییر می‌دهند؛ Endpointهای عمومی کاتالوگ (`is_active=True`) رکورد غیرفعال را مخفی می‌کنند در حالی که Snapshotهای `CalculationHistory` و نمای ادمین کاملاً دست‌نخورده باقی می‌مانند. |

## ۲. جمع‌بندی ریسک‌های حذف
- **عملکرد اصلی (`409 Conflict` + پیشنهاد غیرفعال‌سازی + نمایش در UI):** صحیح و تست‌شده.
- **ریسک‌های غیربحرانی (Low):** عدم بررسی Variantهای فرزند هنگام حذف `Appliance`، استفاده از `icontains` روی `model_name` (احتمال False Positive محافظه‌کارانه)، و نبود `transaction.atomic()` در `destroy`.
