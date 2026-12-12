import uuid
from decimal import Decimal
from rest_framework import serializers
from apps.calculator.models import Appliance, ApplianceVariant, CalculationHistory
from apps.calculator.services import MAX_APPLIANCE_QUANTITY


def resolve_catalog_appliance_item(
    appliance_id,
    variant_id,
    quantity: int,
    usage_hours: Decimal,
) -> dict:
    """
    Resolve and validate a catalog-backed appliance selection against the database.
    Enforces active status, variant ownership, DB-authoritative wattage, and permitted usage-hour bounds.
    """
    appliance = Appliance.objects.prefetch_related("variants").filter(id=appliance_id).first()
    if not appliance:
        raise serializers.ValidationError({
            "appliance_id": f"Appliance '{appliance_id}' was not found in the catalog."
        })
    if not appliance.is_active:
        raise serializers.ValidationError({
            "appliance_id": f"Appliance '{appliance.name}' ({appliance_id}) is inactive."
        })

    active_variants = [v for v in appliance.variants.all() if v.is_active]
    variant = None

    if variant_id is not None:
        variant = ApplianceVariant.objects.filter(id=variant_id).first()
        if not variant:
            raise serializers.ValidationError({
                "variant_id": f"Variant '{variant_id}' was not found in the catalog."
            })
        if variant.appliance_id != appliance.id:
            raise serializers.ValidationError({
                "variant_id": f"Variant '{variant_id}' does not belong to appliance '{appliance.name}' ({appliance_id})."
            })
        if not variant.is_active:
            raise serializers.ValidationError({
                "variant_id": f"Variant '{variant.name}' ({variant_id}) is inactive."
            })

        rated_power_w = variant.power_w if variant.power_w is not None else appliance.default_power_w
        min_h = variant.min_daily_hours if variant.min_daily_hours is not None else appliance.min_daily_hours
        max_h = variant.max_daily_hours if variant.max_daily_hours is not None else appliance.max_daily_hours
        resolved_name = f"{appliance.name} ({variant.name})"
    else:
        if active_variants:
            raise serializers.ValidationError({
                "variant_id": f"Appliance '{appliance.name}' ({appliance_id}) requires a valid variant_id."
            })
        rated_power_w = appliance.default_power_w
        min_h = appliance.min_daily_hours
        max_h = appliance.max_daily_hours
        resolved_name = appliance.name

    if rated_power_w is None or rated_power_w <= Decimal("0"):
        raise serializers.ValidationError({
            "appliance_id": f"Appliance '{resolved_name}' does not have a valid rated wattage configured."
        })

    effective_min = max(Decimal("0.01"), min_h) if min_h is not None else Decimal("0.01")
    effective_max = min(Decimal("24.00"), max_h) if max_h is not None else Decimal("24.00")

    if usage_hours < effective_min:
        raise serializers.ValidationError({
            "usage_hours": f"Usage hours ({usage_hours}) for '{resolved_name}' is below the permitted minimum ({effective_min} h/day)."
        })
    if usage_hours > effective_max:
        raise serializers.ValidationError({
            "usage_hours": f"Usage hours ({usage_hours}) for '{resolved_name}' exceeds the permitted maximum ({effective_max} h/day)."
        })

    return {
        "is_custom": False,
        "appliance_id": str(appliance.id),
        "variant_id": str(variant.id) if variant else None,
        "name": resolved_name,
        "power_w": rated_power_w,
        "quantity": quantity,
        "usage_hours": usage_hours,
    }


class ApplianceItemSerializer(serializers.Serializer):
    is_custom = serializers.BooleanField(required=False, default=False)
    appliance_id = serializers.UUIDField(required=False, allow_null=True)
    variant_id = serializers.UUIDField(required=False, allow_null=True)
    name = serializers.CharField(max_length=150, min_length=1, required=False, allow_blank=False)
    power_w = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=False,
        allow_null=True,
    )
    quantity = serializers.IntegerField(min_value=1, max_value=MAX_APPLIANCE_QUANTITY, default=1)
    usage_hours = serializers.DecimalField(
        max_digits=4,
        decimal_places=2,
        min_value=Decimal("0.01"),
        max_value=Decimal("24.00"),
    )

    def validate(self, attrs):
        is_custom = attrs.get("is_custom", False)
        appliance_id = attrs.get("appliance_id")
        variant_id = attrs.get("variant_id")
        quantity = attrs.get("quantity", 1)
        usage_hours = attrs["usage_hours"]
        power_w = attrs.get("power_w")

        if is_custom:
            if appliance_id is not None or variant_id is not None:
                raise serializers.ValidationError({
                    "appliance_id": "Custom appliances cannot reference catalog appliance_id or variant_id."
                })
            name = (attrs.get("name") or "").strip()
            if not name:
                raise serializers.ValidationError({
                    "name": "name is required for custom appliances."
                })
            if power_w is None:
                raise serializers.ValidationError({
                    "power_w": "power_w is required for custom appliances."
                })
            return {
                "is_custom": True,
                "name": name,
                "power_w": power_w,
                "quantity": quantity,
                "usage_hours": usage_hours,
            }

        if appliance_id is None:
            raise serializers.ValidationError({
                "appliance_id": "appliance_id is required for catalog appliances. Set is_custom=true for custom appliances."
            })

        if power_w is not None:
            raise serializers.ValidationError({
                "power_w": "Client-supplied power_w is not permitted for catalog appliances; rated wattage is resolved by the server."
            })

        return resolve_catalog_appliance_item(
            appliance_id=appliance_id,
            variant_id=variant_id,
            quantity=quantity,
            usage_hours=usage_hours,
        )


class SolarEngineeringCalculateSerializer(serializers.Serializer):
    appliances = ApplianceItemSerializer(many=True, allow_empty=False)
    psh = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0.01"))
    autonomy_days = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0.01"))
    battery_type = serializers.ChoiceField(choices=["lithium", "lead_acid"])
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    save_history = serializers.BooleanField(required=False, default=False)
    panel_id = serializers.UUIDField(required=False, allow_null=True)
    panel_rated_power_w = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        min_value=Decimal("0.01"),
        required=False,
        allow_null=True,
    )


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
    actual_array_capacity_kw = serializers.SerializerMethodField()
    actual_array_capacity_w = serializers.SerializerMethodField()
    panel_model_name = serializers.SerializerMethodField()
    panel_rated_power_w = serializers.SerializerMethodField()
    battery_energy_kwh = serializers.SerializerMethodField()
    nominal_voltage_v = serializers.SerializerMethodField()
    daily_consumption_wh = serializers.SerializerMethodField()
    has_pdf = serializers.SerializerMethodField()
    energy_card = serializers.SerializerMethodField()

    class Meta:
        model = CalculationHistory
        fields = [
            "id",
            "city",
            "system_type",
            "daily_consumption",
            "daily_consumption_wh",
            "irradiation",
            "battery_type",
            "nominal_voltage_v",
            "panel_capacity",
            "actual_array_capacity_kw",
            "actual_array_capacity_w",
            "panel_count",
            "panel_model_name",
            "panel_rated_power_w",
            "battery_capacity",
            "battery_energy_kwh",
            "autonomy_days",
            "appliances",
            "estimated_cost",
            "roi_years",
            "has_pdf",
            "energy_card",
            "created_at",
        ]

    def _details(self, obj: CalculationHistory) -> dict:
        return obj.calculation_details if isinstance(obj.calculation_details, dict) else {}

    def get_actual_array_capacity_kw(self, obj: CalculationHistory):
        solar = self._details(obj).get("solar") or {}
        return solar.get("actual_array_capacity_kw")

    def get_actual_array_capacity_w(self, obj: CalculationHistory):
        solar = self._details(obj).get("solar") or {}
        return solar.get("actual_array_capacity_w")

    def get_panel_model_name(self, obj: CalculationHistory):
        solar = self._details(obj).get("solar") or {}
        return solar.get("panel_model_name")

    def get_panel_rated_power_w(self, obj: CalculationHistory):
        solar = self._details(obj).get("solar") or {}
        return solar.get("panel_rated_power_w")

    def get_battery_energy_kwh(self, obj: CalculationHistory):
        battery = self._details(obj).get("battery") or {}
        return battery.get("battery_energy_kwh")

    def get_nominal_voltage_v(self, obj: CalculationHistory):
        battery = self._details(obj).get("battery") or {}
        if battery.get("nominal_voltage_v") is not None:
            return battery.get("nominal_voltage_v")
        if obj.battery_type == "lithium":
            return 48
        if obj.battery_type == "lead_acid":
            return 12
        return None

    def get_daily_consumption_wh(self, obj: CalculationHistory):
        energy = self._details(obj).get("energy") or {}
        return energy.get("total_energy_wh")

    def get_has_pdf(self, obj: CalculationHistory) -> bool:
        if isinstance(obj.calculation_details, dict) and obj.calculation_details:
            return True
        return bool(obj.daily_consumption and obj.daily_consumption > 0 and obj.irradiation and obj.irradiation > 0)

    def get_energy_card(self, obj: CalculationHistory):
        cards = list(obj.energy_cards.all())
        if not cards:
            return None
        card = cards[0]
        return {
            "id": str(card.id),
            "is_public": bool(card.is_public),
            "display_name": card.display_name or "",
        }


def _parse_uuid(value):
    if not value:
        return None
    try:
        return uuid.UUID(str(value))
    except (ValueError, TypeError, AttributeError):
        return None


class CalculationHistoryDetailSerializer(CalculationHistoryListSerializer):
    environmental_impact = serializers.SerializerMethodField()
    psh_zone = serializers.SerializerMethodField()
    visual_panel_count = serializers.SerializerMethodField()
    brand = serializers.SerializerMethodField()
    appliances = serializers.SerializerMethodField()

    class Meta(CalculationHistoryListSerializer.Meta):
        fields = CalculationHistoryListSerializer.Meta.fields + [
            "calculation_details",
            "environmental_impact",
            "psh_zone",
            "visual_panel_count",
            "brand",
        ]

    def get_appliances(self, obj: CalculationHistory):
        raw_items = obj.appliances if isinstance(obj.appliances, list) else []
        if not raw_items:
            return []

        app_uuids = []
        for item in raw_items:
            if isinstance(item, dict):
                uid = _parse_uuid(item.get("appliance_id"))
                if uid:
                    app_uuids.append(uid)

        catalog_map = {}
        if app_uuids:
            appliances_qs = (
                Appliance.objects.filter(id__in=app_uuids)
                .select_related("category")
                .prefetch_related("variants")
            )
            catalog_map = {str(app.id): app for app in appliances_qs}

        enriched = []
        for item in raw_items:
            if not isinstance(item, dict):
                continue
            row = dict(item)
            app_id = str(row.get("appliance_id") or "")
            app = catalog_map.get(app_id)
            if app:
                cat = app.category
                row["icon"] = app.icon or ""
                row["category_slug"] = cat.slug if cat else ""
                row["category_name"] = cat.name if cat else (app.category_name or "")
                row["category_name_en"] = cat.name_en if cat else ""
                row["category_name_ar"] = cat.name_ar if cat else ""
                row["appliance_name"] = app.name
                row["appliance_name_en"] = app.name_en or ""
                row["appliance_name_ar"] = app.name_ar or ""
                row["catalog_is_active"] = bool(app.is_active)

                var_id = str(row.get("variant_id") or "")
                matched_variant = None
                if var_id:
                    for v in app.variants.all():
                        if str(v.id) == var_id:
                            matched_variant = v
                            break
                if matched_variant:
                    row["variant_name"] = matched_variant.name
                    row["variant_name_en"] = matched_variant.name_en or ""
                    row["variant_name_ar"] = matched_variant.name_ar or ""
                    row["variant_is_active"] = bool(matched_variant.is_active)
                    row["min_daily_hours"] = (
                        float(matched_variant.min_daily_hours)
                        if matched_variant.min_daily_hours is not None
                        else (float(app.min_daily_hours) if app.min_daily_hours is not None else None)
                    )
                    row["max_daily_hours"] = (
                        float(matched_variant.max_daily_hours)
                        if matched_variant.max_daily_hours is not None
                        else (float(app.max_daily_hours) if app.max_daily_hours is not None else None)
                    )
                else:
                    row["variant_is_active"] = False if var_id else True
                    row["min_daily_hours"] = float(app.min_daily_hours) if app.min_daily_hours is not None else None
                    row["max_daily_hours"] = float(app.max_daily_hours) if app.max_daily_hours is not None else None
            elif app_id:
                row["catalog_is_active"] = False
                row["variant_is_active"] = False

            enriched.append(row)
        return enriched

    def get_environmental_impact(self, obj: CalculationHistory):
        from apps.calculator.environmental import get_documented_environmental_impact

        details = self._details(obj)
        energy = details.get("energy") or {}
        daily_kwh = energy.get("total_energy_kwh") or obj.daily_consumption
        return get_documented_environmental_impact(daily_kwh)

    def get_psh_zone(self, obj: CalculationHistory):
        from apps.calculator.output_presenter import get_public_psh_zone

        return get_public_psh_zone(obj.irradiation)

    def get_visual_panel_count(self, obj: CalculationHistory) -> int:
        from apps.calculator.output_presenter import bucket_visual_panel_count

        details = self._details(obj)
        solar = details.get("solar") or {}
        real_count = solar.get("panel_count", obj.panel_count)
        return bucket_visual_panel_count(real_count)

    def get_brand(self, obj: CalculationHistory):
        from apps.calculator.output_presenter import get_brand_context

        return get_brand_context()
