from decimal import Decimal
import pytest
from rest_framework.test import APIClient

from apps.calculator.models import ApplianceCategory, Appliance, ApplianceVariant, SolarPanel


@pytest.mark.django_db
class TestPhase17PublicCatalogAndCalculation:
    def setup_method(self):
        self.client = APIClient()
        self.category = ApplianceCategory.objects.create(
            name="روشنایی",
            name_en="Lighting",
            slug="lighting",
            display_order=1,
            is_active=True,
        )
        self.appliance = Appliance.objects.create(
            category=self.category,
            name="لامپ LED",
            name_en="LED Bulb",
            default_power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            min_daily_hours=Decimal("1.00"),
            max_daily_hours=Decimal("14.00"),
            default_quantity=4,
            icon="lighting",
            is_active=True,
        )
        self.active_variant_15 = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ ۱۵ وات",
            model_identifier="15W",
            power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            min_daily_hours=Decimal("1.00"),
            max_daily_hours=Decimal("12.00"),
            default_quantity=4,
            is_active=True,
        )
        self.active_variant_60 = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ ۶۰ وات",
            model_identifier="60W",
            power_w=Decimal("60.00"),
            default_daily_hours=Decimal("5.00"),
            min_daily_hours=Decimal("1.00"),
            max_daily_hours=Decimal("10.00"),
            default_quantity=2,
            is_active=True,
        )
        self.inactive_variant = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ منسوخ ۵۰۰ وات",
            model_identifier="500W-OLD",
            power_w=Decimal("500.00"),
            default_daily_hours=Decimal("2.00"),
            is_active=False,
        )
        self.panel = SolarPanel.objects.create(
            name="پنل ۶۲۰ وات AbarEnergy",
            model_name="AE-620M",
            brand="AbarEnergy",
            rated_power_w=Decimal("620.00"),
            is_active=True,
            is_default=True,
        )

    def test_public_catalog_excludes_inactive_variants(self):
        res = self.client.get("/api/v1/calculator/catalog/appliances/")
        assert res.status_code == 200
        results = res.data["results"]
        assert len(results) == 1
        variants = results[0]["variants"]
        variant_names = [v["name"] for v in variants]
        assert "لامپ ۱۵ وات" in variant_names
        assert "لامپ ۶۰ وات" in variant_names
        assert "لامپ منسوخ ۵۰۰ وات" not in variant_names
        assert Decimal(results[0]["min_daily_hours"]) == Decimal("1.00")
        assert Decimal(results[0]["max_daily_hours"]) == Decimal("14.00")

    def test_backend_calculation_reflects_variant_quantity_and_hours_changes(self):
        url = "/api/v1/calculator/calculate/"

        # Baseline: 4 x 15W x 6h = 360 Wh
        res_base = self.client.post(
            url,
            {
                "appliances": [
                    {"is_custom": True, "name": "لامپ LED (لامپ ۱۵ وات)", "power_w": 15, "quantity": 4, "usage_hours": 6}
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "panel_id": str(self.panel.id),
            },
            format="json",
        )
        assert res_base.status_code == 200
        assert res_base.data["energy"]["total_energy_wh"] == 360.0

        # Upgraded variant & quantity: 10 x 60W x 8h = 4800 Wh
        res_upgraded = self.client.post(
            url,
            {
                "appliances": [
                    {"is_custom": True, "name": "لامپ LED (لامپ ۶۰ وات)", "power_w": 60, "quantity": 10, "usage_hours": 8}
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "panel_id": str(self.panel.id),
            },
            format="json",
        )
        assert res_upgraded.status_code == 200
        assert res_upgraded.data["energy"]["total_energy_wh"] == 4800.0
        assert res_upgraded.data["solar"]["panel_count"] > res_base.data["solar"]["panel_count"]
        assert res_upgraded.data["battery"]["battery_capacity_ah"] > res_base.data["battery"]["battery_capacity_ah"]
