from django.urls import path
from apps.calculator.api.v1.views import calculator, catalog

app_name = "calculator"

urlpatterns = [
    # Core Engineering Calculator endpoints
    path("calculate/", calculator.solar_calculate, name="solar-calculate"),
    path("pdf/", calculator.export_calculation_pdf, name="solar-pdf"),
    path("off-grid/", calculator.off_grid_calculate, name="off-grid-calculate"),
    path("history/", calculator.CalculationHistoryView.as_view(), name="calculation-history"),

    # Public Catalog & Zoning endpoints (for calculator integration)
    path("catalog/appliances/", catalog.public_appliances_catalog, name="public-appliances-catalog"),
    path("catalog/provinces/", catalog.public_provinces_list, name="public-provinces-list"),
    path("catalog/cities/", catalog.public_cities_list, name="public-cities-list"),
    path("catalog/zones/", catalog.public_zones_list, name="public-zones-list"),

    # Admin Appliance Management endpoints
    path("admin/appliances/", catalog.AdminApplianceListCreateView.as_view(), name="admin-appliances-list-create"),
    path("admin/appliances/<uuid:pk>/", catalog.AdminApplianceDetailView.as_view(), name="admin-appliance-detail"),
    path("admin/appliances/<uuid:pk>/toggle-active/", catalog.toggle_appliance_active, name="admin-appliance-toggle-active"),
    path("admin/appliances/<uuid:pk>/variants/", catalog.add_appliance_variant, name="admin-appliance-add-variant"),
    path("admin/variants/<uuid:pk>/", catalog.AdminApplianceVariantDetailView.as_view(), name="admin-variant-detail"),
    path("admin/variants/<uuid:pk>/toggle-active/", catalog.toggle_variant_active, name="admin-variant-toggle-active"),

    # Admin Categories
    path("admin/categories/", catalog.AdminApplianceCategoryListCreateView.as_view(), name="admin-categories-list-create"),
    path("admin/categories/<uuid:pk>/", catalog.AdminApplianceCategoryDetailView.as_view(), name="admin-category-detail"),

    # Admin Solar Radiation Zones
    path("admin/zones/", catalog.AdminSolarZoneListCreateView.as_view(), name="admin-zones-list-create"),
    path("admin/zones/<uuid:pk>/", catalog.AdminSolarZoneDetailView.as_view(), name="admin-zone-detail"),

    # Admin Cities and Provinces
    path("admin/provinces/", catalog.AdminProvinceListView.as_view(), name="admin-provinces-list"),
    path("admin/cities/", catalog.AdminCityListCreateView.as_view(), name="admin-cities-list-create"),
    path("admin/cities/<uuid:pk>/", catalog.AdminCityDetailView.as_view(), name="admin-city-detail"),
    path("admin/cities/bulk-assign-zone/", catalog.bulk_assign_zone, name="admin-cities-bulk-assign-zone"),
    path("admin/cities/import-excel/", catalog.trigger_excel_import, name="admin-cities-import-excel"),
]
