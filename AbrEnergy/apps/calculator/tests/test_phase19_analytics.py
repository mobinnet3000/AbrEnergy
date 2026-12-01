"""
Phase 19 — Comprehensive Backend Tests for Admin Analytics, BI & Excel Reporting.
"""

from datetime import datetime, timedelta
from decimal import Decimal
from io import BytesIO
from zoneinfo import ZoneInfo

import pytest
from django.utils import timezone
from openpyxl import load_workbook
from rest_framework.test import APIClient

from apps.calculator.analytics_excel import sanitize_excel_cell
from apps.calculator.models import (
    Appliance,
    ApplianceCategory,
    ApplianceVariant,
    CalculationHistory,
    City,
    EnergyCard,
    Province,
    SolarZone,
)
from apps.core.models import ActivityLog
from apps.users.choices import UserRole
from apps.users.models import User

TEHRAN_TZ = ZoneInfo("Asia/Tehran")
BASE_URL = "/api/v1/admin/analytics"


def _make_user(email: str, role: str, is_superuser: bool = False, phone: str | None = None) -> User:
    user = User.objects.create_user(
        email=email,
        password="TestPassword123!",
        full_name=f"Test {role}",
        role=role,
        phone_number=phone,
    )
    if is_superuser:
        user.is_superuser = True
        user.is_staff = True
        user.save(update_fields=["is_superuser", "is_staff"])
    return user


@pytest.fixture
def analytics_seed(db):
    zone1 = SolarZone.objects.create(
        code="zone_test_1",
        name="زون ۱",
        display_name="زون ۱ - تابش بالا",
        psh_value=Decimal("5.50"),
    )
    prov_tehran = Province.objects.create(name="تهران", name_en="Tehran", slug="tehran-test")
    prov_fars = Province.objects.create(name="فارس", name_en="Fars", slug="fars-test")

    city_tehran = City.objects.create(
        province=prov_tehran,
        name="تهران",
        name_en="Tehran",
        slug="tehran",
        psh=Decimal("5.20"),
        zone=zone1,
    )
    city_shiraz = City.objects.create(
        province=prov_fars,
        name="شیراز",
        name_en="Shiraz",
        slug="shiraz",
        psh=Decimal("5.60"),
        zone=None,  # Unresolved zone
    )

    cat_cooling = ApplianceCategory.objects.create(name="سرمایش", name_en="Cooling", slug="cooling-test")
    cat_lighting = ApplianceCategory.objects.create(name="روشنایی", name_en="Lighting", slug="lighting-test")

    app_ac = Appliance.objects.create(
        category=cat_cooling,
        name="کولر گازی",
        name_en="AC",
        default_power_w=Decimal("1500.00"),
        default_daily_hours=Decimal("6.00"),
    )
    var_ac_12k = ApplianceVariant.objects.create(
        appliance=app_ac,
        name="۱۲۰۰۰ BTU",
        power_w=Decimal("1200.00"),
        default_daily_hours=Decimal("6.00"),
    )
    app_led = Appliance.objects.create(
        category=cat_lighting,
        name="لامپ LED",
        name_en="LED Bulb",
        default_power_w=Decimal("15.00"),
        default_daily_hours=Decimal("8.00"),
    )

    u1 = _make_user("calc_user1@example.com", UserRole.CUSTOMER, phone="09121111111")
    u2 = _make_user("calc_user2@example.com", UserRole.CUSTOMER, phone="09122222222")

    now = timezone.now().astimezone(TEHRAN_TZ)
    d1 = (now - timedelta(days=2)).replace(hour=12, minute=0, second=0, microsecond=0)
    d2 = now.replace(hour=10, minute=0, second=0, microsecond=0)

    c1 = CalculationHistory.objects.create(
        user=u1,
        city="تهران",
        daily_consumption=Decimal("7.32"),
        irradiation=Decimal("5.20"),
        battery_type="lithium",
        system_type="off_grid",
        panel_capacity=Decimal("1.85"),
        panel_count=3,
        battery_capacity=Decimal("190.63"),
        appliances=[
            {
                "is_custom": False,
                "appliance_id": str(app_ac.id),
                "variant_id": str(var_ac_12k.id),
                "name": "کولر گازی (۱۲۰۰۰ BTU)",
                "power_w": 1200.0,
                "quantity": 1,
                "usage_hours": 6.0,
            },
            {
                "is_custom": False,
                "appliance_id": str(app_led.id),
                "variant_id": None,
                "name": "لامپ LED",
                "power_w": 15.0,
                "quantity": 1,
                "usage_hours": 8.0,
            },
        ],
        calculation_details={
            "solar": {"panel_model_name": "AE-620M", "actual_array_capacity_kw": 1.86},
            "battery": {"nominal_voltage_v": 48},
        },
    )
    CalculationHistory.objects.filter(pk=c1.pk).update(created_at=d1)

    c2 = CalculationHistory.objects.create(
        user=u2,
        city="شیراز",
        daily_consumption=Decimal("2.40"),
        irradiation=Decimal("5.60"),
        battery_type="lead_acid",
        system_type="hybrid",
        panel_capacity=Decimal("0.60"),
        panel_count=1,
        battery_capacity=Decimal("250.00"),
        appliances=[
            {
                "is_custom": True,
                "name": "=SUM(A1:A2)",  # Formula injection test payload
                "power_w": 300.0,
                "quantity": 1,
                "usage_hours": 8.0,
            }
        ],
        calculation_details={
            "solar": {"panel_model_name": "AE-550M", "actual_array_capacity_kw": 0.55},
            "battery": {"nominal_voltage_v": 12},
        },
    )
    CalculationHistory.objects.filter(pk=c2.pk).update(created_at=d2)

    c3 = CalculationHistory.objects.create(
        user=None,
        session_id="anon-sess-1",
        city="UnknownVillage",
        daily_consumption=Decimal("1.00"),
        irradiation=Decimal("4.50"),
        battery_type="lithium",
        system_type="off_grid",
        panel_capacity=Decimal("0.50"),
        panel_count=1,
        battery_capacity=Decimal("50.00"),
        appliances=[],  # Legacy record without snapshot
        calculation_details={},
    )
    CalculationHistory.objects.filter(pk=c3.pk).update(created_at=d2)

    card1 = EnergyCard.objects.create(
        calculation=c1,
        user=u1,
        display_name="Private Name",
        phone_number="09121111111",
        city="تهران",
        province="تهران",
        panel_count=3,
        is_public=True,
    )
    EnergyCard.objects.filter(pk=card1.pk).update(created_at=d2)

    return {
        "zone1": zone1,
        "prov_tehran": prov_tehran,
        "prov_fars": prov_fars,
        "city_tehran": city_tehran,
        "city_shiraz": city_shiraz,
        "cat_cooling": cat_cooling,
        "cat_lighting": cat_lighting,
        "app_ac": app_ac,
        "var_ac_12k": var_ac_12k,
        "app_led": app_led,
        "u1": u1,
        "u2": u2,
        "c1": c1,
        "c2": c2,
        "c3": c3,
        "d1": d1.date(),
        "d2": d2.date(),
    }


@pytest.mark.django_db
class TestPhase19AnalyticsPermissions:
    @pytest.mark.parametrize("endpoint", [
        "overview/", "trends/", "appliances/", "geography/",
        "capacity/", "calculations/", "export/", "filters/",
    ])
    def test_anonymous_denied_401(self, endpoint):
        client = APIClient()
        res = client.get(f"{BASE_URL}/{endpoint}")
        assert res.status_code == 401

    @pytest.mark.parametrize("role", [
        UserRole.CUSTOMER,
        UserRole.CONTENT_MANAGER,
        UserRole.PRODUCT_MANAGER,
        UserRole.SUPPORT_MANAGER,
        UserRole.SEO_MANAGER,
    ])
    def test_non_analytics_roles_denied_403(self, role):
        user = _make_user(f"{role}@example.com", role)
        client = APIClient()
        client.force_authenticate(user=user)
        for endpoint in ("overview/", "calculations/", "export/"):
            res = client.get(f"{BASE_URL}/{endpoint}")
            assert res.status_code == 403

    @pytest.mark.parametrize("role,is_super", [
        (UserRole.SUPER_ADMIN, True),
        (UserRole.WEBSITE_ADMIN, False),
        (UserRole.ANALYST, False),
        (UserRole.ENGINEER, False),
    ])
    def test_allowed_roles_200(self, analytics_seed, role, is_super):
        user = _make_user(f"ok_{role}@example.com", role, is_superuser=is_super)
        client = APIClient()
        client.force_authenticate(user=user)
        for endpoint in ("overview/", "trends/", "appliances/", "geography/", "capacity/", "calculations/", "filters/"):
            res = client.get(f"{BASE_URL}/{endpoint}")
            assert res.status_code == 200


@pytest.mark.django_db
class TestPhase19AnalyticsDataAndFilters:
    def _admin_client(self):
        admin = _make_user("bi_admin@example.com", UserRole.SUPER_ADMIN, is_superuser=True)
        client = APIClient()
        client.force_authenticate(user=admin)
        return client

    def test_overview_kpis_and_unavailable_fields(self, analytics_seed):
        client = self._admin_client()
        res = client.get(f"{BASE_URL}/overview/")
        assert res.status_code == 200
        kpis = res.data["kpis"]
        assert kpis["total_calculations"]["value"] == 3
        assert kpis["successful_calculations"]["value"] == 3
        assert kpis["failed_calculations"]["status"] == "UNAVAILABLE"
        assert kpis["failed_calculations"]["value"] is None
        assert kpis["completion_rate"]["status"] == "UNAVAILABLE"
        assert kpis["completion_rate"]["value"] is None
        assert kpis["registered_calculator_users"]["value"] == 2
        assert kpis["active_calculator_users"]["anonymous_sessions_count"] == 1
        assert kpis["energy_cards_created"]["value"] == 1
        assert kpis["energy_cards_public"]["value"] == 1

    def test_date_filter_and_validation(self, analytics_seed):
        client = self._admin_client()
        d2 = analytics_seed["d2"].isoformat()
        res = client.get(f"{BASE_URL}/overview/?start_date={d2}&end_date={d2}")
        assert res.status_code == 200
        assert res.data["kpis"]["total_calculations"]["value"] == 2

        bad = client.get(f"{BASE_URL}/overview/?start_date=2026-10-10&end_date=2026-10-01")
        assert bad.status_code == 400

    def test_province_city_and_combined_and_filters(self, analytics_seed):
        client = self._admin_client()
        prov_id = str(analytics_seed["prov_tehran"].id)
        res = client.get(f"{BASE_URL}/overview/?province_id={prov_id}")
        assert res.status_code == 200
        assert res.data["kpis"]["total_calculations"]["value"] == 1

        # Combined AND: Tehran + hybrid (should be 0 because Tehran calc is off_grid)
        res_empty = client.get(f"{BASE_URL}/overview/?province_id={prov_id}&system_type=hybrid")
        assert res_empty.status_code == 200
        assert res_empty.data["kpis"]["total_calculations"]["value"] == 0

    def test_status_failed_returns_empty_honestly(self, analytics_seed):
        client = self._admin_client()
        res = client.get(f"{BASE_URL}/overview/?status=failed")
        assert res.status_code == 200
        assert res.data["kpis"]["total_calculations"]["value"] == 0

    def test_trends_daily_weekly_monthly_and_zero_fill(self, analytics_seed):
        client = self._admin_client()
        d1 = analytics_seed["d1"].isoformat()
        d2 = analytics_seed["d2"].isoformat()
        res = client.get(f"{BASE_URL}/trends/?start_date={d1}&end_date={d2}&granularity=daily")
        assert res.status_code == 200
        series = res.data["series"]
        assert len(series) == 3  # d1, d1+1 (zero-filled), d2
        assert series[1]["calculations"] == 0
        assert res.data["failed_calculations_series"]["status"] == "UNAVAILABLE"

        for gran in ("weekly", "monthly"):
            g_res = client.get(f"{BASE_URL}/trends/?granularity={gran}")
            assert g_res.status_code == 200
            assert len(g_res.data["series"]) >= 1

    def test_appliances_uses_historical_snapshot_not_mutated_catalog(self, analytics_seed):
        client = self._admin_client()
        # Mutate catalog wattage AFTER calculation was saved
        app_ac = analytics_seed["app_ac"]
        app_ac.default_power_w = Decimal("9999.00")
        app_ac.save()

        res = client.get(f"{BASE_URL}/appliances/")
        assert res.status_code == 200
        assert res.data["snapshot_coverage"]["records_with_snapshot"] == 2
        assert res.data["snapshot_coverage"]["records_without_snapshot"] == 1

        ac_entry = next(x for x in res.data["top_appliances"] if x["appliance_id"] == str(app_ac.id))
        # Snapshot was 1200W * 6h = 7200 Wh, NOT 9999 * 6
        assert ac_entry["total_energy_wh"] == 7200.0
        assert len(res.data["variant_usage"]) == 1

        # Filter by appliance_id
        filtered = client.get(f"{BASE_URL}/appliances/?appliance_id={app_ac.id}")
        assert filtered.status_code == 200
        assert len(filtered.data["top_appliances"]) == 1

    def test_geography_unknown_city_and_unresolved_zone(self, analytics_seed):
        client = self._admin_client()
        res = client.get(f"{BASE_URL}/geography/")
        assert res.status_code == 200
        zones = {z["zone_name"]: z for z in res.data["by_zone"]}
        assert "نامشخص / زون تاییدنشده" in zones
        # Shiraz (unresolved zone) + UnknownVillage (unknown city) = 2
        assert zones["نامشخص / زون تاییدنشده"]["calculations_count"] == 2

    def test_capacity_distributions(self, analytics_seed):
        client = self._admin_client()
        res = client.get(f"{BASE_URL}/capacity/")
        assert res.status_code == 200
        voltages = {v["label"]: v["count"] for v in res.data["system_voltage_distribution"]}
        assert voltages["48V"] == 1
        assert voltages["12V"] == 1
        assert voltages["نامشخص"] == 1

    def test_calculations_pagination_sorting_and_no_pii(self, analytics_seed):
        client = self._admin_client()
        res = client.get(f"{BASE_URL}/calculations/?page_size=2&ordering=-daily_consumption")
        assert res.status_code == 200
        assert res.data["count"] == 3
        assert len(res.data["results"]) == 2
        assert res.data["results"][0]["daily_consumption_kwh"] >= res.data["results"][1]["daily_consumption_kwh"]

        raw_str = str(res.data)
        assert "09121111111" not in raw_str
        assert "calc_user1@example.com" not in raw_str
        assert "Private Name" not in raw_str

    def test_excel_export_sheets_filters_formula_injection_and_audit(self, analytics_seed):
        client = self._admin_client()
        res = client.get(f"{BASE_URL}/export/")
        assert res.status_code == 200
        assert res["Content-Type"] == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

        wb = load_workbook(BytesIO(res.content), read_only=True)
        assert wb.sheetnames == [
            "Executive Summary",
            "Calculations",
            "Appliance Usage",
            "Geographic Analysis",
            "System Capacity",
            "Metadata",
        ]
        app_rows = list(wb["Appliance Usage"].iter_rows(values_only=True))
        assert any(str(row[0]).startswith("'=SUM(A1:A2)") for row in app_rows)

        calc_rows = list(wb["Calculations"].iter_rows(values_only=True))
        assert len(calc_rows) == 4  # 1 header + 3 rows
        flat_text = str(calc_rows)
        assert "09121111111" not in flat_text
        assert "calc_user1@example.com" not in flat_text

        # Filtered export
        prov_id = str(analytics_seed["prov_tehran"].id)
        f_res = client.get(f"{BASE_URL}/export/?province_id={prov_id}")
        assert f_res.status_code == 200
        f_wb = load_workbook(BytesIO(f_res.content), read_only=True)
        f_calc_rows = list(f_wb["Calculations"].iter_rows(values_only=True))
        assert len(f_calc_rows) == 2  # header + 1 Tehran row

        assert ActivityLog.objects.filter(model_name="AnalyticsExport").exists()

    def test_sanitize_excel_cell_helper(self):
        assert sanitize_excel_cell("=1+1") == "'=1+1"
        assert sanitize_excel_cell("+cmd") == "'+cmd"
        assert sanitize_excel_cell("-100") == "'-100"
        assert sanitize_excel_cell("@SUM") == "'@SUM"
        assert sanitize_excel_cell("Normal City") == "Normal City"

    def test_no_n_plus_1_on_overview_and_geography(self, analytics_seed, django_assert_num_queries):
        client = self._admin_client()
        with django_assert_num_queries(10, exact=False):
            r1 = client.get(f"{BASE_URL}/overview/")
            assert r1.status_code == 200
        with django_assert_num_queries(5, exact=False):
            r2 = client.get(f"{BASE_URL}/geography/")
            assert r2.status_code == 200

    def test_analytics_does_not_mutate_calculations(self, analytics_seed):
        client = self._admin_client()
        c1_before = CalculationHistory.objects.get(pk=analytics_seed["c1"].pk)
        client.get(f"{BASE_URL}/overview/")
        client.get(f"{BASE_URL}/appliances/")
        client.get(f"{BASE_URL}/export/")
        c1_after = CalculationHistory.objects.get(pk=analytics_seed["c1"].pk)
        assert c1_before.daily_consumption == c1_after.daily_consumption
        assert c1_before.panel_capacity == c1_after.panel_capacity
        assert c1_before.appliances == c1_after.appliances
