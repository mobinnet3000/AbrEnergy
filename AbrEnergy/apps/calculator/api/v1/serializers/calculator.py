from decimal import Decimal
from rest_framework import serializers
from apps.calculator.models import CalculationHistory


class ApplianceItemSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100, min_length=1, default="Appliance")
    power_w = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))
    quantity = serializers.IntegerField(min_value=1, default=1)
    usage_hours = serializers.DecimalField(
        max_digits=4,
        decimal_places=2,
        min_value=Decimal("0.01"),
        max_value=Decimal("24.00"),
    )


class SolarEngineeringCalculateSerializer(serializers.Serializer):
    appliances = ApplianceItemSerializer(many=True, allow_empty=False)
    psh = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0.01"))
    autonomy_days = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0.01"))
    battery_type = serializers.ChoiceField(choices=["lithium", "lead_acid"])
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    save_history = serializers.BooleanField(required=False, default=False)


# Legacy serializers preserved for backward compatibility
class CalculatorInputSerializer(serializers.Serializer):
    daily_consumption = serializers.DecimalField(max_digits=10, decimal_places=2)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="Tehran")
    irradiation = serializers.DecimalField(max_digits=5, decimal_places=2)
    battery_type = serializers.ChoiceField(choices=CalculationHistory.BATTERY_TYPE_CHOICES)
    system_type = serializers.ChoiceField(choices=CalculationHistory.SYSTEM_TYPE_CHOICES, default="off_grid")


class CalculatorResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalculationHistory
        fields = [
            "id", "daily_consumption", "city", "irradiation",
            "battery_type", "system_type",
            "panel_capacity", "panel_count", "battery_capacity",
            "inverter_power", "estimated_cost", "roi_years",
            "appliances", "autonomy_days", "calculation_details",
            "created_at",
        ]
        read_only_fields = fields


class CalculationHistoryListSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalculationHistory
        fields = [
            "id", "city", "system_type", "daily_consumption",
            "battery_type", "panel_capacity", "battery_capacity",
            "estimated_cost", "roi_years", "created_at",
        ]
