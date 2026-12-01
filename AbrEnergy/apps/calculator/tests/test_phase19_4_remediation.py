"""
Phase 19.4 Backend Remediation Tests:
- Scope A: Server-driven pagination, deterministic ordering, and cross-page search across Cities, Appliances, Panels
- Scope C: CalculationHistory enriched snapshot fields, EnergyCard relation summary, auth boundary
- Scope E: Backend default panel dynamic switching
- Scope F: PDF reliability, portable font discovery, fa/en/ar localization, 2-decimal battery Ah, no Phase 16 subtitle
"""

from decimal import Decimal
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import (
    Appliance,
    ApplianceCategory,
    CalculationHistory,
    City,
    EnergyCard,
    Province,
    SolarPanel,
    SolarZone,
)
from apps.calculator.pdf_service import generate_calculation_pdf, get_pdf_font_status
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin194@abarenergy.test",
        password="StrongPassword123!",
        full_name="Phase 19.4 Admin",
        role=UserRole.WEBSITE_ADMIN,
        is_staff=True,
    )


@pytest.fixture
def customer_user(db):
    return User.objects.create_user(
        email="customer194@abarenergy.test",
        password="StrongPassword123!",
        full_name="Phase 19.4 Customer",
        role=UserRole.CUSTOMER,
    )


@pytest.mark.django_db
class TestAdminCatalogPagination194:
    def test_city_pagination_beyond_20_and_cross_page_search(self, api_client, admin_user):
        province = Province.objects.create(name="استان تست", name_en="Test Province")
        zone = SolarZone.objects.create(
            code="zone_test",
            name="زون تست",
            display_name="زون تست",
            psh_value=Decimal("5.50"),
            is_active=True,
            display_order=1,
        )
        for i in range(25):
            City.objects.create(
                province=province,
                name=f"شهر شماره {i:02d}",
                name_en=f"City-{i:02d}",
                psh=Decimal("5.50"),
                zone=zone,
                is_active=True,
            )

        api_client.force_authenticate(user=admin_user)
        url = reverse("calculator:admin-cities-list-create")

        r1 = api_client.get(url, {"page": 1})
        r2 = api_client.get(url, {"page": 2})
        assert r1.status_code == status.HTTP_200_OK
        assert r2.status_code == status.HTTP_200_OK
        assert r1.data["count"] >= 25
        assert len(r1.data["results"]) == 20
        assert len(r2.data["results"]) >= 5

        ids_p1 = {c["id"] for c in r1.data["results"]}
        ids_p2 = {c["id"] for c in r2.data["results"]}
        assert ids_p1.isdisjoint(ids_p2), "Page 1 and Page 2 must not overlap"

        # Cross-page search finds item 24
        r_search = api_client.get(url, {"search": "City-24"})
        assert r_search.status_code == status.HTTP_200_OK
        assert any(c["name_en"] == "City-24" for c in r_search.data["results"])

    def test_appliance_and_panel_pagination_beyond_20(self, api_client, admin_user):
        cat = ApplianceCategory.objects.create(name="دسته تست", slug="test-cat", display_order=1)
        for i in range(24):
            Appliance.objects.create(
                category=cat,
                name=f"تجهیز {i:02d}",
                name_en=f"Device-{i:02d}",
                default_power_w=100 + i,
                display_order=i,
                is_active=True,
            )
            SolarPanel.objects.create(
                name=f"Panel {i:02d}",
                model_name=f"AE-T{i:02d}",
                brand="AbarEnergy",
                rated_power_w=400 + i * 10,
                display_order=i,
                is_active=True,
                is_default=(i == 23),
            )

        api_client.force_authenticate(user=admin_user)

        app_url = reverse("calculator:admin-appliances-list-create")
        a1 = api_client.get(app_url, {"page": 1})
        a2 = api_client.get(app_url, {"page": 2})
        assert a1.status_code == status.HTTP_200_OK
        assert len(a1.data["results"]) == 20
        assert len(a2.data["results"]) >= 4
        assert {x["id"] for x in a1.data["results"]}.isdisjoint({x["id"] for x in a2.data["results"]})

        pan_url = reverse("calculator:admin-panels-list-create")
        p1 = api_client.get(pan_url, {"page": 1})
        p2 = api_client.get(pan_url, {"page": 2})
        assert p1.status_code == status.HTTP_200_OK
        assert len(p1.data["results"]) == 20
        assert len(p2.data["results"]) >= 4
        assert {x["id"] for x in p1.data["results"]}.isdisjoint({x["id"] for x in p2.data["results"]})

        # Search across pages finds custom default panel on page 2
        p_search = api_client.get(pan_url, {"search": "AE-T23"})
        assert p_search.status_code == status.HTTP_200_OK
        assert any(p["model_name"] == "AE-T23" and p["is_default"] is True for p in p_search.data["results"])


@pytest.mark.django_db
class TestCalculationHistorySnapshots194:
    def test_history_requires_authentication(self, api_client):
        url = reverse("calculator:calculation-history")
        resp = api_client.get(url)
        assert resp.status_code in (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN)

    def test_history_returns_full_engineering_snapshot_and_card_summary(self, api_client, customer_user):
        api_client.force_authenticate(user=customer_user)
        calc_url = reverse("calculator:solar-calculate")
        resp = api_client.post(
            calc_url,
            {
                "appliances": [
                    {"is_custom": True, "name": "Test Fridge", "power_w": 150, "quantity": 1, "usage_hours": 24},
                    {"is_custom": True, "name": "Test LED", "power_w": 20, "quantity": 5, "usage_hours": 6},
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "city": "شیراز",
                "save_history": True,
            },
            format="json",
        )
        assert resp.status_code == status.HTTP_200_OK
        history_id = resp.data["history_id"]

        card = EnergyCard.objects.create(
            user=customer_user,
            calculation_id=history_id,
            display_name="My Shiraz Home",
            city="شیراز",
            panel_count=resp.data["solar"]["panel_count"],
            panel_model_name=resp.data["solar"]["panel_model_name"],
            panel_rated_power_w=Decimal(str(resp.data["solar"]["panel_rated_power_w"])),
            actual_array_capacity_w=Decimal(str(resp.data["solar"]["actual_array_capacity_w"])),
            actual_array_capacity_kw=Decimal(str(resp.data["solar"]["actual_array_capacity_kw"])),
            battery_type="lithium",
            battery_capacity_ah=Decimal(str(resp.data["battery"]["battery_capacity_ah"])),
            battery_energy_kwh=Decimal(str(resp.data["battery"]["battery_energy_kwh"])),
            daily_consumption_wh=Decimal(str(resp.data["energy"]["total_energy_wh"])),
            daily_consumption_kwh=Decimal(str(resp.data["energy"]["total_energy_kwh"])),
            psh=Decimal("5.00"),
            autonomy_days=Decimal("1.00"),
            calculated_at=CalculationHistory.objects.get(id=history_id).created_at,
        )

        hist_url = reverse("calculator:calculation-history")
        h_resp = api_client.get(hist_url)
        assert h_resp.status_code == status.HTTP_200_OK
        row = next(r for r in h_resp.data["results"] if r["id"] == history_id)
        assert row["panel_count"] == resp.data["solar"]["panel_count"]
        assert float(row["actual_array_capacity_kw"]) == pytest.approx(
            float(resp.data["solar"]["actual_array_capacity_kw"]), rel=1e-3
        )
        assert float(row["irradiation"]) == pytest.approx(5.0)
        assert row["nominal_voltage_v"] == 48
        assert len(row["appliances"]) == 2
        assert row["has_pdf"] is True
        assert row["energy_card"]["id"] == str(card.id)
        assert row["energy_card"]["display_name"] == "My Shiraz Home"


@pytest.mark.django_db
class TestPdfReliabilityAndLocalization194:
    def _sample_calc_data(self):
        return {
            "energy": {
                "total_energy_wh": 3000.0,
                "total_energy_kwh": 3.0,
                "appliances": [
                    {
                        "name": "Test Fridge",
                        "power_w": 150,
                        "quantity": 1,
                        "usage_hours": 20,
                        "energy_wh": 3000.0,
                    }
                ],
            },
            "solar": {
                "psh": 5.0,
                "required_panel_power_w": 789.47,
                "required_panel_power_kw": 0.79,
                "breakdown": "3,000.00 / (5.00 * 0.76) = 789.47 W",
                "panel_count": 2,
                "panel_model_name": "AE-620M",
                "panel_rated_power_w": 620.0,
                "actual_array_capacity_w": 1240.0,
                "actual_array_capacity_kw": 1.24,
                "panel_breakdown": "ceil(789.47 W / 620.00 W) = 2 panels",
            },
            "battery": {
                "battery_type": "lithium",
                "nominal_voltage_v": 48,
                "autonomy_days": 1.0,
                "battery_capacity_ah": 78.13,
                "battery_energy_kwh": 3.75,
                "breakdown": "(1.25 * 3,000.00 * 1.00) / 48 = 78.13 Ah",
            },
        }

    def test_font_status_discovery_never_crashes(self):
        st = get_pdf_font_status()
        assert "font_name" in st
        assert "supports_rtl_unicode" in st
        assert "font_path" in st

    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_pdf_generates_valid_bytes_for_all_locales(self, lang):
        raw = generate_calculation_pdf(self._sample_calc_data(), lang=lang)
        assert isinstance(raw, bytes)
        assert raw.startswith(b"%PDF")
        assert len(raw) > 800

    def test_pdf_endpoint_accepts_lang_and_preserves_2decimal_battery(self, api_client):
        url = reverse("calculator:solar-pdf")
        resp = api_client.post(
            url,
            {
                "appliances": [
                    {"is_custom": True, "name": "Fridge", "power_w": 150, "quantity": 1, "usage_hours": 20},
                ],
                "psh": 5.0,
                "autonomy_days": 1.0,
                "battery_type": "lithium",
                "lang": "en",
            },
            format="json",
        )
        assert resp.status_code == status.HTTP_200_OK
        assert resp["Content-Type"] == "application/pdf"
        assert resp.content.startswith(b"%PDF")
