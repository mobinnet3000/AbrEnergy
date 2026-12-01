from django.contrib import admin
from apps.calculator.models import (
    CalculationHistory,
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    SolarZone,
    Province,
    City,
    SolarPanel,
    EnergyCard,
    EnergyCardShareToken,
    EnvironmentalFactor,
    Achievement,
    UserAchievement,
    UserProgress,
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
        "name", "name_en", "name_ar", "model_identifier", "power_w", "default_daily_hours", "default_quantity",
        "is_active", "display_order",
    ]


@admin.register(ApplianceCategory)
class ApplianceCategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "name_en", "name_ar", "slug", "display_order", "is_active", "created_at"]
    list_filter = ["is_active"]
    search_fields = ["name", "name_en", "name_ar", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    list_editable = ["display_order", "is_active"]


@admin.register(Appliance)
class ApplianceAdmin(admin.ModelAdmin):
    list_display = [
        "name", "name_en", "name_ar", "effective_category", "default_power_w", "default_daily_hours",
        "default_quantity", "icon", "is_complete", "is_active", "display_order", "created_at",
    ]
    list_filter = ["is_active", "category"]
    search_fields = ["name", "name_en", "name_ar", "category_name", "subcategory"]
    inlines = [ApplianceVariantInline]
    list_editable = ["is_active", "display_order"]


@admin.register(ApplianceVariant)
class ApplianceVariantAdmin(admin.ModelAdmin):
    list_display = [
        "name", "name_en", "name_ar", "appliance", "model_identifier", "power_w", "default_daily_hours",
        "default_quantity", "is_active", "display_order",
    ]
    list_filter = ["is_active", "appliance__category"]
    search_fields = ["name", "name_en", "name_ar", "model_identifier", "appliance__name"]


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


@admin.register(SolarPanel)
class SolarPanelAdmin(admin.ModelAdmin):
    list_display = ["name", "name_en", "name_ar", "model_name", "brand", "rated_power_w", "is_default", "is_active", "display_order", "created_at"]
    list_filter = ["is_active", "is_default", "brand"]
    search_fields = ["name", "name_en", "name_ar", "model_name", "brand", "description"]
    list_editable = ["is_default", "is_active", "display_order"]
    list_per_page = 25


@admin.register(EnergyCard)
class EnergyCardAdmin(admin.ModelAdmin):
    list_display = [
        "display_name", "city", "panel_count", "panel_model_name",
        "is_public", "phone_verified", "phone_consent", "sharing_consent", "created_at",
    ]
    list_filter = ["is_public", "battery_type", "phone_consent", "sharing_consent"]
    search_fields = ["display_name", "city", "province", "panel_model_name"]
    readonly_fields = ["id", "calculated_at", "created_at", "updated_at", "phone_verified"]
    list_per_page = 25


@admin.register(EnergyCardShareToken)
class EnergyCardShareTokenAdmin(admin.ModelAdmin):
    list_display = ["card", "is_active", "revoked_at", "last_accessed_at", "created_at"]
    list_filter = ["is_active"]
    readonly_fields = ["id", "token_hash", "created_at", "last_accessed_at", "revoked_at"]


@admin.register(Achievement)
class AchievementAdmin(admin.ModelAdmin):
    list_display = ["code", "title_fa", "title_en", "category", "points", "display_order", "is_active"]
    list_filter = ["is_active", "category"]
    search_fields = ["code", "title_fa", "title_en", "title_ar"]
    list_editable = ["points", "display_order", "is_active"]


@admin.register(UserAchievement)
class UserAchievementAdmin(admin.ModelAdmin):
    list_display = ["achievement", "user", "session_id", "unlocked_at"]
    list_filter = ["achievement"]
    readonly_fields = ["unlocked_at"]


@admin.register(UserProgress)
class UserProgressAdmin(admin.ModelAdmin):
    list_display = ["user", "session_id", "level", "total_points", "calculations_count", "cards_created_count", "cards_shared_count"]
    readonly_fields = ["updated_at"]


@admin.register(EnvironmentalFactor)
class EnvironmentalFactorAdmin(admin.ModelAdmin):
    list_display = [
        "reference_tree_species",
        "reference_tree_age_years",
        "version",
        "status",
        "is_verified",
        "is_active",
        "valid_from",
    ]
    list_filter = ["status", "is_verified", "is_active"]
    search_fields = ["reference_tree_species", "source_title", "doi", "version"]
    readonly_fields = ["id", "created_at", "updated_at"]
