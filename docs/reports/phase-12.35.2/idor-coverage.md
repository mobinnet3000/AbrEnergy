# ممیزی جامع و گزارش شواهد کنترل‌های دسترسی مستقیم شیء (IDOR Audit Coverage)

**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**

| منبع داده (Resource) | اندپوینت (Endpoint) | سناریوی حمله / آزمون | رفتار مورد انتظار | رفتار واقعی سامانه | شواهد آزمون عینی | نتیجه ارزیابی |
|---|---|---|---|---|---|:---:|
| Notifications | `/api/v1/notifications/` | Anonymous request | `401` | `401` | Unauthenticated request denied | **PASS** |
| Notifications | `/api/v1/notifications/` | Owner accessing own resource | `200` | `200` | Returned 1 items | **PASS** |
| Notifications | `/api/v1/notifications/<uuid>/read/` | User accessing another user's notification | `404` | `404` | Filtered by recipient=request.user | **PASS** |
| Notifications | `/api/v1/notifications/<uuid>/` | User deleting another user's notification | `404` | `404` | Filtered by recipient=request.user | **PASS** |
| Calculation History | `/api/v1/calculator/history/` | User listing another user's calculations | `0 items of owner` | `0 items` | Filtered by user=request.user | **PASS** |
| User Profile | `/api/v1/users/me/` | Privilege escalation via PATCH role | `role remains customer` | `role=customer` | UserSerializer ignores role field | **PASS** |
| User Management | `/api/v1/admin/users/` | Customer accessing super_admin endpoint | `403` | `403` | IsSuperAdmin permission denies customer | **PASS** |
| User Management | `/api/v1/admin/users/` | Support Manager accessing super_admin endpoint | `403` | `403` | IsSuperAdmin permission denies non-super-admin | **PASS** |
| User Management | `/api/v1/admin/users/<uuid:pk>/` | Malformed UUID in path | `404` | `404` | Django URL UUID converter rejects invalid format | **PASS** |
| User Management | `/api/v1/admin/users/<uuid:pk>/` | Nonexistent UUID | `404` | `404` | Django get_object_or_404 returns 404 | **PASS** |
| Site Settings | `/api/v1/admin/site-config/` | Website Admin attempting to update Site Settings | `403` | `403` | IsSuperAdmin permission denies website_admin | **PASS** |
| Services | `/api/v1/admin/services/` | Product Manager attempting to create a service | `403` | `403` | IsContentManager permission denies product_manager | **PASS** |
| Projects | `/api/v1/admin/projects/` | Product Manager attempting to create a project | `403` | `403` | IsContentManager permission denies product_manager | **PASS** |
