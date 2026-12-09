# شواهد تستی و تطابق کد برای مستندات Role — Phase 23.3

## ۱. تست‌های خودکار RBAC و امنیت (Backend Pytest)
تمام موارد زیر در اجرای کامل `python -m pytest -q` (۶۶۰ تست، Exit Code `0`) تایید شده‌اند:
- `apps/users/tests/test_phase12_27_rbac.py` — تست تمام کلاس‌های `IsSuperAdmin`, `IsProductManager`, `IsSupportManager`, `IsSEOManager`, `IsStaffOrAnalyst`
- `apps/users/tests/test_phase12_28_rbac_comprehensive.py` — تست ماتریس جامع نقش‌ها و حفاظت آخرین Super Admin
- `apps/users/tests/test_phase12_35_functional_security_audit.py` — ممیزی امنیتی عملکردی
- `apps/users/tests/test_phase12_37_security_rbac_remediation.py` — تست عدم نشت پیش‌نویس و محدودیت‌های API
- `apps/users/tests/test_phase18_4_2_2_2_auth_hardening.py` و `test_phase18_4_2_2_auth_security.py` — تست `token_version` و ابطال توکن
- `apps/calculator/tests/test_phase19_analytics.py` — تست `IsAnalyticsViewer` (محدودیت `super_admin`, `website_admin`, `analyst`, `engineer` و رد سایر نقش‌ها با `403`)
- `apps/calculator/tests/test_phase20_4_catalog_admin.py` — تست `IsCalculatorAdmin` و `IsCalculatorCatalogAdmin`

## ۲. تست‌های واحد فرانت‌اند (Vitest)
- `src/lib/admin-permissions.test.ts` (9 tests passed)
- `src/config/navigation-cms.test.ts` (7 tests passed)
- `src/config/nav-separation.test.ts` (4 tests passed)
- `src/__tests__/phase-23-2-remediation-and-easter-egg.test.tsx` (4 tests passed)
