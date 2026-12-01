import pytest
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.services import (
    SOLAR_PERFORMANCE_COEFFICIENT,
    BATTERY_SAFETY_COEFFICIENT,
    BATTERY_NOMINAL_VOLTAGES,
    calculate_appliance_energy,
    calculate_total_daily_energy,
    calculate_solar_panel_capacity,
    calculate_battery_capacity,
    calculate_solar_system,
)
from apps.calculator.pdf_service import generate_calculation_pdf


class TestApplianceCalculations:
    def test_single_appliance_energy(self):
        # 100W * 2 qty * 5 hours = 1000 Wh/day
        energy = calculate_appliance_energy(
            power_w=Decimal("100"),
            quantity=2,
            usage_hours=Decimal("5"),
        )
        assert energy == Decimal("1000.00")

    def test_fractional_power_and_hours(self):
        # 15.5W * 3 qty * 2.5 hours = 116.25 Wh/day
        energy = calculate_appliance_energy(
            power_w=Decimal("15.5"),
            quantity=3,
            usage_hours=Decimal("2.5"),
        )
        assert energy == Decimal("116.25")

    def test_zero_power_raises_error(self):
        with pytest.raises(ValueError, match="greater than 0 Watts"):
            calculate_appliance_energy(
                power_w=Decimal("0"),
                quantity=1,
                usage_hours=Decimal("4"),
            )

    def test_negative_quantity_raises_error(self):
        with pytest.raises(ValueError, match="at least 1"):
            calculate_appliance_energy(
                power_w=Decimal("50"),
                quantity=0,
                usage_hours=Decimal("4"),
            )

    def test_usage_hours_exceeding_24_raises_error(self):
        with pytest.raises(ValueError, match="between 0 and 24 hours"):
            calculate_appliance_energy(
                power_w=Decimal("50"),
                quantity=1,
                usage_hours=Decimal("25"),
            )

    def test_multiple_appliance_aggregation(self):
        appliances = [
            {"name": "Refrigerator", "power_w": 150, "quantity": 1, "usage_hours": 24},  # 3600 Wh
            {"name": "Lighting", "power_w": 20, "quantity": 5, "usage_hours": 6},          # 600 Wh
            {"name": "TV", "power_w": 80, "quantity": 1, "usage_hours": 4},               # 320 Wh
        ]
        res = calculate_total_daily_energy(appliances)
        assert res["total_energy_wh"] == Decimal("4520.00")
        assert res["total_energy_kwh"] == Decimal("4.52")
        assert len(res["appliances"]) == 3
        assert res["appliances"][0]["energy_wh"] == Decimal("3600.00")
        assert res["appliances"][1]["energy_wh"] == Decimal("600.00")
        assert res["appliances"][2]["energy_wh"] == Decimal("320.00")

    def test_empty_appliance_list_raises_error(self):
        with pytest.raises(ValueError, match="At least one appliance"):
            calculate_total_daily_energy([])


class TestSolarPanelCalculations:
    def test_exact_owner_solar_formula(self):
        # P = E / (PSH * 0.76)
        # E = 4560 Wh/day, PSH = 5.0 h/day -> Denominator = 5.0 * 0.76 = 3.8
        # P = 4560 / 3.8 = 1200.00 W (1.20 kW)
        res = calculate_solar_panel_capacity(
            total_energy_wh=Decimal("4560"),
            psh=Decimal("5.0"),
        )
        assert res["formula"] == "P = E / (PSH × 0.76)"
        assert res["coefficient"] == 0.76
        assert res["required_panel_power_w"] == Decimal("1200.00")
        assert res["required_panel_power_kw"] == Decimal("1.20")
        assert "1200.00 W" in res["breakdown"]

    def test_zero_or_negative_psh_raises_error(self):
        with pytest.raises(ValueError, match="PSH.*must be greater than 0"):
            calculate_solar_panel_capacity(
                total_energy_wh=Decimal("1000"),
                psh=Decimal("0"),
            )
        with pytest.raises(ValueError, match="PSH.*must be greater than 0"):
            calculate_solar_panel_capacity(
                total_energy_wh=Decimal("1000"),
                psh=Decimal("-2.5"),
            )

    def test_zero_energy_raises_error(self):
        with pytest.raises(ValueError, match="must be greater than 0 Wh/day"):
            calculate_solar_panel_capacity(
                total_energy_wh=Decimal("0"),
                psh=Decimal("5.0"),
            )


class TestBatteryCapacityCalculations:
    def test_lithium_battery_48v_exact_owner_formula(self):
        # B = (1.25 * E * D) / V
        # E = 4800 Wh/day, D = 1.0 day, V = 48 V
        # Numerator = 1.25 * 4800 * 1 = 6000 Wh
        # B = 6000 / 48 = 125.00 Ah
        res = calculate_battery_capacity(
            total_energy_wh=Decimal("4800"),
            autonomy_days=Decimal("1.0"),
            battery_type="lithium",
        )
        assert res["nominal_voltage_v"] == 48
        assert res["battery_type"] == "lithium"
        assert res["battery_capacity_ah"] == Decimal("125.00")
        assert res["battery_energy_wh"] == Decimal("6000.00")
        assert res["battery_energy_kwh"] == Decimal("6.00")

    def test_lead_acid_battery_12v_exact_owner_formula(self):
        # E = 4800 Wh/day, D = 1.0 day, V = 12 V
        # Numerator = 1.25 * 4800 * 1 = 6000 Wh
        # B = 6000 / 12 = 500.00 Ah
        res = calculate_battery_capacity(
            total_energy_wh=Decimal("4800"),
            autonomy_days=Decimal("1.0"),
            battery_type="lead_acid",
        )
        assert res["nominal_voltage_v"] == 12
        assert res["battery_type"] == "lead_acid"
        assert res["battery_capacity_ah"] == Decimal("500.00")
        assert res["battery_energy_wh"] == Decimal("6000.00")
        assert res["battery_energy_kwh"] == Decimal("6.00")

    def test_voltage_ratio_consistency(self):
        # Lead-acid at 12V must have exactly 4x the Ah capacity of Lithium at 48V for identical E and D
        e = Decimal("4800")
        d = Decimal("1.0")
        lithium = calculate_battery_capacity(e, d, "lithium")
        lead_acid = calculate_battery_capacity(e, d, "lead_acid")
        assert lead_acid["battery_capacity_ah"] == lithium["battery_capacity_ah"] * Decimal("4")

    def test_unsupported_battery_type_raises_error(self):
        with pytest.raises(ValueError, match="Unsupported battery type"):
            calculate_battery_capacity(
                total_energy_wh=Decimal("2000"),
                autonomy_days=Decimal("1.0"),
                battery_type="flow_battery",
            )

    def test_zero_autonomy_days_raises_error(self):
        with pytest.raises(ValueError, match="Autonomy duration must be greater than 0"):
            calculate_battery_capacity(
                total_energy_wh=Decimal("2000"),
                autonomy_days=Decimal("0"),
                battery_type="lithium",
            )


class TestFullSolarSystemCalculation:
    def test_system_calculation_aggregation_and_assumptions(self):
        appliances = [
            {"name": "Fridge", "power_w": 100, "quantity": 1, "usage_hours": 24},
            {"name": "Lights", "power_w": 10, "quantity": 10, "usage_hours": 5},
        ]
        result = calculate_solar_system(
            appliances=appliances,
            psh=Decimal("5.0"),
            autonomy_days=Decimal("2.0"),
            battery_type="lithium",
        )
        # Total energy = (100*24) + (10*10*5) = 2400 + 500 = 2900 Wh/day
        assert result["energy"]["total_energy_wh"] == Decimal("2900.00")
        # Solar = 2900 / (5.0 * 0.76) = 2900 / 3.8 = 763.16 W
        assert result["solar"]["required_panel_power_w"] == Decimal("763.16")
        # Battery = (1.25 * 2900 * 2) / 48 = 7250 / 48 = 151.04 Ah
        assert result["battery"]["battery_capacity_ah"] == Decimal("151.04")
        assert len(result["assumptions"]) >= 4


class TestPDFGeneration:
    def test_pdf_service_generates_valid_pdf_bytes(self):
        appliances = [
            {"name": "یخچال صنعتی", "power_w": 350, "quantity": 1, "usage_hours": 24},
            {"name": "روشنایی اداری", "power_w": 40, "quantity": 12, "usage_hours": 8},
        ]
        system_res = calculate_solar_system(
            appliances=appliances,
            psh=Decimal("4.8"),
            autonomy_days=Decimal("1.5"),
            battery_type="lead_acid",
        )
        pdf_bytes = generate_calculation_pdf(system_res)
        assert isinstance(pdf_bytes, bytes)
        assert len(pdf_bytes) > 10000
        assert pdf_bytes.startswith(b"%PDF")


@pytest.mark.django_db
class TestCalculatorAPIEndpoints:
    def setup_method(self):
        self.client = APIClient()

    def test_solar_calculate_api_success(self):
        url = reverse("calculator:solar-calculate")
        payload = {
            "appliances": [
                {"is_custom": True, "name": "Fridge", "power_w": 120, "quantity": 1, "usage_hours": 24},
                {"is_custom": True, "name": "LEDs", "power_w": 15, "quantity": 6, "usage_hours": 5},
            ],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
            "save_history": True,
        }
        response = self.client.post(url, data=payload, format="json")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["success"] is True
        assert "energy" in data
        assert "solar" in data
        assert "battery" in data
        assert data["battery"]["nominal_voltage_v"] == 48
        assert data["history_id"] is not None

    def test_solar_calculate_lead_acid_uses_12v(self):
        url = reverse("calculator:solar-calculate")
        payload = {
            "appliances": [
                {"is_custom": True, "name": "Fan", "power_w": 60, "quantity": 2, "usage_hours": 8},
            ],
            "psh": 4.5,
            "autonomy_days": 2.0,
            "battery_type": "lead_acid",
        }
        response = self.client.post(url, data=payload, format="json")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["battery"]["nominal_voltage_v"] == 12

    def test_solar_calculate_invalid_data_returns_400(self):
        url = reverse("calculator:solar-calculate")
        # Empty appliances
        bad_payload_1 = {
            "appliances": [],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }
        res1 = self.client.post(url, data=bad_payload_1, format="json")
        assert res1.status_code == status.HTTP_400_BAD_REQUEST

        # Invalid usage hours (> 24)
        bad_payload_2 = {
            "appliances": [{"is_custom": True, "name": "A", "power_w": 100, "quantity": 1, "usage_hours": 25}],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }
        res2 = self.client.post(url, data=bad_payload_2, format="json")
        assert res2.status_code == status.HTTP_400_BAD_REQUEST

    def test_export_pdf_api_returns_pdf_attachment(self):
        url = reverse("calculator:solar-pdf")
        payload = {
            "appliances": [
                {"is_custom": True, "name": "Router", "power_w": 20, "quantity": 1, "usage_hours": 24},
            ],
            "psh": 5.2,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }
        response = self.client.post(url, data=payload, format="json")
        assert response.status_code == status.HTTP_200_OK
        assert response["Content-Type"] == "application/pdf"
        assert "attachment; filename=" in response["Content-Disposition"]
        assert response.content.startswith(b"%PDF")
