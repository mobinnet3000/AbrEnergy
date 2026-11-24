# کامل‌ترین سیاهه و شناسنامه اندپوینت‌های رابط برنامه‌نویسی کاربردی (API Endpoint Inventory)

**فاز ۱۲.۳۵.۲ — پروژه ابرانرژی (AbrEnergy)**
**تعداد کل اندپوینت‌های فعال ثبت‌شده:** 95

| اندپوینت (Endpoint) | متدهای HTTP | کلاس ویو (View/ViewSet) | وضعیت احراز هویت | کلاس‌های دسترسی (Permissions) | مالکیت شیء (Ownership) | داده حساس | نکات پیاده‌سازی |
|---|---|---|---|---|---|:---:|---|
| `/api/v1/admin/activity-log/` | GET, OPTIONS | `ActivityLogListView` | JWT / Session | `IsActivityLogViewer` | Role-gated Admin object | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/admin/articles/` | GET, POST, OPTIONS | `ArticleListView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/admin/articles/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ArticleDetailView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/admin/articles/<uuid:pk>/archive/` | POST, OPTIONS | `archive_article` | JWT / Session | `IsContentManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/articles/<uuid:pk>/publish/` | POST, OPTIONS | `publish_article` | JWT / Session | `IsContentManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/calculator/history/` | GET, OPTIONS | `AdminCalculationHistoryView` | JWT / Session | `IsAdminUser` | User-owned (Filtered to request.user) | Yes (User calculation specs) | - |
| `/api/v1/admin/contact-requests/` | GET, OPTIONS | `ContactAdminListView` | JWT / Session | `IsSupportManager` | Role-gated Admin object | Yes (Customer contact info / phone) | - |
| `/api/v1/admin/contact-requests/<uuid:pk>/` | GET, PUT, PATCH, OPTIONS | `ContactAdminDetailView` | JWT / Session | `IsSupportManager` | Role-gated Admin object | Yes (Customer contact info / phone) | - |
| `/api/v1/admin/contact-requests/<uuid:pk>/assign/` | PATCH, OPTIONS | `assign_contact` | JWT / Session | `IsSupportManager` | Role-gated Admin object | Yes (Customer contact info / phone) | - |
| `/api/v1/admin/dashboard/overview/` | GET, OPTIONS | `dashboard_overview` | JWT / Session | `(IsContentManager | IsSupportManager)` | Role-gated Admin object | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/admin/dashboard/recent-contacts/` | GET, OPTIONS | `recent_contacts` | JWT / Session | `IsSupportManager` | Role-gated Admin object | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/admin/dashboard/recent-inquiries/` | GET, OPTIONS | `recent_inquiries` | JWT / Session | `(IsSupportManager | IsEngineer)` | Role-gated Admin object | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/admin/dashboard/stats/` | GET, OPTIONS | `dashboard_stats` | JWT / Session | `IsSuperAdmin` | Role-gated Admin object | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/admin/gallery/categories/` | GET, POST, OPTIONS | `GalleryCategoryListView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/gallery/categories/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `GalleryCategoryDetailView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/gallery/images/` | GET, POST, OPTIONS | `GalleryAdminListView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/gallery/images/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `GalleryAdminDetailView` | JWT / Session | `IsAdminUser` | Role-gated Admin object | No | - |
| `/api/v1/admin/homepage/` | GET, PUT, PATCH, OPTIONS | `HomepageAdminView` | JWT / Session | `IsContentManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/homepage/preview-tokens/` | POST, OPTIONS | `PreviewTokenIssueView` | JWT / Session | `IsContentManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/homepage/preview/` | GET, OPTIONS | `HomepagePreviewView` | Optional (AllowAny) | `AllowAny` | Role-gated Admin object | No | - |
| `/api/v1/admin/product-categories/` | GET, POST, OPTIONS | `AdminCategoryListView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/product-categories/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `AdminCategoryDetailView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/product-categories/<uuid:pk>/duplicate/` | POST, OPTIONS | `AdminCategoryDuplicateView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/product-categories/<uuid:pk>/preview/` | GET, OPTIONS | `CategoryPreviewView` | Optional (AllowAny) | `AllowAny` | Role-gated Admin object | No | - |
| `/api/v1/admin/product-categories/attributes/` | GET, POST, OPTIONS | `AdminAttributeDefinitionView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/products/` | GET, POST, OPTIONS | `AdminProductListView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/products/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `AdminProductDetailView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/products/<uuid:pk>/duplicate/` | POST, OPTIONS | `AdminProductDuplicateView` | JWT / Session | `IsAuthenticated, IsProductManager` | Role-gated Admin object | No | - |
| `/api/v1/admin/products/<uuid:pk>/preview/` | GET, OPTIONS | `ProductPreviewView` | Optional (AllowAny) | `AllowAny` | Role-gated Admin object | No | - |
| `/api/v1/admin/project-inquiries/` | GET, OPTIONS | `ProjectInquiryAdminListView` | JWT / Session | `(IsSupportManager | IsEngineer)` | Role-gated Admin object | Yes (Customer contact info / phone) | - |
| `/api/v1/admin/project-inquiries/<uuid:pk>/` | GET, PUT, PATCH, OPTIONS | `ProjectInquiryAdminDetailView` | JWT / Session | `(IsSupportManager | IsEngineer)` | Role-gated Admin object | Yes (Customer contact info / phone) | - |
| `/api/v1/admin/project-inquiries/<uuid:pk>/assign/` | PATCH, OPTIONS | `assign_inquiry` | JWT / Session | `IsSupportManager` | Role-gated Admin object | Yes (Customer contact info / phone) | - |
| `/api/v1/admin/projects/` | GET, POST, OPTIONS | `ProjectListView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/projects/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ProjectDetailView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/seo/keywords/` | GET, POST, OPTIONS | `SeoKeywordListCreateView` | JWT / Session | `IsSeoAccess` | Role-gated Admin object | No | - |
| `/api/v1/admin/seo/keywords/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `SeoKeywordDetailView` | JWT / Session | `IsSeoAccess` | Role-gated Admin object | No | - |
| `/api/v1/admin/seo/keywords/export/` | GET, OPTIONS | `SeoKeywordExportView` | JWT / Session | `IsSeoAccess` | Role-gated Admin object | No | - |
| `/api/v1/admin/seo/overview/` | GET, OPTIONS | `SeoOverviewView` | JWT / Session | `IsSeoAccess` | Role-gated Admin object | No | - |
| `/api/v1/admin/service-categories/` | GET, POST, OPTIONS | `ServiceCategoryListView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/service-categories/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ServiceCategoryDetailView` | JWT / Session | `IsAuthenticated` | Role-gated Admin object | No | Dynamic get_permissions() per method |
| `/api/v1/admin/services/` | GET, POST, OPTIONS | `ServiceListView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/admin/services/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ServiceDetailView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/admin/site-config/` | GET, PUT, PATCH, OPTIONS | `SiteSettingsAdminView` | JWT / Session | `IsSuperAdmin` | Role-gated Admin object | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/admin/users/` | GET, POST, OPTIONS | `UserListView` | JWT / Session | `IsSuperAdmin` | Super Admin only | Yes (Credentials / PII / JWT) | - |
| `/api/v1/admin/users/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `UserDetailView` | JWT / Session | `IsSuperAdmin` | Super Admin only | Yes (Credentials / PII / JWT) | - |
| `/api/v1/admin/users/<uuid:pk>/change-role/` | PATCH, OPTIONS | `change_user_role` | JWT / Session | `IsSuperAdmin` | Super Admin only | Yes (Credentials / PII / JWT) | - |
| `/api/v1/articles/` | GET, POST, OPTIONS | `ArticleListView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/articles/<str:slug>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ArticleDetailView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/auth/login/` | POST, OPTIONS | `CustomTokenObtainPairView` | JWT / Session | `Default DRF (AllowAny/IsAuthenticated)` | None (Public / Global) | Yes (Credentials / PII / JWT) | - |
| `/api/v1/auth/logout/` | POST, OPTIONS | `LogoutView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | Yes (Credentials / PII / JWT) | - |
| `/api/v1/auth/password-change/` | PUT, PATCH, OPTIONS | `ChangePasswordView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | Yes (Credentials / PII / JWT) | - |
| `/api/v1/auth/password-reset/` | POST, OPTIONS | `password_reset_request` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Credentials / PII / JWT) | - |
| `/api/v1/auth/refresh/` | POST, OPTIONS | `TokenRefreshView` | JWT / Session | `Default DRF (AllowAny/IsAuthenticated)` | None (Public / Global) | Yes (Credentials / PII / JWT) | - |
| `/api/v1/auth/register/` | POST, OPTIONS | `RegisterView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Credentials / PII / JWT) | - |
| `/api/v1/calculator/history/` | GET, OPTIONS | `CalculationHistoryView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | Yes (User calculation specs) | User-filtered Queryset |
| `/api/v1/calculator/off-grid/` | POST, OPTIONS | `off_grid_calculate` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/categories/` | GET, POST, OPTIONS | `CategoryListCreateView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/categories/<slug:slug>/` | GET, PUT, PATCH, DELETE, OPTIONS | `CategoryDetailView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/contact/` | POST, OPTIONS | `ContactCreateView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Customer contact info / phone) | - |
| `/api/v1/contact/consultation/` | POST, OPTIONS | `ContactCreateView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Customer contact info / phone) | - |
| `/api/v1/contact/design-request/` | POST, OPTIONS | `ContactCreateView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Customer contact info / phone) | - |
| `/api/v1/gallery/` | GET, OPTIONS | `GalleryPublicView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/gallery/<slug:category_slug>/` | GET, OPTIONS | `GalleryPublicView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/health/` | GET, OPTIONS | `health` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/homepage/` | GET, OPTIONS | `HomepagePublicView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/media/` | GET, OPTIONS | `MediaListView` | JWT / Session | `IsContentManager` | None (Public / Global) | No | - |
| `/api/v1/media/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `MediaDetailView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/media/cleanup/` | POST, OPTIONS | `cleanup_temp_media` | JWT / Session | `IsAdminUser` | None (Public / Global) | No | - |
| `/api/v1/media/upload/` | POST, OPTIONS | `MediaUploadView` | JWT / Session | `IsContentManager` | None (Public / Global) | No | - |
| `/api/v1/notifications/` | GET, OPTIONS | `NotificationListView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | User-filtered Queryset |
| `/api/v1/notifications/<uuid:pk>/` | DELETE, OPTIONS | `delete_notification` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | - |
| `/api/v1/notifications/<uuid:pk>/read/` | PATCH, OPTIONS | `mark_read` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | - |
| `/api/v1/notifications/read-all/` | PATCH, OPTIONS | `mark_all_read_view` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | - |
| `/api/v1/notifications/unread-count/` | GET, OPTIONS | `unread_count` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | - |
| `/api/v1/product-categories/` | GET, OPTIONS | `CategoryListView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/product-categories/<str:slug>/` | GET, OPTIONS | `CategoryDetailView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/product-categories/resolve/` | GET, OPTIONS | `CategorySlugResolveView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/products/` | GET, OPTIONS | `ProductListView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/products/<str:slug>/` | GET, OPTIONS | `ProductDetailView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/products/documents/` | GET, OPTIONS | `PublicDocumentListView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/products/featured/` | GET, OPTIONS | `ProductFeaturedView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/products/resolve/` | GET, OPTIONS | `ProductSlugResolveView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/project-inquiry/` | POST, OPTIONS | `ProjectInquiryCreateView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Customer contact info / phone) | - |
| `/api/v1/projects/` | GET, POST, OPTIONS | `ProjectListView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/projects/<str:slug>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ProjectDetailView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/projects/by-type/<str:type>/` | GET, OPTIONS | `ProjectByTypeView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/projects/featured/` | GET, OPTIONS | `ProjectFeaturedView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | No | - |
| `/api/v1/service-categories/` | GET, POST, OPTIONS | `ServiceCategoryListView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/service-categories/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ServiceCategoryDetailView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/services/` | GET, POST, OPTIONS | `ServiceListView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/services/<str:slug>/` | GET, PUT, PATCH, DELETE, OPTIONS | `ServiceDetailView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | No | Dynamic get_permissions() per method; User-filtered Queryset |
| `/api/v1/site-config/` | GET, OPTIONS | `SiteSettingsPublicView` | Optional (AllowAny) | `AllowAny` | None (Public / Global) | Yes (Audit trails / Admin telemetry) | - |
| `/api/v1/tags/` | GET, POST, OPTIONS | `TagListCreateView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/tags/<uuid:pk>/` | GET, PUT, PATCH, DELETE, OPTIONS | `TagDetailView` | JWT / Session | `IsAuthenticated` | None (Public / Global) | No | Dynamic get_permissions() per method |
| `/api/v1/users/me/` | GET, PUT, PATCH, OPTIONS | `ProfileView` | JWT / Session | `IsAuthenticated` | User-owned (Filtered to request.user) | Yes (Credentials / PII / JWT) | - |
