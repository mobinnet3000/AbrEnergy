from decimal import Decimal
import uuid
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.calculator.models import (
    Appliance,
    ApplianceCategory,
    ApplianceVariant,
    CalculationHistory,
    SolarPanel,
)

User = get_user_model()


@pytest.mark.django_db
class TestPhase221EditSnapshotEnrichment:
    def setup_method(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="phase22_1_edit@abarenergy.test",
            password="StrongPass221!",
            full_name="Phase 22.1 Tester",
            role="customer",
        )
        self.client.force_authenticate(user=self.user)

        SolarPanel.objects.update_or_create(
            model_name="AE-620M",
            defaults={
                "name": "پنل ۶۲۰ وات",
                "brand": "AbarEnergy",
                "rated_power_w": Decimal("620.00"),
                "is_active": True,
                "is_default": True,
            },
        )

        self.cat_tv = ApplianceCategory.objects.create(
            slug="display-audio-221",
            name="صوتی و تصویری",
            name_en="Display & Audio",
            icon="Tv",
        )
        self.cat_fridge = ApplianceCategory.objects.create(
            slug="refrigeration-221",
            name="برودتی و یخچال",
            name_en="Refrigeration",
            icon="Refrigerator",
        )

        self.tv_app = Appliance.objects.create(
            category=self.cat_tv,
            name="تلویزیون و صوتی",
            name_en="Television & Audio",
            icon="tv",
            default_power_w=Decimal("80.00"),
            default_daily_hours=Decimal("5.00"),
            is_active=True,
        )
        self.tv_variant = ApplianceVariant.objects.create(
            appliance=self.tv_app,
            name="تلویزیون LED ۴۳ اینچ",
            name_en="LED TV 43\"",
            model_identifier="43-inch LED",
            power_w=Decimal("75.00"),
            default_daily_hours=Decimal("5.00"),
            is_active=True,
        )

        self.fridge_app = Appliance.objects.create(
            category=self.cat_fridge,
            name="یخچال و فریزر",
            name_en="Refrigerator & Freezer",
            icon="refrigerator",
            default_power_w=Decimal("150.00"),
            default_daily_hours=Decimal("24.00"),
            is_active=True,
        )
        self.fridge_variant = ApplianceVariant.objects.create(
            appliance=self.fridge_app,
            name="یخچال فریزر کمبو",
            name_en="Combo Fridge-Freezer",
            model_identifier="Combo 16ft",
            power_w=Decimal("180.00"),
            default_daily_hours=Decimal("24.00"),
            is_active=True,
        )

    def test_calculate_and_history_detail_preserves_and_enriches_appliances(self):
        calc_res = self.client.post(
            "/api/v1/calculator/calculate/",
            {
                "appliances": [
                    {
                        "appliance_id": str(self.tv_app.id),
                        "variant_id": str(self.tv_variant.id),
                        "quantity": 2,
                        "usage_hours": 5,
                    },
                    {
                        "appliance_id": str(self.fridge_app.id),
                        "variant_id": str(self.fridge_variant.id),
                        "quantity": 1,
                        "usage_hours": 24,
                    },
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "city": "تهران",
                "save_history": True,
            },
            format="json",
        )
        assert calc_res.status_code == 200
        history_id = calc_res.data["history_id"]
        assert history_id is not None

        detail_res = self.client.get(f"/api/v1/calculator/history/{history_id}/")
        assert detail_res.status_code == 200
        apps = detail_res.data["appliances"]
        assert len(apps) == 2

        tv_row = apps[0]
        assert tv_row["appliance_id"] == str(self.tv_app.id)
        assert tv_row["variant_id"] == str(self.tv_variant.id)
        assert tv_row["quantity"] == 2
        assert float(tv_row["usage_hours"]) == 5.0
        assert tv_row["icon"] == "tv"
        assert tv_row["category_slug"] == "display-audio-221"
        assert tv_row["appliance_name"] == "تلویزیون و صوتی"
        assert tv_row["appliance_name_en"] == "Television & Audio"
        assert tv_row["variant_name"] == "تلویزیون LED ۴۳ اینچ"
        assert tv_row["catalog_is_active"] is True
        assert tv_row["variant_is_active"] is True

        fridge_row = apps[1]
        assert fridge_row["icon"] == "refrigerator"
        assert fridge_row["category_slug"] == "refrigeration-221"
        assert fridge_row["catalog_is_active"] is True

    def test_inactive_and_legacy_snapshots_do_not_break_history_detail(self):
        self.tv_app.is_active = False
        self.tv_app.save(update_fields=["is_active"])

        deleted_uuid = str(uuid.uuid4())
        hist = CalculationHistory.objects.create(
            user=self.user,
            city="شیراز",
            daily_consumption=Decimal("1.50"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.62"),
            panel_count=1,
            battery_capacity=Decimal("50.00"),
            inverter_power=Decimal("0.00"),
            estimated_cost=Decimal("0"),
            roi_years=Decimal("0.0"),
            autonomy_days=Decimal("1.00"),
            appliances=[
                {
                    "is_custom": False,
                    "appliance_id": str(self.tv_app.id),
                    "variant_id": str(self.tv_variant.id),
                    "name": "تلویزیون و صوتی (تلویزیون LED ۴۳ اینچ)",
                    "power_w": 75,
                    "quantity": 1,
                    "usage_hours": 5,
                },
                {
                    "is_custom": False,
                    "appliance_id": deleted_uuid,
                    "variant_id": None,
                    "name": "Legacy Deleted Appliance",
                    "power_w": 120,
                    "quantity": 1,
                    "usage_hours": 4,
                },
                {
                    "name": "Old Snapshot Without IDs",
                    "power_w": 60,
                    "quantity": 2,
                    "usage_hours": 3,
                },
            ],
        )

        res = self.client.get(f"/api/v1/calculator/history/{hist.id}/")
        assert res.status_code == 200
        rows = res.data["appliances"]
        assert len(rows) == 3

        assert rows[0]["icon"] == "tv"
        assert rows[0]["catalog_is_active"] is False

        assert rows[1]["appliance_id"] == deleted_uuid
        assert rows[1]["catalog_is_active"] is False

        assert rows[2]["name"] == "Old Snapshot Without IDs"
        assert rows[2]["quantity"] == 2

    def test_recalculation_creates_new_history_without_mutating_original(self):
        first = self.client.post(
            "/api/v1/calculator/calculate/",
            {
                "appliances": [
                    {
                        "appliance_id": str(self.tv_app.id),
                        "variant_id": str(self.tv_variant.id),
                        "quantity": 1,
                        "usage_hours": 5,
                    }
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "city": "تهران",
                "save_history": True,
            },
            format="json",
        )
        assert first.status_code == 200
        first_id = first.data["history_id"]

        second = self.client.post(
            "/api/v1/calculator/calculate/",
            {
                "appliances": [
                    {
                        "appliance_id": str(self.tv_app.id),
                        "variant_id": str(self.tv_variant.id),
                        "quantity": 3,
                        "usage_hours": 5,
                    }
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "city": "تهران",
                "save_history": True,
            },
            format="json",
        )
        assert second.status_code == 200
        second_id = second.data["history_id"]
        assert second_id != first_id

        orig = CalculationHistory.objects.get(id=first_id)
        updated = CalculationHistory.objects.get(id=second_id)
        assert orig.appliances[0]["quantity"] == 1
        assert updated.appliances[0]["quantity"] == 3
