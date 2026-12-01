"""
Phase 19.2 — Independent Regression & Remediation Tests for Findings F-01 through F-05.
"""

import uuid
from datetime import timedelta
from decimal import Decimal
from io import BytesIO
from zoneinfo import ZoneInfo

import pytest
from django.utils import timezone
from openpyxl import load_workbook
from rest_framework.test import APIClient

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
from apps.users.choices import UserRole
from apps.users.models import User

TEHRAN_TZ = ZoneInfo("Asia/Tehran")
BASE_URL = "/api/v1/admin/analytics"


def _make_admin() -> APIClient:
    user, _ = User.objects.get_or_create(
        email="remediation_admin@abarenergy.test",
        defaults={
            "full_name": "Remediation Admin",
            "role": UserRole.SUPER_ADMIN,
            "is_superuser": True,
            "is_staff": True,
        },
    )
    if not user.is_superuser:
        user.is_superuser = True
        user.is_staff = True
        user.role = UserRole.SUPER_ADMIN
        user.save()
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _make_customer(email: str) -> User:
    return User.objects.create_user(
        email=email,
        password="TestPassword123!",
        full_name=email,
        role=UserRole.CUSTOMER,
    )


@pytest.mark.django_db
class TestF01GeographyWeightedAverages:
    def test_f01_audit_scenario_with_zeros_matches_overview(self):
        """
        Reproduces Phase 19.1 F-01 audit scenario:
        - City A ("تهران"): 1 positive calc (9 kWh = 9000 Wh, 2.0 kW, 4 panels)
        - City B ("شهریار" in same province):
            1 positive calc (5 kWh = 5000 Wh, 1.0 kW, 2 panels)
            + 1 zero calc (0 kWh, 0.0 kW, 0 panels)
        Manual true averages across valid (> 0) records:
          - avg_daily_consumption_wh = (9000 + 5000) / 2 = 7000.0
          - avg_pv_capacity_kw = (2.0 + 1.0) / 2 = 1.5
          - avg_panel_count = (4 + 2) / 2 = 3.0
          - calculations_count = 3
        """
        zone = SolarZone.objects.create(
            code="f01_z1",
            name="زون ۱",
            display_name="زون ۱ تست",
            psh_value=Decimal("5.20"),
        )
        prov = Province.objects.create(name="استان تست", name_en="TestProv", slug="f01-prov")
        City.objects.create(province=prov, name="تهران", name_en="Tehran", slug="f01-tehran", psh=Decimal("5.20"), zone=zone)
        City.objects.create(province=prov, name="شهریار", name_en="Shahriar", slug="f01-shahriar", psh=Decimal("5.20"), zone=zone)

        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("9.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("2.00"),
            panel_count=4,
            battery_capacity=Decimal("100.00"),
        )
        CalculationHistory.objects.create(
            city="شهریار",
            daily_consumption=Decimal("5.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.00"),
            panel_count=2,
            battery_capacity=Decimal("100.00"),
        )
        CalculationHistory.objects.create(
            city="شهریار",
            daily_consumption=Decimal("0.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.00"),
            panel_count=0,
            battery_capacity=Decimal("0.00"),
        )

        client = _make_admin()
        geo_res = client.get(f"{BASE_URL}/geography/?province_id={prov.id}")
        ov_res = client.get(f"{BASE_URL}/overview/?province_id={prov.id}")
        assert geo_res.status_code == 200
        assert ov_res.status_code == 200

        prov_row = geo_res.data["by_province"][0]
        zone_row = geo_res.data["by_zone"][0]
        kpis = ov_res.data["kpis"]

        assert prov_row["calculations_count"] == 3
        assert prov_row["avg_daily_consumption_wh"] == 7000.0
        assert prov_row["avg_pv_capacity_kw"] == 1.5
        assert prov_row["avg_panel_count"] == 3.0

        assert zone_row["calculations_count"] == 3
        assert zone_row["avg_daily_consumption_wh"] == 7000.0
        assert zone_row["avg_pv_capacity_kw"] == 1.5
        assert zone_row["avg_panel_count"] == 3.0

        assert prov_row["avg_daily_consumption_wh"] == kpis["avg_daily_consumption_wh"]["value"]
        assert prov_row["avg_pv_capacity_kw"] == kpis["avg_pv_capacity_kw"]["value"]
        assert prov_row["avg_panel_count"] == kpis["avg_panel_count"]["value"]

    def test_f01_all_zero_and_independent_metric_counts(self):
        prov = Province.objects.create(name="استان صفر", name_en="ZeroProv", slug="f01-zero-prov")
        City.objects.create(province=prov, name="سمنان", name_en="Semnan", slug="f01-semnan", psh=Decimal("5.40"))

        CalculationHistory.objects.create(
            city="سمنان",
            daily_consumption=Decimal("0.00"),
            irradiation=Decimal("5.40"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.00"),
            panel_count=0,
            battery_capacity=Decimal("0.00"),
        )
        client = _make_admin()
        res_zero = client.get(f"{BASE_URL}/geography/?province_id={prov.id}")
        assert res_zero.status_code == 200
        row_zero = res_zero.data["by_province"][0]
        assert row_zero["calculations_count"] == 1
        assert row_zero["avg_daily_consumption_wh"] is None
        assert row_zero["avg_pv_capacity_kw"] is None
        assert row_zero["avg_panel_count"] is None

        prov2 = Province.objects.create(name="استان مجزا", name_en="SplitProv", slug="f01-split-prov")
        City.objects.create(province=prov2, name="یزد", name_en="Yazd", slug="f01-yazd", psh=Decimal("5.80"))
        City.objects.create(province=prov2, name="اردکان", name_en="Ardakan", slug="f01-ardakan", psh=Decimal("5.80"))

        # Yazd: 1 valid daily_consumption, 1 zero daily_consumption; zero PV/panels
        CalculationHistory.objects.create(
            city="یزد",
            daily_consumption=Decimal("4.00"),
            irradiation=Decimal("5.80"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.00"),
            panel_count=0,
            battery_capacity=Decimal("0.00"),
        )
        CalculationHistory.objects.create(
            city="یزد",
            daily_consumption=Decimal("0.00"),
            irradiation=Decimal("5.80"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.00"),
            panel_count=0,
            battery_capacity=Decimal("0.00"),
        )
        # Ardakan: 1 valid daily_consumption (2.00) + valid PV/panels
        CalculationHistory.objects.create(
            city="اردکان",
            daily_consumption=Decimal("2.00"),
            irradiation=Decimal("5.80"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("3.00"),
            panel_count=6,
            battery_capacity=Decimal("100.00"),
        )
        res_split = client.get(f"{BASE_URL}/geography/?province_id={prov2.id}")
        assert res_split.status_code == 200
        p2_row = res_split.data["by_province"][0]
        assert p2_row["calculations_count"] == 3
        # Valid daily_consumption records: 4.0 (Yazd) + 2.0 (Ardakan) -> 3000.0 Wh (NOT (4*2 + 2*1)/3 = 3333.33!)
        assert p2_row["avg_daily_consumption_wh"] == 3000.0
        assert p2_row["avg_pv_capacity_kw"] == 3.0
        assert p2_row["avg_panel_count"] == 6.0


@pytest.mark.django_db
class TestF02EnergyCardFilters:
    def test_f02_system_type_category_appliance_and_excel_parity(self):
        prov = Province.objects.create(name="تهران", name_en="Tehran", slug="f02-prov")
        City.objects.create(province=prov, name="تهران", name_en="Tehran", slug="f02-city", psh=Decimal("5.20"))

        cat_cool = ApplianceCategory.objects.create(name="سرمایش", name_en="Cooling", slug="f02-cool")
        cat_light = ApplianceCategory.objects.create(name="روشنایی", name_en="Lighting", slug="f02-light")
        app_ac = Appliance.objects.create(category=cat_cool, name="کولر", default_power_w=Decimal("1500"), default_daily_hours=Decimal("5"))
        app_led = Appliance.objects.create(category=cat_light, name="لامپ", default_power_w=Decimal("20"), default_daily_hours=Decimal("8"))

        c_off = CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("7.50"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("2.00"),
            panel_count=4,
            battery_capacity=Decimal("150.00"),
            appliances=[{"appliance_id": str(app_ac.id), "power_w": 1500, "quantity": 1, "usage_hours": 5}],
        )
        c_hyb = CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("1.60"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="hybrid",
            panel_capacity=Decimal("0.62"),
            panel_count=1,
            battery_capacity=Decimal("50.00"),
            appliances=[],
            calculation_details={"energy": {"appliances": [{"appliance_id": str(app_led.id), "power_w": 20, "quantity": 1, "usage_hours": 8}]}},
        )

        # Card 1: off_grid + app_ac + public
        EnergyCard.objects.create(calculation=c_off, city="تهران", battery_type="lithium", panel_model_name="AE-620M", is_public=True)
        # Card 2: hybrid + app_led + private
        EnergyCard.objects.create(calculation=c_hyb, city="تهران", battery_type="lithium", panel_model_name="AE-620M", is_public=False)
        # Card 3: unlinked calculation (calculation=None)
        EnergyCard.objects.create(calculation=None, city="تهران", battery_type="lithium", panel_model_name="AE-620M", is_public=True)

        client = _make_admin()

        # system_type=hybrid -> only Card 2 (created=1, public=0)
        r_hyb = client.get(f"{BASE_URL}/overview/?system_type=hybrid")
        assert r_hyb.data["kpis"]["energy_cards_created"]["value"] == 1
        assert r_hyb.data["kpis"]["energy_cards_public"]["value"] == 0

        # system_type=off_grid -> only Card 1 (created=1, public=1)
        r_off = client.get(f"{BASE_URL}/overview/?system_type=off_grid")
        assert r_off.data["kpis"]["energy_cards_created"]["value"] == 1
        assert r_off.data["kpis"]["energy_cards_public"]["value"] == 1

        # category_id=cat_cool -> only Card 1
        r_cat = client.get(f"{BASE_URL}/overview/?category_id={cat_cool.id}")
        assert r_cat.data["kpis"]["energy_cards_created"]["value"] == 1
        assert r_cat.data["kpis"]["energy_cards_public"]["value"] == 1

        # appliance_id=app_led (stored in calculation_details.energy.appliances!) -> only Card 2
        r_app = client.get(f"{BASE_URL}/overview/?appliance_id={app_led.id}")
        assert r_app.data["kpis"]["energy_cards_created"]["value"] == 1
        assert r_app.data["kpis"]["energy_cards_public"]["value"] == 0

        # Combined AND: system_type=hybrid & category_id=cat_cool -> 0
        r_empty = client.get(f"{BASE_URL}/overview/?system_type=hybrid&category_id={cat_cool.id}")
        assert r_empty.data["kpis"]["energy_cards_created"]["value"] == 0
        assert r_empty.data["kpis"]["energy_cards_public"]["value"] == 0

        # Excel parity under system_type=hybrid
        x_res = client.get(f"{BASE_URL}/export/?system_type=hybrid")
        assert x_res.status_code == 200
        wb = load_workbook(BytesIO(x_res.content), read_only=True)
        summary = {row[0]: row[2] for row in wb["Executive Summary"].iter_rows(values_only=True)}
        assert summary["energy_cards_created"] == 1
        assert summary["energy_cards_public"] == 0


@pytest.mark.django_db
class TestF03ApplianceSnapshotFilterParity:
    def test_f03_both_paths_duplicates_and_variants(self):
        cat_cool = ApplianceCategory.objects.create(name="سرمایش", name_en="Cooling", slug="f03-cool")
        cat_heat = ApplianceCategory.objects.create(name="گرمایش", name_en="Heating", slug="f03-heat")

        app_ac = Appliance.objects.create(category=cat_cool, name="کولر", default_power_w=Decimal("1200"), default_daily_hours=Decimal("5"))
        var_ac_valid = ApplianceVariant.objects.create(appliance=app_ac, name="12K BTU", power_w=Decimal("1200"), default_daily_hours=Decimal("5"))
        app_heater = Appliance.objects.create(category=cat_heat, name="بخاری برقی", default_power_w=Decimal("2000"), default_daily_hours=Decimal("4"))
        var_heater = ApplianceVariant.objects.create(appliance=app_heater, name="2000W", power_w=Decimal("2000"), default_daily_hours=Decimal("4"))

        # 1. Only CalculationHistory.appliances
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("6.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.50"),
            panel_count=3,
            battery_capacity=Decimal("100.00"),
            appliances=[{"appliance_id": str(app_ac.id), "variant_id": str(var_ac_valid.id), "power_w": 1200, "quantity": 1, "usage_hours": 5}],
            calculation_details={},
        )
        # 2. Only calculation_details.energy.appliances (appliances=[])
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("6.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.50"),
            panel_count=3,
            battery_capacity=Decimal("100.00"),
            appliances=[],
            calculation_details={"energy": {"appliances": [{"appliance_id": str(app_ac.id), "variant_id": None, "power_w": 1200, "quantity": 1, "usage_hours": 5}]}},
        )
        # 3. Both paths + duplicate appliance inside same calculation
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("12.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("3.00"),
            panel_count=5,
            battery_capacity=Decimal("200.00"),
            appliances=[
                {"appliance_id": str(app_ac.id), "variant_id": str(var_ac_valid.id), "power_w": 1200, "quantity": 1, "usage_hours": 5},
                {"appliance_id": str(app_ac.id), "variant_id": str(var_ac_valid.id), "power_w": 1200, "quantity": 1, "usage_hours": 5},
            ],
            calculation_details={
                "energy": {
                    "appliances": [
                        {"appliance_id": str(app_ac.id), "variant_id": str(var_ac_valid.id), "power_w": 1200, "quantity": 1, "usage_hours": 5},
                    ]
                }
            },
        )
        # 4. Snapshot with variant_id ONLY (no appliance_id) -> resolves via ApplianceVariant to app_heater / cat_heat
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("8.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("2.00"),
            panel_count=4,
            battery_capacity=Decimal("150.00"),
            appliances=[],
            calculation_details={"energy": {"appliances": [{"variant_id": str(var_heater.id), "power_w": 2000, "quantity": 1, "usage_hours": 4}]}},
        )
        # 5. Snapshot with invalid/unknown variant_id + explicit snapshot appliance_id
        fake_vid = str(uuid.uuid4())
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("6.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.50"),
            panel_count=3,
            battery_capacity=Decimal("100.00"),
            appliances=[{"appliance_id": str(app_ac.id), "variant_id": fake_vid, "power_w": 1200, "quantity": 1, "usage_hours": 5}],
        )
        # 6. Snapshot with ONLY invalid variant_id and no appliance_id
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("1.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.50"),
            panel_count=1,
            battery_capacity=Decimal("50.00"),
            appliances=[{"variant_id": "not-even-a-uuid", "name": "Legacy", "power_w": 500, "quantity": 1, "usage_hours": 2}],
        )

        client = _make_admin()

        ov_ac = client.get(f"{BASE_URL}/overview/?appliance_id={app_ac.id}")
        app_ac_res = client.get(f"{BASE_URL}/appliances/?appliance_id={app_ac.id}")
        assert ov_ac.data["kpis"]["total_calculations"]["value"] == 4
        assert app_ac_res.data["snapshot_coverage"]["records_with_snapshot"] == 4
        assert app_ac_res.data["top_appliances"][0]["usage_count"] == 4

        ov_cool = client.get(f"{BASE_URL}/overview/?category_id={cat_cool.id}")
        assert ov_cool.data["kpis"]["total_calculations"]["value"] == 4

        ov_heat = client.get(f"{BASE_URL}/overview/?appliance_id={app_heater.id}")
        ov_cat_heat = client.get(f"{BASE_URL}/overview/?category_id={cat_heat.id}")
        assert ov_heat.data["kpis"]["total_calculations"]["value"] == 1
        assert ov_cat_heat.data["kpis"]["total_calculations"]["value"] == 1

        # Historical snapshot category_id must not be replaced by mutated catalog category
        app_ac.category = cat_heat
        app_ac.save()
        c_hist_cat = CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("1.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.50"),
            panel_count=1,
            battery_capacity=Decimal("50.00"),
            appliances=[{"appliance_id": str(app_ac.id), "category_id": str(cat_cool.id), "power_w": 100, "quantity": 1, "usage_hours": 1}],
        )
        ov_snap_cat = client.get(f"{BASE_URL}/overview/?category_id={cat_cool.id}")
        assert ov_snap_cat.data["kpis"]["total_calculations"]["value"] == 1
        assert str(c_hist_cat.id) == client.get(f"{BASE_URL}/calculations/?category_id={cat_cool.id}").data["results"][0]["id"]


@pytest.mark.django_db
class TestF04TrendsNewUsersFilters:
    def test_f04_all_new_and_returning_user_scenarios(self):
        z1 = SolarZone.objects.create(code="f04_z1", name="زون ۱", display_name="زون ۱", psh_value=Decimal("5.20"))
        z2 = SolarZone.objects.create(code="f04_z2", name="زون ۲", display_name="زون ۲", psh_value=Decimal("5.60"))
        p_teh = Province.objects.create(name="تهران", name_en="Tehran", slug="f04-teh")
        p_far = Province.objects.create(name="فارس", name_en="Fars", slug="f04-far")
        c_teh = City.objects.create(province=p_teh, name="تهران", name_en="Tehran", slug="f04-c-teh", psh=Decimal("5.20"), zone=z1)
        City.objects.create(province=p_far, name="شیراز", name_en="Shiraz", slug="f04-c-shz", psh=Decimal("5.60"), zone=z2)

        cat = ApplianceCategory.objects.create(name="سرمایش", name_en="Cooling", slug="f04-cool")
        app_ac = Appliance.objects.create(category=cat, name="کولر", default_power_w=Decimal("1500"), default_daily_hours=Decimal("6"))

        now = timezone.now().astimezone(TEHRAN_TZ)
        d_prev = (now - timedelta(days=10)).replace(hour=12, minute=0, second=0, microsecond=0)
        d_cur = now.replace(hour=12, minute=0, second=0, microsecond=0)

        def _make_calc(user, dt, city="تهران", sys_type="hybrid", bat_type="lithium", panel="AE-620M", apps=None, session_id=None):
            obj = CalculationHistory.objects.create(
                user=user,
                session_id=session_id,
                city=city,
                daily_consumption=Decimal("5.00"),
                irradiation=Decimal("5.20"),
                battery_type=bat_type,
                system_type=sys_type,
                panel_capacity=Decimal("1.50"),
                panel_count=3,
                battery_capacity=Decimal("100.00"),
                appliances=apps if apps is not None else [{"appliance_id": str(app_ac.id), "power_w": 1500, "quantity": 1, "usage_hours": 3}],
                calculation_details={"solar": {"panel_model_name": panel}},
            )
            CalculationHistory.objects.filter(pk=obj.pk).update(created_at=dt)
            return obj

        # 1. New user whose global first calc is in d_cur and matches ALL filters -> MUST count (1)
        u_new_match = _make_customer("u_new_match@example.com")
        _make_calc(u_new_match, d_cur)

        # 2. Returning user whose first calc was on d_prev -> MUST NOT count
        u_old = _make_customer("u_old@example.com")
        _make_calc(u_old, d_prev)
        _make_calc(u_old, d_cur)

        # 3. New user whose first calc is off_grid (non-matching for hybrid) -> MUST NOT count for hybrid
        u_new_nonmatch = _make_customer("u_new_nonmatch@example.com")
        _make_calc(u_new_nonmatch, d_cur, sys_type="off_grid")

        # 4. User whose first calc was in Shiraz and later Tehran -> MUST NOT count for Tehran
        u_other_city = _make_customer("u_other_city@example.com")
        _make_calc(u_other_city, d_cur - timedelta(hours=2), city="شیراز")
        _make_calc(u_other_city, d_cur, city="تهران")

        # 5. User whose first calc was off_grid and later hybrid -> MUST NOT count for hybrid
        u_other_sys = _make_customer("u_other_sys@example.com")
        _make_calc(u_other_sys, d_cur - timedelta(hours=2), sys_type="off_grid")
        _make_calc(u_other_sys, d_cur, sys_type="hybrid")

        # 6. Anonymous session calculation -> MUST NEVER count
        _make_calc(None, d_cur, session_id="anon-f04")

        client = _make_admin()
        d_cur_str = d_cur.date().isoformat()

        filter_cases = [
            (
                f"start_date={d_cur_str}&end_date={d_cur_str}&province_id={p_teh.id}&city_id={c_teh.id}&zone_id={z1.id}&category_id={cat.id}&appliance_id={app_ac.id}&panel_model=AE-620M&system_type=hybrid&battery_type=lithium",
                1,  # Only u_new_match
            ),
            (
                f"start_date={d_cur_str}&end_date={d_cur_str}&system_type=hybrid",
                2,  # u_new_match (Tehran hybrid) + u_other_city (Shiraz hybrid); excludes u_other_sys, u_old, u_new_nonmatch
            ),
            (
                f"start_date={d_cur_str}&end_date={d_cur_str}&province_id={p_teh.id}&system_type=hybrid",
                1,  # Only u_new_match (u_other_city started in Shiraz, u_other_sys started with off_grid)
            ),
            (
                f"start_date={d_cur_str}&end_date={d_cur_str}&province_id={p_teh.id}",
                3,  # u_new_match, u_new_nonmatch, u_other_sys; excludes u_other_city & u_old
            ),
            (
                f"start_date={d_cur_str}&end_date={d_cur_str}&city_id={c_teh.id}",
                3,
            ),
            (
                f"start_date={d_cur_str}&end_date={d_cur_str}&zone_id={z1.id}",
                3,
            ),
        ]
        for fq, expected_count in filter_cases:
            for gran in ("daily", "weekly", "monthly"):
                res = client.get(f"{BASE_URL}/trends/?granularity={gran}&{fq}")
                assert res.status_code == 200
                total_new = sum(pt["new_calculator_users"] for pt in res.data["series"])
                assert total_new == expected_count, f"Expected {expected_count} new users for {fq} ({gran}), got {total_new}"

        res_zero = client.get(f"{BASE_URL}/trends/?start_date={d_cur_str}&end_date={d_cur_str}&battery_type=lead_acid")
        assert sum(pt["new_calculator_users"] for pt in res_zero.data["series"]) == 0


@pytest.mark.django_db
class TestF05VariantDoubleCounting:
    def test_f05_duplicate_variant_in_single_calc_counts_distinct_calcs(self):
        cat = ApplianceCategory.objects.create(name="سرمایش", name_en="Cooling", slug="f05-cool")
        app = Appliance.objects.create(category=cat, name="کولر", default_power_w=Decimal("1000"), default_daily_hours=Decimal("2"))
        var = ApplianceVariant.objects.create(appliance=app, name="1000W", power_w=Decimal("1000"), default_daily_hours=Decimal("2"))

        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("2.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.00"),
            panel_count=2,
            battery_capacity=Decimal("100.00"),
            appliances=[
                {"appliance_id": str(app.id), "variant_id": str(var.id), "power_w": 1000, "quantity": 1, "usage_hours": 1},
                {"appliance_id": str(app.id), "variant_id": str(var.id), "power_w": 1000, "quantity": 2, "usage_hours": 0.5},
            ],
        )
        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("1.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("0.62"),
            panel_count=1,
            battery_capacity=Decimal("50.00"),
            appliances=[
                {"appliance_id": str(app.id), "variant_id": str(var.id), "power_w": 1000, "quantity": 1, "usage_hours": 1},
            ],
        )

        client = _make_admin()
        res = client.get(f"{BASE_URL}/appliances/")
        assert res.status_code == 200
        v_item = res.data["variant_usage"][0]
        a_item = res.data["top_appliances"][0]

        assert v_item["usage_count"] == 2
        assert v_item["total_energy_wh"] == 3000.0
        assert a_item["usage_count"] == 2
        assert a_item["total_quantity"] == 4
        assert a_item["total_energy_wh"] == 3000.0
