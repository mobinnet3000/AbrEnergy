# گزارش نهایی ممیزی مستقل پذیرش — Phase 19.1 (Read-Only Acceptance Audit)

## ۱. خلاصه اجرایی
ممیزی مستقل و Read-Only روی پیاده‌سازی **Phase 19 (Admin Analytics, BI & Excel Reporting)** انجام شد. هیچ فایل سورس، تست یا Migration تغییر داده نشد و هیچ تغییری در دیتابیس Production اعمال نگردید.

- **وضعیت کلی پذیرش**: **PARTIAL (مشروط به رفع ۱ باگ FAIL در تجمیع جغرافیایی و ۴ مورد PARTIAL در همگرایی فیلترها/شمارش)**
- **تست‌های خودکار اجراشده**:
  - Backend (`pytest apps/calculator/tests/ -q`): **157/157 PASSED** (`docs/reports/phase-19.1/evidence/pytest-calculator-output.txt`)
  - Frontend (`vitest run src/app/[locale]/admin/analytics/page.test.tsx`): **6/6 PASSED** (`docs/reports/phase-19.1/evidence/vitest-analytics-output.txt`)
  - Migration check (`makemigrations --check --dry-run`): **No changes detected**
  - راستی‌آزمایی مستقل با Fixtureهای کنترلی: **اجرا و لاگ کامل ثبت شد** (`docs/reports/phase-19.1/evidence/audit-verification-output.txt`)

## ۲. وضعیت حوزه‌های ممیزی‌شده

| حوزه | وضعیت | گزارش تفصیلی |
| :--- | :---: | :--- |
| ۱. Data Source و KPIها | **PARTIAL** | [kpi-validation.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/kpi-validation.md) |
| ۲. Appliance Analytics | **PARTIAL** | [kpi-validation.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/kpi-validation.md) |
| ۳. Geography و Capacity | **FAIL** | [kpi-validation.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/kpi-validation.md) |
| ۴. فیلترها و هم‌ترازی API/Excel | **PARTIAL** | [filters-validation.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/filters-validation.md) |
| ۵. خروجی Excel | **PASS** | [excel-validation.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/excel-validation.md) |
| ۶. پوشش E2E (Playwright) | **PARTIAL** | [e2e-coverage-audit.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/e2e-coverage-audit.md) |
| ۷. Regression و Migration | **PASS** | [regression-audit.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/regression-audit.md) |

## ۳. یافته‌های کلیدی (نیازمند تأیید مالک پروژه پیش از اصلاح)
جزئیات کامل در [findings.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/findings.md) ثبت شده است:
1. **F-01 (FAIL — High)**: در `get_geography_analytics` / `_merge_bucket` (`analytics_service.py:771-809`)، میانگین‌های مصرف، ظرفیت PV و تعداد پنل با `calculations_count` وزن‌دهی می‌شوند نه تعداد رکوردهای `> 0`. در حضور رکوردهای صفر، میانگین استانی/زونی با `overview/` مغایرت دارد (`8000.0 Wh` و `1.67 kW` به جای `7000.0 Wh` و `1.5 kW`).
2. **F-02 (PARTIAL — Medium)**: `get_filtered_energy_cards_qs` (`analytics_service.py:323-351`) فیلترهای `system_type`، `category_id` و `appliance_id` را نادیده می‌گیرد.
3. **F-03 (PARTIAL — Medium)**: `_matching_calc_ids_for_appliance_filters` (`analytics_service.py:247-278`) فقط `appliances` را می‌خواند و `calculation_details.energy.appliances` را برخلاف `get_appliances_analytics` بررسی نمی‌کند.
4. **F-04 (PARTIAL — Medium)**: `new_calculator_users` در `get_trends_analytics` (`analytics_service.py:541-563`) فیلترهای غیرتاریخی را اعمال نمی‌کند.
5. **F-05 (PARTIAL — Low)**: `variant_stats` در `get_appliances_analytics` (`analytics_service.py:682-693`) فاقد `seen_variants_in_calc` است و در صورت تکرار یک Variant در یک محاسبه، `usage_count` را دوبار می‌شمارد.
6. **F-06 (PARTIAL — Low)**: تست E2E (`phase-19-analytics.spec.ts`) صحت مقادیر عددی KPIها و محتوای فایل XLSX دانلودشده را Assert نمی‌کند و تنها ۳ فیلتر را پوشش می‌دهد.

## ۴. شواهد (Evidence)
- [pytest-calculator-output.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/evidence/pytest-calculator-output.txt)
- [vitest-analytics-output.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/evidence/vitest-analytics-output.txt)
- [audit-verification-output.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/evidence/audit-verification-output.txt)
- [sample-xlsx-inspection.txt](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-19.1/evidence/sample-xlsx-inspection.txt)

مطابق محدودیت فاز، هیچ اصلاحی روی کد انجام نشده و منتظر تأیید مالک پروژه هستیم.
