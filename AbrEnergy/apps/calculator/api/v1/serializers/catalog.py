from decimal import Decimal
from rest_framework import serializers
from apps.calculator.catalog_i18n import resolve_localized_name, resolve_request_locale
from apps.calculator.psh_zones import OFFICIAL_PSH_ZONES_BY_CODE, validate_psh_value
from apps.calculator.models import (
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    SolarZone,
    Province,
    City,
    SolarPanel,
)


class LocalizedCatalogSerializerMixin(serializers.Serializer):
    """Shared locale resolution and optional-field normalization for catalog serializers."""

    localized_name = serializers.SerializerMethodField()
    name_en = serializers.CharField(max_length=150, required=False, allow_blank=True, allow_null=True)
    name_ar = serializers.CharField(max_length=150, required=False, allow_blank=True, allow_null=True)

    def _request_locale(self) -> str:
        return resolve_request_locale(self.context.get("request"))

    def get_localized_name(self, obj) -> str:
        return resolve_localized_name(obj, self._request_locale())

    def validate_name_en(self, value):
        return (value or "").strip()

    def validate_name_ar(self, value):
        return (value or "").strip()


class ApplianceCategorySerializer(LocalizedCatalogSerializerMixin, serializers.ModelSerializer):
    appliances_count = serializers.SerializerMethodField()
    name_en = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)
    name_ar = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = ApplianceCategory
        fields = [
            "id", "name", "name_en", "name_ar", "localized_name",
            "slug", "icon", "image",
            "display_order", "is_active", "appliances_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_appliances_count(self, obj):
        annotated = getattr(obj, "annotated_appliances_count", None)
        if annotated is not None:
            return annotated
        return obj.appliances.count()


class ApplianceVariantSerializer(LocalizedCatalogSerializerMixin, serializers.ModelSerializer):
    appliance_name = serializers.ReadOnlyField(source="appliance.name")
    localized_appliance_name = serializers.SerializerMethodField()
    category_id = serializers.ReadOnlyField(source="appliance.category_id")
    category_name = serializers.ReadOnlyField(source="appliance.effective_category")

    class Meta:
        model = ApplianceVariant
        fields = [
            "id", "appliance", "appliance_name", "localized_appliance_name",
            "category_id", "category_name", "name", "name_en", "name_ar", "localized_name",
            "model_identifier", "power_w", "default_daily_hours",
            "min_daily_hours", "max_daily_hours", "default_quantity", "image", "image_url",
            "is_active", "display_order", "is_complete",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "is_complete", "created_at", "updated_at"]

    def get_localized_appliance_name(self, obj) -> str:
        return resolve_localized_name(obj.appliance, self._request_locale())

    def get_localized_name(self, obj) -> str:
        return resolve_localized_name(obj, self._request_locale(), extra_fallbacks=("model_identifier",))

    def validate_power_w(self, value):
        if value is not None and value < Decimal("0"):
            raise serializers.ValidationError("توان مصرفی باید عددی مثبت باشد.")
        return value

    def validate_default_daily_hours(self, value):
        if value is not None and not (Decimal("0.00") <= value <= Decimal("24.00")):
            raise serializers.ValidationError("ساعات کارکرد روزانه باید بین ۰ تا ۲۴ ساعت باشد.")
        return value

    def validate_default_quantity(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError("تعداد پیش‌فرض باید حداقل ۱ باشد.")
        return value

    def validate(self, attrs):
        min_h = attrs.get("min_daily_hours") or (self.instance.min_daily_hours if self.instance else None)
        max_h = attrs.get("max_daily_hours") or (self.instance.max_daily_hours if self.instance else None)
        if min_h is not None and max_h is not None and min_h > max_h:
            raise serializers.ValidationError({
                "min_daily_hours": "حداقل ساعات کارکرد نمی‌تواند از حداکثر بیشتر باشد."
            })
        return attrs


class ApplianceSerializer(LocalizedCatalogSerializerMixin, serializers.ModelSerializer):
    variants = ApplianceVariantSerializer(many=True, read_only=True)
    category_detail = ApplianceCategorySerializer(source="category", read_only=True)
    effective_category = serializers.ReadOnlyField()
    localized_category_name = serializers.SerializerMethodField()
    is_complete = serializers.ReadOnlyField()

    class Meta:
        model = Appliance
        fields = [
            "id", "category", "category_detail", "category_name", "subcategory",
            "effective_category", "localized_category_name",
            "name", "name_en", "name_ar", "localized_name", "description",
            "image", "image_url", "icon", "default_power_w", "default_daily_hours",
            "min_daily_hours", "max_daily_hours", "default_quantity", "model_or_variant",
            "is_active", "display_order", "is_complete", "variants",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "is_complete", "created_at", "updated_at"]

    def get_localized_category_name(self, obj) -> str:
        if obj.category:
            return resolve_localized_name(obj.category, self._request_locale())
        return (obj.category_name or "").strip() or "سایر"

    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("نام فارسی دستگاه الزامی است.")
        return value.strip()

    def validate_default_power_w(self, value):
        if value is not None and value < Decimal("0"):
            raise serializers.ValidationError("توان مصرفی پیش‌فرض باید عددی مثبت یا صفر باشد.")
        return value

    def validate_default_daily_hours(self, value):
        if value is not None and not (Decimal("0.00") <= value <= Decimal("24.00")):
            raise serializers.ValidationError("ساعات کارکرد روزانه باید بین ۰ تا ۲۴ ساعت باشد.")
        return value

    def validate_default_quantity(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError("تعداد پیش‌فرض باید حداقل ۱ باشد.")
        return value

    def validate(self, attrs):
        min_h = attrs.get("min_daily_hours") or (self.instance.min_daily_hours if self.instance else None)
        max_h = attrs.get("max_daily_hours") or (self.instance.max_daily_hours if self.instance else None)
        if min_h is not None and max_h is not None and min_h > max_h:
            raise serializers.ValidationError({
                "min_daily_hours": "حداقل ساعات کارکرد نمی‌تواند از حداکثر بیشتر باشد."
            })
        return attrs


class SolarZoneSerializer(serializers.ModelSerializer):
    cities_count = serializers.SerializerMethodField()
    name_en = serializers.SerializerMethodField()
    name_ar = serializers.SerializerMethodField()
    classification_rule = serializers.SerializerMethodField()

    class Meta:
        model = SolarZone
        fields = [
            "id", "code", "name", "name_en", "name_ar", "display_name", "psh_value", "color",
            "min_psh", "max_psh", "classification_rule", "description", "source_info",
            "is_active", "display_order", "cities_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_cities_count(self, obj):
        return obj.cities.count()

    def get_name_en(self, obj):
        spec = OFFICIAL_PSH_ZONES_BY_CODE.get(obj.code)
        return spec.name_en if spec else obj.name

    def get_name_ar(self, obj):
        spec = OFFICIAL_PSH_ZONES_BY_CODE.get(obj.code)
        return spec.name_ar if spec else obj.name

    def get_classification_rule(self, obj):
        spec = OFFICIAL_PSH_ZONES_BY_CODE.get(obj.code)
        return spec.classification_rule if spec else ""

    def validate_code(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("کد شناسه زون الزامی است.")
        return value.strip()

    def validate_psh_value(self, value):
        if value is None or value <= Decimal("0"):
            raise serializers.ValidationError("مقدار PSH باید بزرگتر از صفر باشد.")
        if value > Decimal("12.00"):
            raise serializers.ValidationError("مقدار PSH برای ایران نمی‌تواند بیش از ۱۲ ساعت در روز باشد.")
        return value

    def validate_color(self, value):
        if not value or not value.strip().startswith("#"):
            raise serializers.ValidationError("کد رنگ باید با فرمت هگزادسیمال معتبر باشد (مانند #10B981).")
        return value.strip()


class ProvinceSerializer(serializers.ModelSerializer):
    cities_count = serializers.SerializerMethodField()

    class Meta:
        model = Province
        fields = ["id", "name", "name_en", "slug", "is_active", "cities_count", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_cities_count(self, obj):
        return obj.cities.count()


class CitySerializer(serializers.ModelSerializer):
    province_name = serializers.ReadOnlyField(source="province.name")
    zone_code = serializers.ReadOnlyField(source="zone.code")
    zone_name = serializers.ReadOnlyField(source="zone.name")
    zone_name_en = serializers.SerializerMethodField()
    zone_name_ar = serializers.SerializerMethodField()
    zone_display_name = serializers.ReadOnlyField(source="zone.display_name")
    zone_color = serializers.ReadOnlyField(source="zone.color")
    zone_psh = serializers.ReadOnlyField(source="zone.psh_value")

    class Meta:
        model = City
        fields = [
            "id", "province", "province_name", "name", "name_en", "slug",
            "latitude", "longitude", "psh", "average_temperature", "optimum_tilt",
            "zone", "zone_code", "zone_name", "zone_name_en", "zone_name_ar",
            "zone_display_name", "zone_color", "zone_psh",
            "source_info", "is_active", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_zone_name_en(self, obj):
        if not obj.zone:
            return None
        spec = OFFICIAL_PSH_ZONES_BY_CODE.get(obj.zone.code)
        return spec.name_en if spec else obj.zone.name

    def get_zone_name_ar(self, obj):
        if not obj.zone:
            return None
        spec = OFFICIAL_PSH_ZONES_BY_CODE.get(obj.zone.code)
        return spec.name_ar if spec else obj.zone.name

    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("نام شهر الزامی است.")
        return value.strip()

    def validate_psh(self, value):
        try:
            return validate_psh_value(value)
        except ValueError as err:
            raise serializers.ValidationError(str(err))


class CityImportSerializer(serializers.Serializer):
    file_path = serializers.CharField(required=False, default="")
    assign_zones = serializers.BooleanField(required=False, default=False)


class SolarPanelSerializer(LocalizedCatalogSerializerMixin, serializers.ModelSerializer):
    product_sku = serializers.ReadOnlyField(source="product.sku")

    class Meta:
        model = SolarPanel
        fields = [
            "id", "name", "name_en", "name_ar", "localized_name",
            "model_name", "brand", "rated_power_w",
            "description", "efficiency_pct", "product", "product_sku",
            "is_active", "is_default", "display_order",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_localized_name(self, obj) -> str:
        return resolve_localized_name(obj, self._request_locale(), extra_fallbacks=("model_name",))

    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("نام پنل خورشیدی الزامی است.")
        return value.strip()

    def validate_rated_power_w(self, value):
        if value is None or value <= Decimal("0"):
            raise serializers.ValidationError("توان نامی پنل باید عددی بزرگتر از صفر باشد.")
        return value
