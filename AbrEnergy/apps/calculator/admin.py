from django.contrib import admin
from apps.calculator.models import (
    CalculationHistory,
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    SolarZone,
    Province,
    City,
)


@admin.register(CalculationHistory)
class CalculationHistoryAdmin(admin.ModelAdmin):
    list_display = [
        "user", "city", "system_type", "battery_type",
        "daily_consumption", "panel_count", "estimated_cost",
        "roi_years", "created_at",
    ]
    list_filter = ["system_type", "battery_type"]
    search_fields = ["city", "user__email"]
    date_hierarchy = "created_at"
    readonly_fields = [
        "user", "session_id", "daily_consumption", "city",
        "irradiation", "battery_type", "system_type",
        "panel_capacity", "panel_count", "battery_capacity",
        "inverter_power", "estimated_cost", "roi_years", "created_at",
    ]
    list_per_page = 25


class ApplianceVariantInline(admin.TabularInline):
    model = ApplianceVariant
    extra = 1
    fields = [
        "name", "model_identifier", "power_w", "default_daily_hours",
        "is_active", "display_order",
    ]


@admin.register(ApplianceCategory)
class ApplianceCategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "name_en", "slug", "display_order", "is_active", "created_at"]
    list_filter = ["is_active"]
    search_fields = ["name", "name_en", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    list_editable = ["display_order", "is_active"]


@admin.register(Appliance)
class ApplianceAdmin(admin.ModelAdmin):
    list_display = [
        "name", "effective_category", "default_power_w", "default_daily_hours",
        "is_complete", "is_active", "display_order", "created_at",
    ]
    list_filter = ["is_active", "category"]
    search_fields = ["name", "name_en", "category_name", "subcategory"]
    inlines = [ApplianceVariantInline]
    list_editable = ["is_active", "display_order"]


@admin.register(ApplianceVariant)
class ApplianceVariantAdmin(admin.ModelAdmin):
    list_display = [
        "name", "appliance", "model_identifier", "power_w", "default_daily_hours",
        "is_active", "display_order",
    ]
    list_filter = ["is_active", "appliance__category"]
    search_fields = ["name", "name_en", "model_identifier", "appliance__name"]


@admin.register(SolarZone)
class SolarZoneAdmin(admin.ModelAdmin):
    list_display = ["name", "display_name", "code", "psh_value", "color", "is_active", "display_order"]
    list_editable = ["psh_value", "color", "is_active", "display_order"]
    search_fields = ["name", "display_name", "code"]


@admin.register(Province)
class ProvinceAdmin(admin.ModelAdmin):
    list_display = ["name", "name_en", "slug", "cities_count", "is_active"]
    search_fields = ["name", "name_en", "slug"]
    prepopulated_fields = {"slug": ("name",)}

    def cities_count(self, obj):
        return obj.cities.count()
    cities_count.short_description = "Cities"


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ["name", "province", "psh", "zone", "average_temperature", "optimum_tilt", "is_active"]
    list_filter = ["province", "zone", "is_active"]
    search_fields = ["name", "name_en", "province__name"]
    list_select_related = ["province", "zone"]
    list_per_page = 50
