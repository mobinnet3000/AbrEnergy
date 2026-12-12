import re
from rest_framework import serializers
from apps.calculator.environmental import (
    get_documented_environmental_impact,
    get_environmental_metrics,
)
from apps.calculator.models import Achievement, EnergyCard, EnvironmentalFactor
from apps.calculator.output_presenter import (
    bucket_visual_panel_count,
    get_brand_context,
    get_public_psh_zone,
)


IRAN_PHONE_REGEX = re.compile(r"^09\d{9}$")


def validate_iran_phone(value: str) -> str:
    cleaned = (value or "").strip()
    if not IRAN_PHONE_REGEX.match(cleaned):
        raise serializers.ValidationError(
            "شماره موبایل معتبر نیست. لطفاً شماره ۱۱ رقمی با پیش‌شماره 09 وارد نمایید (مثال: 09123456789)."
        )
    return cleaned


class EnergyCardCreateSerializer(serializers.Serializer):
    history_id = serializers.UUIDField(required=True)
    display_name = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    province = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")


class EnergyCardPublishSerializer(serializers.Serializer):
    phone_number = serializers.CharField(max_length=15, required=True)
    phone_consent = serializers.BooleanField(required=True)
    sharing_consent = serializers.BooleanField(required=True)
    consent_version = serializers.CharField(max_length=32, required=False, default="v1.0")
    display_name = serializers.CharField(max_length=120, required=False, allow_blank=True)

    def validate_phone_number(self, value: str) -> str:
        return validate_iran_phone(value)

    def validate_phone_consent(self, value: bool) -> bool:
        if not value:
            raise serializers.ValidationError("رضایت صریح برای ثبت شماره تماس الزامی است.")
        return value

    def validate_sharing_consent(self, value: bool) -> bool:
        if not value:
            raise serializers.ValidationError("رضایت صریح برای انتشار عمومی کارت انرژی الزامی است.")
        return value


class EnergyCardDownloadSerializer(serializers.Serializer):
    """
    Private Energy Card PNG download does NOT require a phone number or phone consent (Phase 18.3).
    """
    lang = serializers.ChoiceField(choices=["fa", "en", "ar"], required=False, default="fa")
    share_token = serializers.CharField(max_length=256, required=False, allow_blank=True, default="")


class EnergyCardOwnerSerializer(serializers.ModelSerializer):
    has_active_share_token = serializers.SerializerMethodField()
    phone_collected = serializers.SerializerMethodField()
    environmental_metrics = serializers.SerializerMethodField()
    environmental_impact = serializers.SerializerMethodField()
    psh_zone = serializers.SerializerMethodField()
    visual_panel_count = serializers.SerializerMethodField()
    brand = serializers.SerializerMethodField()

    class Meta:
        model = EnergyCard
        fields = [
            "id",
            "display_name",
            "city",
            "province",
            "panel_count",
            "visual_panel_count",
            "panel_model_name",
            "panel_rated_power_w",
            "actual_array_capacity_w",
            "actual_array_capacity_kw",
            "battery_type",
            "battery_capacity_ah",
            "battery_energy_kwh",
            "daily_consumption_wh",
            "daily_consumption_kwh",
            "psh",
            "psh_zone",
            "autonomy_days",
            "calculated_at",
            "unlocked_achievement_codes",
            "is_public",
            "has_active_share_token",
            "phone_collected",
            "phone_verified",
            "phone_consent",
            "sharing_consent",
            "consent_version",
            "revoked_consent_at",
            "environmental_metrics",
            "environmental_impact",
            "brand",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def get_has_active_share_token(self, obj: EnergyCard) -> bool:
        if not obj.is_public:
            return False
        return obj.share_tokens.filter(is_active=True).exists()

    def get_phone_collected(self, obj: EnergyCard) -> bool:
        return bool(obj.phone_number)

    def get_environmental_metrics(self, obj: EnergyCard):
        return get_environmental_metrics(daily_consumption_kwh=obj.daily_consumption_kwh)

    def get_environmental_impact(self, obj: EnergyCard):
        return get_documented_environmental_impact(obj.daily_consumption_kwh)

    def get_psh_zone(self, obj: EnergyCard):
        return get_public_psh_zone(obj.psh)

    def get_visual_panel_count(self, obj: EnergyCard) -> int:
        return bucket_visual_panel_count(obj.panel_count)

    def get_brand(self, obj: EnergyCard):
        return get_brand_context()


class PublicEnergyCardSerializer(serializers.ModelSerializer):
    """
    Strict public read-only serializer.
    Excludes internal IDs (id, user, session_id, calculation), phone_number, email, and appliances.
    """
    environmental_metrics = serializers.SerializerMethodField()
    environmental_impact = serializers.SerializerMethodField()
    psh_zone = serializers.SerializerMethodField()
    visual_panel_count = serializers.SerializerMethodField()
    brand = serializers.SerializerMethodField()
    unlocked_achievements = serializers.SerializerMethodField()

    class Meta:
        model = EnergyCard
        fields = [
            "display_name",
            "city",
            "province",
            "panel_count",
            "visual_panel_count",
            "panel_model_name",
            "panel_rated_power_w",
            "actual_array_capacity_w",
            "actual_array_capacity_kw",
            "battery_type",
            "battery_capacity_ah",
            "battery_energy_kwh",
            "daily_consumption_wh",
            "daily_consumption_kwh",
            "psh",
            "psh_zone",
            "autonomy_days",
            "calculated_at",
            "unlocked_achievement_codes",
            "unlocked_achievements",
            "environmental_metrics",
            "environmental_impact",
            "brand",
        ]
        read_only_fields = fields

    def get_environmental_impact(self, obj: EnergyCard):
        return get_documented_environmental_impact(obj.daily_consumption_kwh)

    def get_psh_zone(self, obj: EnergyCard):
        return get_public_psh_zone(obj.psh)

    def get_visual_panel_count(self, obj: EnergyCard) -> int:
        return bucket_visual_panel_count(obj.panel_count)

    def get_brand(self, obj: EnergyCard):
        return get_brand_context()

    def get_unlocked_achievements(self, obj: EnergyCard):
        codes = obj.unlocked_achievement_codes or []
        if not codes:
            return []
        return list(
            Achievement.objects.filter(code__in=codes, is_active=True)
            .order_by("display_order")
            .values("code", "title_fa", "title_en", "title_ar", "icon", "points")
        )

    def get_environmental_metrics(self, obj: EnergyCard):
        return get_environmental_metrics(daily_consumption_kwh=obj.daily_consumption_kwh)


class AchievementAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Achievement
        fields = [
            "id",
            "code",
            "title_fa",
            "title_en",
            "title_ar",
            "description_fa",
            "description_en",
            "description_ar",
            "icon",
            "category",
            "points",
            "display_order",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class EnvironmentalFactorAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = EnvironmentalFactor
        fields = "__all__"
        read_only_fields = ["id", "approved_by", "created_at", "updated_at"]
