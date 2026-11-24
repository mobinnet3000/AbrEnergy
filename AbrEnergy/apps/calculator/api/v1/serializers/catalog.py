from decimal import Decimal
from rest_framework import serializers
from apps.calculator.models import (
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    SolarZone,
    Province,
    City,
)


class ApplianceCategorySerializer(serializers.ModelSerializer):
    appliances_count = serializers.SerializerMethodField()

    class Meta:
        model = ApplianceCategory
        fields = [
            "id", "name", "name_en", "slug", "icon", "image",
            "display_order", "is_active", "appliances_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_appliances_count(self, obj):
        return obj.appliances.count()


class ApplianceVariantSerializer(serializers.ModelSerializer):
    appliance_name = serializers.ReadOnlyField(source="appliance.name")

    class Meta:
        model = ApplianceVariant
        fields = [
            "id", "appliance", "appliance_name", "name", "name_en",
            "model_identifier", "power_w", "default_daily_hours",
            "min_daily_hours", "max_daily_hours", "image", "image_url",
            "is_active", "display_order", "is_complete",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "is_complete", "created_at", "updated_at"]

    def validate_power_w(self, value):
        if value is not None and value < Decimal("0"):
            raise serializers.ValidationError("توان مصرفی باید عددی مثبت باشد.")
        return value

    def validate_default_daily_hours(self, value):
        if value is not None and not (Decimal("0.00") <= value <= Decimal("24.00")):
            raise serializers.ValidationError("ساعات کارکرد روزانه باید بین ۰ تا ۲۴ ساعت باشد.")
        return value

    def validate(self, attrs):
        min_h = attrs.get("min_daily_hours") or (self.instance.min_daily_hours if self.instance else None)
        max_h = attrs.get("max_daily_hours") or (self.instance.max_daily_hours if self.instance else None)
        if min_h is not None and max_h is not None and min_h > max_h:
            raise serializers.ValidationError({
                "min_daily_hours": "حداقل ساعات کارکرد نمی‌تواند از حداکثر بیشتر باشد."
            })
        return attrs


class ApplianceSerializer(serializers.ModelSerializer):
    variants = ApplianceVariantSerializer(many=True, read_only=True)
    category_detail = ApplianceCategorySerializer(source="category", read_only=True)
    effective_category = serializers.ReadOnlyField()
    is_complete = serializers.ReadOnlyField()

    class Meta:
        model = Appliance
        fields = [
            "id", "category", "category_detail", "category_name", "subcategory",
            "effective_category", "name", "name_en", "description",
            "image", "image_url", "default_power_w", "default_daily_hours",
            "min_daily_hours", "max_daily_hours", "model_or_variant",
            "is_active", "display_order", "is_complete", "variants",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "is_complete", "created_at", "updated_at"]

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

    class Meta:
        model = SolarZone
        fields = [
            "id", "code", "name", "display_name", "psh_value", "color",
            "min_psh", "max_psh", "description", "source_info",
            "is_active", "display_order", "cities_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_cities_count(self, obj):
        return obj.cities.count()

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
    zone_name = serializers.ReadOnlyField(source="zone.name")
    zone_display_name = serializers.ReadOnlyField(source="zone.display_name")
    zone_color = serializers.ReadOnlyField(source="zone.color")
    zone_psh = serializers.ReadOnlyField(source="zone.psh_value")

    class Meta:
        model = City
        fields = [
            "id", "province", "province_name", "name", "name_en", "slug",
            "latitude", "longitude", "psh", "average_temperature", "optimum_tilt",
            "zone", "zone_name", "zone_display_name", "zone_color", "zone_psh",
            "source_info", "is_active", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("نام شهر الزامی است.")
        return value.strip()

    def validate_psh(self, value):
        if value is None or value <= Decimal("0"):
            raise serializers.ValidationError("مقدار PSH باید بزرگتر از صفر باشد.")
        if value > Decimal("12.00"):
            raise serializers.ValidationError("مقدار PSH نامعتبر است.")
        return value


class CityImportSerializer(serializers.Serializer):
    file_path = serializers.CharField(required=False, default="")
    assign_zones = serializers.BooleanField(required=False, default=False)
