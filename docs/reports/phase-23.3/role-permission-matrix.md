# خلاصه ماتریس Role و Permission — Phase 23.3

ماتریس کامل و مرجع در [role-matrix-fa.md](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/user-guides/role-matrix-fa.md) به‌روزرسانی شده است.

## فهرست کلاس‌های مجوز تاییدشده از کد واقعی
1. `IsSuperAdmin` (`apps/users/api/v1/permissions.py:5`) — فقط `super_admin`
2. `IsAdminUser` (`apps/users/api/v1/permissions.py:14`) — `super_admin`, `website_admin`
3. `IsContentManager` (`apps/users/api/v1/permissions.py:23`) — `super_admin`, `website_admin`, `content_manager`
4. `IsEngineer` (`apps/users/api/v1/permissions.py:36`) — `super_admin`, `website_admin`, `engineer`
5. `IsProductManager` (`apps/users/api/v1/permissions.py:49`) — `super_admin`, `website_admin`, `content_manager`, `product_manager`
6. `IsSupportManager` (`apps/users/api/v1/permissions.py:64`) — `super_admin`, `website_admin`, `support_manager`
7. `IsSEOManager` (`apps/users/api/v1/permissions.py:78`) — `super_admin`, `website_admin`, `content_manager`, `seo_manager`
8. `IsStaffOrAnalyst` (`apps/users/api/v1/permissions.py:93`) — پرسنل کامل + `analyst` فقط‌خواندنی
9. `IsActivityLogViewer` (`apps/users/api/v1/permissions.py:111`) — `super_admin`, `website_admin`, `analyst`
10. `IsAnalyticsViewer` (`apps/users/api/v1/permissions.py:125`) — `super_admin`, `website_admin`, `analyst`, `engineer` (فقط `GET/HEAD/OPTIONS`)
11. `IsOwner` (`apps/users/api/v1/permissions.py:142`) — مالک رکورد یا `super_admin`/`website_admin`
12. `IsCalculatorAdmin` (`apps/calculator/api/v1/views/catalog.py:32`) — `super_admin`, `website_admin`, `engineer` + `analyst` فقط‌خواندنی
13. `IsCalculatorCatalogAdmin` (`apps/calculator/api/v1/views/catalog.py:47`) — `super_admin`, `website_admin`, `engineer`, `product_manager` + `analyst` فقط‌خواندنی
