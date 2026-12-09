import json
import os
from decimal import Decimal
import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.card_image import render_energy_card_png
from apps.calculator.city_import_service import DEFAULT_EXCEL_PATH, import_iran_cities
from apps.calculator.models import City, EnergyCard, Province, SolarZone
from apps.calculator.pdf_service import generate_calculation_pdf
from apps.calculator.psh_zones import (
    OFFICIAL_PSH_ZONES,
    classify_psh_zone,
    ensure_official_solar_zones,
    sync_city_zones,
    validate_psh_value,
)
from apps.calculator.services import calculate_solar_system
from apps.users.choices import UserRole

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def engineer_user(db):
    user = User.objects.create_user(
        email="phase20_engineer@abarenergy.com",
        password="SecurePassword123!",
        full_name="Phase 20 Engineer",
    )
    user.role = UserRole.ENGINEER
    user.save()
    return user


class TestPhase20OfficialPSHZones:
    def test_official_zone_definitions_and_colors(self):
        assert len(OFFICIAL_PSH_ZONES) == 4
        expected = [
            ("zone_1", "پرتو", "Ray", "#2EC4B6"),
            ("zone_2", "شعله", "Flare", "#3AB6FF"),
            ("zone_3", "تابان", "Taban", "#FF006E"),
            ("zone_4", "خورشیدی", "Khorshidi", "#FB5607"),
        ]
        for spec, (code, name_fa, name_en, color) in zip(OFFICIAL_PSH_ZONES, expected):
            assert spec.code == code
            assert spec.name_fa == name_fa
            assert spec.name_en == name_en
            assert spec.name_ar == name_en
            assert spec.color == color

    @pytest.mark.parametrize(
        "psh_input,expected_code,expected_fa,expected_en,expected_color",
        [
            ("3.78", "zone_1", "پرتو", "Ray", "#2EC4B6"),
            ("5.49", "zone_1", "پرتو", "Ray", "#2EC4B6"),
            (Decimal("5.499"), "zone_1", "پرتو", "Ray", "#2EC4B6"),
            ("5.50", "zone_2", "شعله", "Flare", "#3AB6FF"),
            (5.5, "zone_2", "شعله", "Flare", "#3AB6FF"),
            ("5.99", "zone_2", "شعله", "Flare", "#3AB6FF"),
            ("6.00", "zone_3", "تابان", "Taban", "#FF006E"),
            (6.0, "zone_3", "تابان", "Taban", "#FF006E"),
            ("6.49", "zone_3", "تابان", "Taban", "#FF006E"),
            ("6.50", "zone_3", "تابان", "Taban", "#FF006E"),
            (6.5, "zone_3", "تابان", "Taban", "#FF006E"),
            ("6.51", "zone_4", "خورشیدی", "Khorshidi", "#FB5607"),
            ("6.94", "zone_4", "خورشیدی", "Khorshidi", "#FB5607"),
        ],
    )
    def test_psh_classification_boundaries(
        self, psh_input, expected_code, expected_fa, expected_en, expected_color
    ):
        zone = classify_psh_zone(psh_input)
        assert zone.code == expected_code
        assert zone.name_fa == expected_fa
        assert zone.name_en == expected_en
        assert zone.color == expected_color

    @pytest.mark.parametrize(
        "bad_psh",
        [
            None,
            "",
            "   ",
            "invalid",
            True,
            False,
            0,
            "0.00",
            -1,
            "-5.5",
            "12.01",
            Decimal("NaN"),
            Decimal("Infinity"),
        ],
    )
    def test_invalid_psh_values_rejected(self, bad_psh):
        with pytest.raises(ValueError):
            validate_psh_value(bad_psh)
        with pytest.raises(ValueError):
            classify_psh_zone(bad_psh)


@pytest.mark.django_db
class TestPhase20IranCitiesAndIntegration:
    def test_ensure_official_zones_has_distinct_representative_psh(self):
        zones = ensure_official_solar_zones(overwrite_existing=True)
        assert set(zones.keys()) == {"zone_1", "zone_2", "zone_3", "zone_4"}
        rep_values = [z.psh_value for z in zones.values()]
        assert len(set(rep_values)) == 4
        assert zones["zone_1"].color == "#2EC4B6"
        assert zones["zone_2"].color == "#3AB6FF"
        assert zones["zone_3"].color == "#FF006E"
        assert zones["zone_4"].color == "#FB5607"

    @pytest.mark.skipif(not os.path.exists(DEFAULT_EXCEL_PATH), reason="Official Iran-Cities - PSH.xlsx not present")
    def test_official_excel_import_and_zone_classification(self, api_client, engineer_user):
        stats = import_iran_cities(DEFAULT_EXCEL_PATH, auto_assign_preliminary_zones=True)
        assert stats["total_rows_scanned"] == 1123
        assert stats["rejected_count"] == 0
        assert stats["total_provinces"] == 31
        assert stats["total_cities"] == 1123
        assert stats["zones_assigned"] == 1123
        assert stats["zone_conflicts"] == []

        audit = sync_city_zones(apply=False)
        assert audit["total_provinces"] == 31
        assert audit["total_cities"] == 1123
        assert audit["already_consistent"] == 1123
        assert audit["unassigned_count"] == 0
        assert audit["conflicts_count"] == 0
        assert audit["unresolved_invalid_psh_count"] == 0
        assert audit["zone_distribution"]["zone_1"] == 164
        assert audit["zone_distribution"]["zone_2"] == 183
        assert audit["zone_distribution"]["zone_3"] == 511
        assert audit["zone_distribution"]["zone_4"] == 265

        # Idempotent re-import creates 0 duplicates
        stats2 = import_iran_cities(DEFAULT_EXCEL_PATH, auto_assign_preliminary_zones=True)
        assert stats2["cities_created"] == 0
        assert stats2["total_cities"] == 1123

        # Admin pagination exposes all 1,123 cities cleanly
        api_client.force_authenticate(user=engineer_user)
        admin_url = reverse("calculator:admin-cities-list-create")
        res_p1 = api_client.get(admin_url, {"page": 1, "page_size": 100})
        assert res_p1.status_code == status.HTTP_200_OK
        assert res_p1.data["count"] == 1123
        assert len(res_p1.data["results"]) == 100

        res_p12 = api_client.get(admin_url, {"page": 12, "page_size": 100})
        assert res_p12.status_code == status.HTTP_200_OK
        assert len(res_p12.data["results"]) == 23

        # Zone filtering works
        z3 = SolarZone.objects.get(code="zone_3")
        res_z3 = api_client.get(admin_url, {"zone": str(z3.id), "page_size": 10})
        assert res_z3.status_code == status.HTTP_200_OK
        assert res_z3.data["count"] == 511

    def test_conflict_preservation_and_unassigned_city_handling(self, api_client, engineer_user):
        zones = ensure_official_solar_zones(overwrite_existing=True)
        prov = Province.objects.create(name="تهران", name_en="Tehran", slug="tehran")
        unassigned = City.objects.create(province=prov, name="شهر بدون زون", psh=Decimal("5.50"), zone=None)
        conflicting = City.objects.create(
            province=prov,
            name="شهر متعارض",
            psh=Decimal("6.51"),  # Expects zone_4 (Khorshidi)
            zone=zones["zone_1"],
        )

        # Dry-run audit detects both without mutating
        dry_report = sync_city_zones(apply=False)
        assert dry_report["unassigned_count"] == 1
        assert dry_report["conflicts_count"] == 1
        assert dry_report["conflicts"][0]["existing_zone_code"] == "zone_1"
        assert dry_report["conflicts"][0]["expected_zone_code"] == "zone_4"

        # Apply without overwrite_conflicts assigns only unassigned, preserves conflict
        apply_safe = sync_city_zones(apply=True, overwrite_conflicts=False)
        assert apply_safe["assigned_count"] == 1
        assert apply_safe["conflicts_count"] == 1
        assert apply_safe["conflicts_resolved_count"] == 0

        unassigned.refresh_from_db()
        conflicting.refresh_from_db()
        assert unassigned.zone == zones["zone_2"]
        assert conflicting.zone == zones["zone_1"]

        # Apply with overwrite_conflicts=True resolves the conflict
        apply_fix = sync_city_zones(apply=True, overwrite_conflicts=True)
        assert apply_fix["conflicts_resolved_count"] == 1
        conflicting.refresh_from_db()
        assert conflicting.zone == zones["zone_4"]

        # Public API exposes localized zone fields
        pub_url = reverse("calculator:public-cities-list")
        res_pub = api_client.get(pub_url, {"province_id": str(prov.id)})
        assert res_pub.status_code == status.HTTP_200_OK
        assert res_pub.data["count"] == 2
        by_name = {c["name"]: c for c in res_pub.data["results"]}
        assert by_name["شهر بدون زون"]["zone_code"] == "zone_2"
        assert by_name["شهر بدون زون"]["zone_name"] == "شعله"
        assert by_name["شهر بدون زون"]["zone_name_en"] == "Flare"
        assert by_name["شهر بدون زون"]["zone_name_ar"] == "Flare"
        assert by_name["شهر بدون زون"]["zone_color"] == "#3AB6FF"

    def test_cross_phase_calculator_pdf_and_energy_card_use_city_psh(self):
        zones = ensure_official_solar_zones(overwrite_existing=True)
        prov = Province.objects.create(name="یزد", name_en="Yazd", slug="yazd")
        city = City.objects.create(
            province=prov,
            name="یزد",
            name_en="Yazd",
            psh=Decimal("6.50"),
            zone=zones["zone_3"],  # Taban (representative_psh=6.25, city.psh=6.50)
        )

        # PV sizing must use city.psh (6.50), NOT zone.psh_value (6.25)
        result = calculate_solar_system(
            appliances=[{"name": "Lamp", "power_w": 100, "quantity": 1, "usage_hours": 10}],
            psh=city.psh,
            autonomy_days=Decimal("1"),
            battery_type="lithium",
            panel_rated_power_w=Decimal("620"),
        )
        # E = 1000 Wh; P = 1000 / (6.50 * 0.76) = 1000 / 4.94 = 202.43 W
        assert result["solar"]["psh"] == Decimal("6.50")
        assert result["solar"]["required_panel_power_w"] == Decimal("202.43")

        pdf_bytes = generate_calculation_pdf(
            calc_data={
                "city": city.name,
                "appliances": [{"name": "لامپ", "power_w": 100, "quantity": 1, "usage_hours": 10, "daily_energy_wh": 1000}],
                "energy": {"total_energy_wh": 1000, "total_energy_kwh": 1.0},
                "solar": {
                    "psh": float(city.psh),
                    "required_panel_power_w": float(result["solar"]["required_panel_power_w"]),
                    "required_panel_power_kw": float(result["solar"]["required_panel_power_kw"]),
                    "panel_count": result["solar"]["panel_count"],
                    "panel_rated_power_w": 620,
                    "actual_array_capacity_w": float(result["solar"]["actual_array_capacity_w"]),
                    "actual_array_capacity_kw": float(result["solar"]["actual_array_capacity_kw"]),
                },
                "battery": {
                    "autonomy_days": 1,
                    "nominal_voltage_v": result["battery"]["nominal_voltage_v"],
                    "battery_type": "lithium",
                    "battery_capacity_ah": float(result["battery"]["battery_capacity_ah"]),
                    "battery_energy_wh": float(result["battery"]["battery_energy_wh"]),
                    "battery_energy_kwh": float(result["battery"]["battery_energy_kwh"]),
                },
            },
            lang="fa",
        )
        assert pdf_bytes.startswith(b"%PDF")

        card = EnergyCard(
            display_name="تست یزد",
            province=prov.name,
            city=city.name,
            psh=city.psh,
            daily_consumption_wh=Decimal("1000.00"),
            daily_consumption_kwh=Decimal("1.00"),
            actual_array_capacity_w=result["solar"]["actual_array_capacity_w"],
            actual_array_capacity_kw=result["solar"]["actual_array_capacity_kw"],
            panel_count=result["solar"]["panel_count"],
            panel_rated_power_w=Decimal("620.00"),
            battery_type="lithium",
            battery_capacity_ah=result["battery"]["battery_capacity_ah"],
            battery_energy_kwh=result["battery"]["battery_energy_kwh"],
            autonomy_days=Decimal("1.00"),
        )
        from django.utils import timezone
        card.calculated_at = timezone.now()
        for lang in ("fa", "en", "ar"):
            png_bytes = render_energy_card_png(card, lang=lang)
            assert png_bytes[:8] == b"\x89PNG\r\n\x1a\n"

    def test_import_iran_cities_command_dry_run_default_apply_idempotency_and_rollback(self, tmp_path, monkeypatch):
        from io import StringIO
        import openpyxl
        from django.core.management import call_command
        from django.core.management.base import CommandError
        from apps.calculator.models import Province

        xlsx_path = tmp_path / "test_cities.xlsx"
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "DB"
        ws.append(["State", "City", "latitude(φ)", "longitude(λ)", "^PSH", "^TEMP", "Optimum tilt"])
        ws.append(["تهران", "تهران", "35.6892", "51.3890", 5.80, 17.5, 31])
        ws.append(["یزد", "یزد", "31.8974", "54.3569", 6.50, 20.1, 29])
        # Duplicate row in Excel
        ws.append(["یزد", "یزد", "31.8974", "54.3569", 6.50, 20.1, 29])
        # Invalid PSH row
        ws.append(["فارس", "شیراز", "29.5918", "52.5837", -1.0, 18.0, 28])
        # Missing city row
        ws.append(["اصفهان", "", "32.6546", "51.6680", 6.10, 16.0, 30])
        wb.save(xlsx_path)

        # 1. Default (no flags) -> Dry Run, zero DB mutations
        out_default = StringIO()
        call_command("import_iran_cities", "--file", str(xlsx_path), "--assign-zones", "--json", stdout=out_default)
        report_default = json.loads(out_default.getvalue())
        assert report_default["dry_run"] is True
        assert report_default["applied"] is False
        assert report_default["cities_created"] == 2
        assert report_default["cities_unchanged"] == 0
        assert report_default["rejected_count"] == 2
        assert report_default["duplicate_count"] == 1
        assert City.objects.count() == 0
        assert Province.objects.count() == 0
        assert SolarZone.objects.count() == 0

        # 2. Explicit --dry-run -> zero DB mutations
        out_dry = StringIO()
        call_command("import_iran_cities", "--file", str(xlsx_path), "--assign-zones", "--dry-run", "--json", stdout=out_dry)
        report_dry = json.loads(out_dry.getvalue())
        assert report_dry["dry_run"] is True
        assert City.objects.count() == 0
        assert Province.objects.count() == 0

        # Mutually exclusive flags raise CommandError
        with pytest.raises(CommandError):
            call_command("import_iran_cities", "--file", str(xlsx_path), "--apply", "--dry-run")

        # 3. Explicit --apply -> persists valid rows
        out_apply = StringIO()
        call_command("import_iran_cities", "--file", str(xlsx_path), "--assign-zones", "--apply", "--json", stdout=out_apply)
        report_apply = json.loads(out_apply.getvalue())
        assert report_apply["dry_run"] is False
        assert report_apply["applied"] is True
        assert report_apply["cities_created"] == 2
        assert report_apply["cities_updated"] == 0
        assert report_apply["cities_unchanged"] == 0
        assert report_apply["rejected_count"] == 2
        assert report_apply["duplicate_count"] == 1
        assert City.objects.count() == 2
        assert Province.objects.count() == 2

        # Preserve custom name_en and test conflict detection when zone differs
        tehran = City.objects.get(name="تهران")
        tehran.name_en = "Tehran"
        tehran.zone = SolarZone.objects.get(code="zone_4")  # conflict with PSH 5.80 (zone_2)
        tehran.save()

        # 4 & 5. Re-run --apply -> idempotent, unchanged counted, conflict reported, zone & name_en preserved
        out_rerun = StringIO()
        call_command("import_iran_cities", "--file", str(xlsx_path), "--assign-zones", "--apply", "--json", stdout=out_rerun)
        report_rerun = json.loads(out_rerun.getvalue())
        assert report_rerun["cities_created"] == 0
        assert report_rerun["cities_updated"] == 0
        assert report_rerun["cities_unchanged"] == 2
        assert len(report_rerun["zone_conflicts"]) == 1
        assert report_rerun["zone_conflicts"][0]["city"] == "تهران"
        assert City.objects.count() == 2
        tehran.refresh_from_db()
        assert tehran.name_en == "Tehran"
        assert tehran.zone.code == "zone_4"

        # 6. Mid-transaction failure rolls back completely
        City.objects.all().delete()
        Province.objects.all().delete()
        SolarZone.objects.all().delete()

        orig_create = City.objects.create
        call_counter = {"n": 0}

        def failing_create(*args, **kwargs):
            call_counter["n"] += 1
            if call_counter["n"] == 2:
                raise RuntimeError("Simulated DB error mid-import")
            return orig_create(*args, **kwargs)

        monkeypatch.setattr(City.objects, "create", failing_create)
        with pytest.raises(RuntimeError, match="Simulated DB error mid-import"):
            import_iran_cities(str(xlsx_path), auto_assign_preliminary_zones=True, dry_run=False)

        assert City.objects.count() == 0
        assert Province.objects.count() == 0
        assert SolarZone.objects.count() == 0
