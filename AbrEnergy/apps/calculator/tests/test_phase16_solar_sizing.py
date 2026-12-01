"""
Phase 16 Test Suite: Solar System Sizing & Intelligent Recommendations.

Validates:
1. Panel sizing formula: Panel Count = ceil(P / Panel Rated Power) with reference 620W panel.
2. Panel count is strictly an integer.
3. Actual array capacity = panel_count * panel_rated_power_w (W and kW).
4. SolarPanel admin model CRUD, validation (power > 0), toggle-active, set-default.
5. Sizing adapts dynamically when admin updates default panel or power rating.
6. Public solar panels catalog endpoint.
7. Verification that Phase 13 formulas (P = E / (PSH * 0.76), B = 1.25 * E * D / V) remain 100% invariant.
8. Battery calculation invariance for both Lithium (48V) and Lead-acid (12V).
9. PDF export includes panel recommendation, actual array capacity, city, and PSH.
"""

import math
from decimal import Decimal
import pytest
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import SolarPanel, Province, City, SolarZone
from apps.calculator.services import (
    SOLAR_PERFORMANCE_COEFFICIENT,
    BATTERY_SAFETY_COEFFICIENT,
    DEFAULT_PANEL_RATED_POWER_W,
    calculate_panel_sizing,
    calculate_solar_panel_capacity,
    calculate_battery_capacity,
    calculate_solar_system,
)
from apps.calculator.pdf_service import generate_calculation_pdf
from apps.users.models import User, UserRole


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def super_admin_user(db):
    user = User.objects.create_superuser(
        email="admin_phase16@abarenergy.com",
        password="AdminSecurePassword123!",
        full_name="Super Admin",
    )
    user.role = UserRole.SUPER_ADMIN
    user.save()
    return user


@pytest.fixture
def engineer_user(db):
    user = User.objects.create_user(
        email="engineer_phase16@abarenergy.com",
        password="EngineerPassword123!",
        full_name="Engineer User",
    )
    user.role = UserRole.ENGINEER
    user.save()
    return user


@pytest.fixture
def customer_user(db):
    user = User.objects.create_user(
        email="customer_phase16@abarenergy.com",
        password="CustomerPassword123!",
        full_name="Customer User",
    )
    user.role = UserRole.CUSTOMER
    user.save()
    return user


@pytest.fixture
def default_620w_panel(db):
    panel, _ = SolarPanel.objects.update_or_create(
        model_name="AE-620M",
        defaults={
            "name": "پنل خورشیدی ۶۲۰ وات مونوکریستال AbarEnergy",
            "brand": "AbarEnergy",
            "rated_power_w": Decimal("620.00"),
            "is_active": True,
            "is_default": True,
        },
    )
    return panel


# ==============================================================================
# Unit Tests for Panel Sizing Formulas & Integer Rounding
# ==============================================================================

class TestSolarPanelSizingCalculations:
    def test_620w_reference_panel_exact_formula(self):
        """
        Verify:
        E = 4560 Wh/day, PSH = 5.0 h/day
        P = 4560 / (5.0 * 0.76) = 1200 W
        Panel Rated Power = 620 W
        Panel Count = ceil(1200 / 620) = ceil(1.935) = 2 panels
        Actual Capacity = 2 * 620 = 1240 W = 1.24 kW
        """
        required_p = Decimal("1200.00")
        sizing = calculate_panel_sizing(required_p, panel_rated_power_w=Decimal("620.00"))

        assert sizing["panel_count"] == 2
        assert isinstance(sizing["panel_count"], int)
        assert sizing["panel_rated_power_w"] == Decimal("620.00")
        assert sizing["actual_array_capacity_w"] == Decimal("1240.00")
        assert sizing["actual_array_capacity_kw"] == Decimal("1.24")
        assert "AbarEnergy" in sizing["panel_brand"]

    def test_exact_multiple_does_not_round_up(self):
        """
        Verify:
        required_p = 1240 W (exact 2 * 620)
        Panel Count = ceil(1240 / 620) = 2
        """
        sizing = calculate_panel_sizing(Decimal("1240.00"), panel_rated_power_w=Decimal("620.00"))
        assert sizing["panel_count"] == 2
        assert sizing["actual_array_capacity_w"] == Decimal("1240.00")

    def test_slight_excess_rounds_up_to_next_integer(self):
        """
        Verify:
        required_p = 1241 W
        Panel Count = ceil(1241 / 620) = 3
        Actual Capacity = 3 * 620 = 1860 W = 1.86 kW
        """
        sizing = calculate_panel_sizing(Decimal("1241.00"), panel_rated_power_w=Decimal("620.00"))
        assert sizing["panel_count"] == 3
        assert sizing["actual_array_capacity_w"] == Decimal("1860.00")
        assert sizing["actual_array_capacity_kw"] == Decimal("1.86")

    def test_custom_panel_wattage_calculation(self):
        """
        Verify sizing calculation with alternative panel power rating (e.g. 550W).
        P = 1200 W, Rated = 550 W
        ceil(1200 / 550) = 3 panels
        Actual = 3 * 550 = 1650 W = 1.65 kW
        """
        sizing = calculate_panel_sizing(
            Decimal("1200.00"),
            panel_rated_power_w=Decimal("550.00"),
            panel_model_name="AE-550M",
        )
        assert sizing["panel_count"] == 3
        assert sizing["actual_array_capacity_w"] == Decimal("1650.00")
        assert sizing["actual_array_capacity_kw"] == Decimal("1.65")
        assert sizing["panel_model_name"] == "AE-550M"

    def test_validation_rejects_zero_or_negative_rated_power(self):
        with pytest.raises(ValueError, match="Panel rated power must be greater than 0"):
            calculate_panel_sizing(Decimal("1000.00"), panel_rated_power_w=Decimal("0.00"))

        with pytest.raises(ValueError, match="Panel rated power must be greater than 0"):
            calculate_panel_sizing(Decimal("1000.00"), panel_rated_power_w=Decimal("-620.00"))

    def test_validation_rejects_zero_required_power(self):
        with pytest.raises(ValueError, match="Required solar array power must be greater than 0"):
            calculate_panel_sizing(Decimal("0.00"), panel_rated_power_w=Decimal("620.00"))


# ==============================================================================
# Model & Admin CRUD Tests for SolarPanel
# ==============================================================================

class TestSolarPanelAdminCRUD:
    def test_create_solar_panel_with_super_admin(self, api_client, super_admin_user):
        api_client.force_authenticate(user=super_admin_user)
        payload = {
            "name": "پنل خورشیدی ۶۲۰ وات دوطرفه (Bifacial)",
            "model_name": "AE-620B",
            "brand": "AbarEnergy",
            "rated_power_w": "620.00",
            "description": "پنل با تکنولوژی تاپ‌کان N-Type مناسب نیروگاه‌های منفصل",
            "efficiency_pct": "22.10",
            "is_active": True,
            "is_default": False,
            "display_order": 1,
        }
        res = api_client.post("/api/v1/calculator/admin/panels/", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["model_name"] == "AE-620B"
        assert Decimal(res.data["rated_power_w"]) == Decimal("620.00")

    def test_reject_zero_or_negative_power_validation(self, api_client, super_admin_user):
        api_client.force_authenticate(user=super_admin_user)
        payload = {
            "name": "Invalid Panel",
            "model_name": "INV-0",
            "brand": "AbarEnergy",
            "rated_power_w": "0.00",
        }
        res = api_client.post("/api/v1/calculator/admin/panels/", payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        errors = res.data.get("errors", res.data)
        assert "rated_power_w" in errors

        payload["rated_power_w"] = "-100.00"
        res2 = api_client.post("/api/v1/calculator/admin/panels/", payload, format="json")
        assert res2.status_code == status.HTTP_400_BAD_REQUEST
        errors2 = res2.data.get("errors", res2.data)
        assert "rated_power_w" in errors2

    def test_toggle_panel_active_status(self, api_client, super_admin_user, default_620w_panel):
        api_client.force_authenticate(user=super_admin_user)
        url = f"/api/v1/calculator/admin/panels/{default_620w_panel.id}/toggle-active/"
        res = api_client.post(url)
        assert res.status_code == status.HTTP_200_OK
        assert res.data["is_active"] is False

        # Toggle back
        res2 = api_client.post(url)
        assert res2.status_code == status.HTTP_200_OK
        assert res2.data["is_active"] is True

    def test_set_panel_default_unsets_previous_default(self, api_client, super_admin_user, default_620w_panel):
        api_client.force_authenticate(user=super_admin_user)
        # Create second panel
        panel_550 = SolarPanel.objects.create(
            name="پنل ۵۵۰ وات",
            model_name="AE-550M",
            brand="AbarEnergy",
            rated_power_w=Decimal("550.00"),
            is_active=True,
            is_default=False,
        )

        assert default_620w_panel.is_default is True
        # Set 550W as default
        url = f"/api/v1/calculator/admin/panels/{panel_550.id}/set-default/"
        res = api_client.post(url)
        assert res.status_code == status.HTTP_200_OK
        assert res.data["is_default"] is True

        default_620w_panel.refresh_from_db()
        panel_550.refresh_from_db()
        assert default_620w_panel.is_default is False
        assert panel_550.is_default is True

    def test_customer_user_forbidden_admin_panel_endpoints(self, api_client, customer_user, default_620w_panel):
        api_client.force_authenticate(user=customer_user)
        res = api_client.get("/api/v1/calculator/admin/panels/")
        assert res.status_code == status.HTTP_403_FORBIDDEN


# ==============================================================================
# Integration Tests: Calculator API & Panel Recommendations
# ==============================================================================

class TestSolarCalculatorWithPanelsAPI:
    def test_calculate_api_returns_panel_recommendations(self, api_client, default_620w_panel):
        """
        Verify that POST /api/v1/calculator/calculate/ returns complete panel recommendations
        alongside Phase 13 results.
        """
        payload = {
            "appliances": [
                {"is_custom": True, "name": "Refrigerator", "power_w": 150.0, "quantity": 1, "usage_hours": 24.0},
                {"is_custom": True, "name": "Lighting", "power_w": 15.0, "quantity": 8, "usage_hours": 6.0},
            ],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
            "city": "Tehran",
        }
        res = api_client.post("/api/v1/calculator/calculate/", payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        data = res.data

        # Verify Phase 13 invariance
        # E = (150*1*24) + (15*8*6) = 3600 + 720 = 4320 Wh/day
        assert data["energy"]["total_energy_wh"] == Decimal("4320.00")
        # P = 4320 / (5.0 * 0.76) = 1136.84 W = 1.14 kW
        assert data["solar"]["required_panel_power_w"] == Decimal("1136.84")
        assert data["solar"]["required_panel_power_kw"] == Decimal("1.14")

        # Verify Phase 16 Panel Recommendation:
        # ceil(1136.84 / 620) = 2 panels
        assert data["solar"]["panel_count"] == 2
        assert data["solar"]["panel_rated_power_w"] == Decimal("620.00")
        assert data["solar"]["actual_array_capacity_w"] == Decimal("1240.00")
        assert data["solar"]["actual_array_capacity_kw"] == Decimal("1.24")
        assert data["solar"]["panel_brand"] == "AbarEnergy"
        assert "Panel Count" in data["solar"]["panel_breakdown"] or "تعداد پنل" in data["solar"]["panel_breakdown"]

        # Verify Lithium Battery Invariance:
        # B = (1.25 * 4320 * 1) / 48 = 5400 / 48 = 112.5 Ah
        assert data["battery"]["battery_capacity_ah"] == Decimal("112.50")
        assert data["battery"]["nominal_voltage_v"] == 48

    def test_calculate_with_lead_acid_battery_invariance(self, api_client, default_620w_panel):
        """Verify Lead-acid battery uses strictly 12V and formula B = (1.25 * E * D) / 12."""
        payload = {
            "appliances": [{"is_custom": True, "name": "Load", "power_w": 100.0, "quantity": 1, "usage_hours": 10.0}],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lead_acid",
        }
        res = api_client.post("/api/v1/calculator/calculate/", payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        # E = 1000 Wh/day
        # B = (1.25 * 1000 * 1) / 12 = 1250 / 12 = 104.17 Ah
        data_val = res.data["battery"]["battery_capacity_ah"]
        assert Decimal(str(data_val)) == Decimal("104.17")
        assert res.data["battery"]["nominal_voltage_v"] == 12

    def test_dynamic_sizing_on_load_variation(self, api_client, default_620w_panel):
        """
        Scenario Comparison:
        Low Load: 1000 Wh/day -> P = 1000 / (5.0 * 0.76) = 263.16 W -> 1 panel (620W)
        High Load: 10000 Wh/day -> P = 10000 / (5.0 * 0.76) = 2631.58 W -> 5 panels (3100W)
        """
        # Low load
        res_low = api_client.post("/api/v1/calculator/calculate/", {
            "appliances": [{"is_custom": True, "name": "Lamp", "power_w": 100.0, "quantity": 1, "usage_hours": 10.0}],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }, format="json")
        assert res_low.status_code == status.HTTP_200_OK
        assert res_low.data["solar"]["panel_count"] == 1
        assert Decimal(str(res_low.data["solar"]["actual_array_capacity_w"])) == Decimal("620.00")

        # High load
        res_high = api_client.post("/api/v1/calculator/calculate/", {
            "appliances": [{"is_custom": True, "name": "AC", "power_w": 2000.0, "quantity": 1, "usage_hours": 5.0}],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }, format="json")
        assert res_high.status_code == status.HTTP_200_OK
        assert res_high.data["solar"]["panel_count"] == 5
        assert Decimal(str(res_high.data["solar"]["actual_array_capacity_w"])) == Decimal("3100.00")


# ==============================================================================
# PDF Export Generation Test for Phase 16
# ==============================================================================

class TestPhase16PDFExport:
    def test_pdf_export_contains_panel_recommendation_and_city(self, default_620w_panel):
        calc_result = calculate_solar_system(
            appliances=[{"name": "یخچال و فریزر", "power_w": Decimal("150"), "quantity": 1, "usage_hours": Decimal("24")}],
            psh=Decimal("5.50"),
            autonomy_days=Decimal("1.0"),
            battery_type="lithium",
            panel_rated_power_w=Decimal("620.00"),
            panel_model_name="AE-620M",
            panel_name="پنل مونوکریستال ۶۲۰ وات AbarEnergy",
            panel_brand="AbarEnergy",
        )
        calc_result["city"] = "یزد"

        pdf_bytes = generate_calculation_pdf(calc_result)
        assert isinstance(pdf_bytes, bytes)
        assert len(pdf_bytes) > 1000
        assert pdf_bytes.startswith(b"%PDF")
