# RBAC Audit Matrix — Batch 02 Final Verification

**Audit Date:** 2026-12-02  
**Inspected Files:**
- `AbrEnergy/apps/calculator/api/v1/views/catalog.py` (`IsCalculatorAdmin`, `IsCalculatorCatalogAdmin`)
- `AbrEnergy/apps/calculator/api/v1/views/energy_card.py` (`AdminAchievement*`, `AdminEnvironmentalFactor*`)
- `AbrEnergy/apps/calculator/api/v1/urls/__init__.py`
- `abr-energy-frontend/src/lib/admin-permissions.ts`
- `abr-energy-frontend/src/config/navigation.ts`
- `abr-energy-frontend/src/app/[locale]/admin/{appliances,panels,zones,achievements}/page.tsx`
- `AbrEnergy/apps/calculator/tests/test_phase20_4_catalog_admin.py`
- `abr-energy-frontend/src/lib/admin-permissions.test.ts`

## ۱. ماتریس دسترسی RBAC (Backend vs Frontend)

| Role | Resource | Read | Create | Update | Delete | Backend/Frontend Match |
|---|---|---|---|---|---|---|
| `super_admin` | Appliances | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `super_admin` | Appliance Categories | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `super_admin` | Appliance Variants | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `super_admin` | Solar Panels | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `super_admin` | Achievements | Allow | Allow | Allow | Allow | **MATCH** |
| `super_admin` | Cities & Provinces | Allow | Allow (Cities) / List (Provinces) | Allow (Cities) | Allow (Cities) | **MATCH** |
| `super_admin` | PSH Zones | Allow | Allow | Allow | Allow | **MATCH** |
| `website_admin` | Appliances | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `website_admin` | Appliance Categories | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `website_admin` | Appliance Variants | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `website_admin` | Solar Panels | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `website_admin` | Achievements | Allow | Allow | Allow | Allow | **MATCH** |
| `website_admin` | Cities & Provinces | Allow | Allow (Cities) / List (Provinces) | Allow (Cities) | Allow (Cities) | **MATCH** |
| `website_admin` | PSH Zones | Allow | Allow | Allow | Allow | **MATCH** |
| `engineer` | Appliances | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `engineer` | Appliance Categories | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `engineer` | Appliance Variants | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `engineer` | Solar Panels | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `engineer` | Achievements | Allow | Allow | Allow | Allow | **MATCH** |
| `engineer` | Cities & Provinces | Allow | Allow (Cities) / List (Provinces) | Allow (Cities) | Allow (Cities) | **MATCH** |
| `engineer` | PSH Zones | Allow | Allow | Allow | Allow | **MATCH** |
| `product_manager` | Appliances | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `product_manager` | Appliance Categories | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `product_manager` | Appliance Variants | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `product_manager` | Solar Panels | Allow | Allow | Allow | Allow (409 if in history) | **MATCH** |
| `product_manager` | Achievements | Allow | Allow | Allow | Allow | **MATCH** |
| `product_manager` | Cities & Provinces | **Deny (403)** | **Deny (403)** | **Deny (403)** | **Deny (403)** | **MATCH** (UI hidden + API 403) |
| `product_manager` | PSH Zones | **Deny (403)** | **Deny (403)** | **Deny (403)** | **Deny (403)** | **MATCH** (UI hidden + API 403) |
| `analyst` | Appliances | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |
| `analyst` | Appliance Categories | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |
| `analyst` | Appliance Variants | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |
| `analyst` | Solar Panels | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |
| `analyst` | Achievements | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |
| `analyst` | Cities & Provinces | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |
| `analyst` | PSH Zones | Allow (API GET) / Hidden (Nav) | **Deny (403)** | **Deny (403)** | **Deny (403)** | **SAFE / MINOR UI DIFF** |

## ۲. یافته‌های کلیدی RBAC
1. **عدم دسترسی `product_manager` به زون‌ها، شهرها و Environmental Factors:**
   - `AdminSolarZoneListCreateView`, `AdminSolarZoneDetailView`, `AdminProvinceListView`, `AdminCityListCreateView`, `AdminCityDetailView`, `bulk_assign_zone`, `trigger_excel_import` و `AdminEnvironmentalFactor*` همگی از `IsCalculatorAdmin` استفاده می‌کنند که `product_manager` را با `403 Forbidden` مسدود می‌کند.
   - در Frontend نیز `canManageZoning` و `navigation.ts` (`/admin/zones`) نقش `product_manager` را شامل نمی‌شوند.
2. **رفتار فقط‌خواندنی `analyst`:**
   - در Backend، هر دو کلاس `IsCalculatorAdmin` و `IsCalculatorCatalogAdmin` برای `analyst` فقط `request.method in permissions.SAFE_METHODS` (`GET`, `HEAD`, `OPTIONS`) را مجاز می‌دانند؛ تمام درخواست‌های `POST`, `PUT`, `PATCH`, `DELETE` با `403 Forbidden` مسدود می‌شوند.
   - در Frontend، `navigation.ts` و `canManageCalculatorCatalog`/`canManageZoning` آیتم‌های منوی کاتالوگ/زون‌ها را به `analyst` نمایش نمی‌دهند (سیاست ایمن، بدون امکان نوشتن).
3. **استقلال امنیت API از UI:**
   - تمام Endpointهای ادمین کاتالوگ و زون در Backend مستقیماً با `permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin | IsCalculatorAdmin]` محافظت می‌شوند، لذا درخواست مستقیم API بدون UI نیز کاملاً تحت کنترل است.

## ۳. شکاف‌های پوشش تست (Test Coverage Gaps)
- `test_phase20_4_catalog_admin.py` دسترسی `product_manager` را روی Appliances، Variants، Solar Panels و مسدودیت Zones/Cities تست می‌کند، اما **پوشش تست صریح** برای موارد زیر در تست‌های جدید Batch 02 وجود ندارد (هرچند منطق در کلاس مشترک `IsCalculatorCatalogAdmin` یکسان است):
  - `product_manager` روی `/admin/categories/` و `/admin/achievements/` و متدهای `PUT`/`PATCH`/`DELETE`.
  - `analyst` روی تمام Endpointهای غیر از `/admin/appliances/` (مثلاً `PUT`/`PATCH`/`DELETE` روی دسته‌بندی‌ها، پنل‌ها، زون‌ها و دستاوردها).
- در Frontend، `admin-permissions.test.ts` توابع جدید `canManageCalculatorCatalog` و `canManageZoning` را به‌صورت مستقیم Unit Test نکرده است (فقط در ساختار کلی `admin-permissions.ts` تعریف شده‌اند).
