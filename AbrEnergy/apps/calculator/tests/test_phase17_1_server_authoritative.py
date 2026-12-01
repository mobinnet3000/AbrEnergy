import uuid
from decimal import Decimal
from unittest.mock import patch
import pytest
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import ApplianceCategory, Appliance, ApplianceVariant, CalculationHistory, SolarPanel
from apps.calculator.pdf_service import generate_calculation_pdf
from apps.calculator.services import MAX_APPLIANCE_QUANTITY


@pytest.mark.django_db
class TestPhase171ServerAuthoritativeValidation:
    def setup_method(self):
        self.client = APIClient()
        self.calc_url = "/api/v1/calculator/calculate/"
        self.pdf_url = "/api/v1/calculator/pdf/"

        self.cat = ApplianceCategory.objects.create(
            name="روشنایی",
            name_en="Lighting",
            slug="lighting-p171",
            display_order=1,
            is_active=True,
        )
        self.appliance = Appliance.objects.create(
            category=self.cat,
            name="لامپ روشنایی",
            name_en="Lighting Bulb",
            default_power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            min_daily_hours=Decimal("2.00"),
            max_daily_hours=Decimal("14.00"),
            default_quantity=4,
            is_active=True,
        )
        self.variant_15w = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ ۱۵ وات",
            model_identifier="15W",
            power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            min_daily_hours=Decimal("2.00"),
            max_daily_hours=Decimal("12.00"),
            default_quantity=4,
            is_active=True,
        )
        self.variant_60w = ApplianceVariant.objects.create(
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
            name="لامپ غیرفعال ۵۰۰ وات",
            model_identifier="500W-OLD",
            power_w=Decimal("500.00"),
            default_daily_hours=Decimal("4.00"),
            is_active=False,
        )

        # Second appliance with its own variant (for cross-appliance ownership check)
        self.other_appliance = Appliance.objects.create(
            category=self.cat,
            name="یخچال",
            name_en="Fridge",
            default_power_w=Decimal("180.00"),
            default_daily_hours=Decimal("24.00"),
            min_daily_hours=Decimal("12.00"),
            max_daily_hours=Decimal("24.00"),
            is_active=True,
        )
        self.other_variant = ApplianceVariant.objects.create(
            appliance=self.other_appliance,
            name="کمبو ۱۸ فوت",
            power_w=Decimal("180.00"),
            default_daily_hours=Decimal("24.00"),
            min_daily_hours=Decimal("12.00"),
            max_daily_hours=Decimal("24.00"),
            is_active=True,
        )

        # Inactive appliance
        self.inactive_appliance = Appliance.objects.create(
            category=self.cat,
            name="دستگاه غیرفعال",
            default_power_w=Decimal("300.00"),
            default_daily_hours=Decimal("4.00"),
            is_active=False,
        )

        # Appliance without variants
        self.no_variant_appliance = Appliance.objects.create(
            category=self.cat,
            name="مایکروویو",
            name_en="Microwave",
            default_power_w=Decimal("1200.00"),
            default_daily_hours=Decimal("0.50"),
            min_daily_hours=Decimal("0.20"),
            max_daily_hours=Decimal("4.00"),
            is_active=True,
        )

        self.panel = SolarPanel.objects.create(
            name="پنل ۶۲۰ وات AbarEnergy",
            model_name="AE-620M",
            brand="AbarEnergy",
            rated_power_w=Decimal("620.00"),
            is_active=True,
            is_default=True,
        )

    def _base_payload(self, appliances):
        return {
            "appliances": appliances,
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
            "panel_id": str(self.panel.id),
        }

    def test_01_valid_appliance_and_variant_calculate_successfully(self):
        # 4 * 15W * 6h = 360 Wh
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_15w.id),
                "quantity": 4,
                "usage_hours": 6,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.data["energy"]["total_energy_wh"] == Decimal("360.00")
        item = res.data["energy"]["appliances"][0]
        assert item["power_w"] == Decimal("15.00")
        assert item["energy_wh"] == Decimal("360.00")
        assert item["appliance_id"] == str(self.appliance.id)
        assert item["variant_id"] == str(self.variant_15w.id)
        # P = 360 / (5.0 * 0.76) = 94.74 W
        assert res.data["solar"]["required_panel_power_w"] == Decimal("94.74")
        # B = (1.25 * 360 * 1) / 48 = 9.38 Ah
        assert res.data["battery"]["battery_capacity_ah"] == Decimal("9.38")

    def test_02_backend_uses_database_wattage_not_client_wattage(self):
        # Switch variant from 15W to 60W: 2 * 60W * 5h = 600 Wh
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_60w.id),
                "quantity": 2,
                "usage_hours": 5,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.data["energy"]["appliances"][0]["power_w"] == Decimal("60.00")
        assert res.data["energy"]["total_energy_wh"] == Decimal("600.00")

    def test_03_forged_power_w_cannot_manipulate_calculated_energy(self):
        forged_payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_15w.id),
                "power_w": 99999,
                "quantity": 2,
                "usage_hours": 5,
            }
        ])
        res = self.client.post(self.calc_url, forged_payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        # Also verify PDF endpoint rejects forged power_w identically
        res_pdf = self.client.post(self.pdf_url, forged_payload, format="json")
        assert res_pdf.status_code == status.HTTP_400_BAD_REQUEST

    def test_04_unknown_appliance_id_rejected(self):
        payload = self._base_payload([
            {
                "appliance_id": str(uuid.uuid4()),
                "variant_id": None,
                "quantity": 1,
                "usage_hours": 5,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_05_unknown_variant_id_rejected(self):
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(uuid.uuid4()),
                "quantity": 1,
                "usage_hours": 5,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_06_variant_belonging_to_another_appliance_rejected(self):
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.other_variant.id),
                "quantity": 1,
                "usage_hours": 5,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_07_inactive_appliance_rejected(self):
        payload = self._base_payload([
            {
                "appliance_id": str(self.inactive_appliance.id),
                "variant_id": None,
                "quantity": 1,
                "usage_hours": 4,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_08_inactive_variant_rejected(self):
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.inactive_variant.id),
                "quantity": 1,
                "usage_hours": 4,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_09_usage_hours_below_permitted_minimum_rejected(self):
        # variant_15w has min_daily_hours = 2.00
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_15w.id),
                "quantity": 1,
                "usage_hours": 1.0,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_10_usage_hours_above_permitted_maximum_rejected(self):
        # variant_15w has max_daily_hours = 12.00
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_15w.id),
                "quantity": 1,
                "usage_hours": 15.0,
            }
        ])
        res = self.client.post(self.calc_url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_11_invalid_quantity_rejected(self):
        for bad_qty in [0, -2, MAX_APPLIANCE_QUANTITY + 1]:
            payload = self._base_payload([
                {
                    "appliance_id": str(self.appliance.id),
                    "variant_id": str(self.variant_15w.id),
                    "quantity": bad_qty,
                    "usage_hours": 5,
                }
            ])
            res = self.client.post(self.calc_url, payload, format="json")
            assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_12_appliance_without_variants_valid_contract_and_missing_variant_when_required_rejected(self):
        # Appliance without variants accepts variant_id=None: 1 * 1200W * 0.5h = 600 Wh
        payload_ok = self._base_payload([
            {
                "appliance_id": str(self.no_variant_appliance.id),
                "variant_id": None,
                "quantity": 1,
                "usage_hours": 0.5,
            }
        ])
        res_ok = self.client.post(self.calc_url, payload_ok, format="json")
        assert res_ok.status_code == status.HTTP_200_OK
        assert res_ok.data["energy"]["appliances"][0]["power_w"] == Decimal("1200.00")
        assert res_ok.data["energy"]["total_energy_wh"] == Decimal("600.00")

        # Appliance WITH active variants rejects variant_id=None
        payload_missing_var = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": None,
                "quantity": 1,
                "usage_hours": 5,
            }
        ])
        res_err = self.client.post(self.calc_url, payload_missing_var, format="json")
        assert res_err.status_code == status.HTTP_400_BAD_REQUEST

    def test_15_pdf_and_calculate_use_identical_server_resolved_data(self):
        payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_60w.id),
                "quantity": 3,
                "usage_hours": 4,
            },
            {
                "appliance_id": str(self.no_variant_appliance.id),
                "variant_id": None,
                "quantity": 1,
                "usage_hours": 1,
            },
        ])
        # Expected: (3 * 60 * 4) + (1 * 1200 * 1) = 720 + 1200 = 1920 Wh
        calc_res = self.client.post(self.calc_url, payload, format="json")
        assert calc_res.status_code == status.HTTP_200_OK
        assert calc_res.data["energy"]["total_energy_wh"] == Decimal("1920.00")

        pdf_res = self.client.post(self.pdf_url, payload, format="json")
        assert pdf_res.status_code == status.HTTP_200_OK
        assert pdf_res["Content-Type"] == "application/pdf"
        assert pdf_res.content.startswith(b"%PDF")

        # Invalid variant in PDF must also fail with 400 (same validation)
        bad_pdf_payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.inactive_variant.id),
                "quantity": 1,
                "usage_hours": 4,
            }
        ])
        bad_pdf_res = self.client.post(self.pdf_url, bad_pdf_payload, format="json")
        assert bad_pdf_res.status_code == status.HTTP_400_BAD_REQUEST

    def test_16_catalog_appliance_omitting_appliance_id_rejected(self):
        # Omitting appliance_id without is_custom=True must fail (no silent legacy fallback)
        payload = self._base_payload([
            {
                "name": "لامپ روشنایی",
                "power_w": 9999,
                "quantity": 2,
                "usage_hours": 5,
            }
        ])
        res_calc = self.client.post(self.calc_url, payload, format="json")
        assert res_calc.status_code == status.HTTP_400_BAD_REQUEST
        res_pdf = self.client.post(self.pdf_url, payload, format="json")
        assert res_pdf.status_code == status.HTTP_400_BAD_REQUEST

        # Explicit is_custom=False with omitted appliance_id must also fail
        payload_explicit_false = self._base_payload([
            {
                "is_custom": False,
                "name": "لامپ روشنایی",
                "power_w": 9999,
                "quantity": 2,
                "usage_hours": 5,
            }
        ])
        assert self.client.post(self.calc_url, payload_explicit_false, format="json").status_code == status.HTTP_400_BAD_REQUEST
        assert self.client.post(self.pdf_url, payload_explicit_false, format="json").status_code == status.HTTP_400_BAD_REQUEST

    def test_17_catalog_appliance_attempting_legacy_power_w_fallback_rejected(self):
        # Attempting to set is_custom=True alongside appliance_id or variant_id must be rejected
        mixed_item_payload = self._base_payload([
            {
                "is_custom": True,
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_15w.id),
                "name": "دستکاری کاتالوگ",
                "power_w": 9999,
                "quantity": 1,
                "usage_hours": 5,
            }
        ])
        assert self.client.post(self.calc_url, mixed_item_payload, format="json").status_code == status.HTTP_400_BAD_REQUEST
        assert self.client.post(self.pdf_url, mixed_item_payload, format="json").status_code == status.HTTP_400_BAD_REQUEST

        # Providing variant_id without appliance_id (even with power_w) must be rejected
        orphan_variant_payload = self._base_payload([
            {
                "variant_id": str(self.variant_15w.id),
                "power_w": 500,
                "quantity": 1,
                "usage_hours": 5,
            }
        ])
        assert self.client.post(self.calc_url, orphan_variant_payload, format="json").status_code == status.HTTP_400_BAD_REQUEST

    def test_18_custom_appliance_valid_and_invalid_behavior(self):
        # Valid custom appliance: 1 * 250W * 4h = 1000 Wh
        valid_payload = self._base_payload([
            {
                "is_custom": True,
                "name": "پمپ آکواریوم اختصاصی",
                "power_w": 250,
                "quantity": 1,
                "usage_hours": 4,
            }
        ])
        res = self.client.post(self.calc_url, valid_payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.data["energy"]["total_energy_wh"] == Decimal("1000.00")
        item = res.data["energy"]["appliances"][0]
        assert item["is_custom"] is True
        assert item["name"] == "پمپ آکواریوم اختصاصی"
        assert item["power_w"] == Decimal("250.00")
        assert "appliance_id" not in item

        # Invalid custom payloads: missing name, blank name, missing power_w, zero power_w, hours > 24
        invalid_items = [
            {"is_custom": True, "power_w": 100, "quantity": 1, "usage_hours": 4},
            {"is_custom": True, "name": "   ", "power_w": 100, "quantity": 1, "usage_hours": 4},
            {"is_custom": True, "name": "بار بدون توان", "quantity": 1, "usage_hours": 4},
            {"is_custom": True, "name": "بار توان صفر", "power_w": 0, "quantity": 1, "usage_hours": 4},
            {"is_custom": True, "name": "بار ساعت نامعتبر", "power_w": 100, "quantity": 1, "usage_hours": 25},
        ]
        for bad_item in invalid_items:
            bad_payload = self._base_payload([bad_item])
            assert self.client.post(self.calc_url, bad_payload, format="json").status_code == status.HTTP_400_BAD_REQUEST
            assert self.client.post(self.pdf_url, bad_payload, format="json").status_code == status.HTTP_400_BAD_REQUEST

    def test_19_mixed_catalog_and_custom_payload_and_pdf_parity(self):
        # Catalog: 2 * 60W * 5h = 600 Wh; Custom: 1 * 400W * 3h = 1200 Wh; Total = 1800 Wh
        mixed_payload = self._base_payload([
            {
                "appliance_id": str(self.appliance.id),
                "variant_id": str(self.variant_60w.id),
                "quantity": 2,
                "usage_hours": 5,
            },
            {
                "is_custom": True,
                "name": "دستگاه اکسیژن‌ساز",
                "power_w": 400,
                "quantity": 1,
                "usage_hours": 3,
            },
        ])
        calc_res = self.client.post(self.calc_url, mixed_payload, format="json")
        assert calc_res.status_code == status.HTTP_200_OK
        assert calc_res.data["energy"]["total_energy_wh"] == Decimal("1800.00")
        assert calc_res.data["energy"]["appliances"][0]["is_custom"] is False
        assert calc_res.data["energy"]["appliances"][0]["appliance_id"] == str(self.appliance.id)
        assert calc_res.data["energy"]["appliances"][1]["is_custom"] is True
        assert "appliance_id" not in calc_res.data["energy"]["appliances"][1]

        # PDF parity for mixed catalog + custom payload
        pdf_res = self.client.post(self.pdf_url, mixed_payload, format="json")
        assert pdf_res.status_code == status.HTTP_200_OK
        assert pdf_res["Content-Type"] == "application/pdf"
        assert pdf_res.content.startswith(b"%PDF")

    def test_20_quantity_limit_boundaries(self):
        # Boundary 1 (min), MAX_APPLIANCE_QUANTITY (max allowed), MAX_APPLIANCE_QUANTITY + 1 (rejected)
        for qty, expected_status in [
            (1, status.HTTP_200_OK),
            (MAX_APPLIANCE_QUANTITY, status.HTTP_200_OK),
            (MAX_APPLIANCE_QUANTITY + 1, status.HTTP_400_BAD_REQUEST),
        ]:
            catalog_payload = self._base_payload([
                {
                    "appliance_id": str(self.appliance.id),
                    "variant_id": str(self.variant_15w.id),
                    "quantity": qty,
                    "usage_hours": 5,
                }
            ])
            assert self.client.post(self.calc_url, catalog_payload, format="json").status_code == expected_status
            assert self.client.post(self.pdf_url, catalog_payload, format="json").status_code == expected_status

            custom_payload = self._base_payload([
                {
                    "is_custom": True,
                    "name": "بار مرزی",
                    "power_w": 100,
                    "quantity": qty,
                    "usage_hours": 5,
                }
            ])
            assert self.client.post(self.calc_url, custom_payload, format="json").status_code == expected_status
            assert self.client.post(self.pdf_url, custom_payload, format="json").status_code == expected_status


@pytest.mark.django_db
class TestPhase1712PdfTrustBoundary:
    def setup_method(self):
        self.client = APIClient()
        self.calc_url = "/api/v1/calculator/calculate/"
        self.pdf_url = "/api/v1/calculator/pdf/"

        self.cat = ApplianceCategory.objects.create(
            name="روشنایی",
            name_en="Lighting",
            slug="lighting-p1712",
            display_order=1,
            is_active=True,
        )
        self.appliance = Appliance.objects.create(
            category=self.cat,
            name="لامپ روشنایی",
            name_en="Lighting Bulb",
            default_power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            min_daily_hours=Decimal("2.00"),
            max_daily_hours=Decimal("14.00"),
            default_quantity=4,
            is_active=True,
        )
        self.variant_15w = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ ۱۵ وات",
            model_identifier="15W",
            power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            min_daily_hours=Decimal("2.00"),
            max_daily_hours=Decimal("12.00"),
            default_quantity=4,
            is_active=True,
        )
        self.panel = SolarPanel.objects.create(
            name="پنل ۶۲۰ وات AbarEnergy",
            model_name="AE-620M",
            brand="AbarEnergy",
            rated_power_w=Decimal("620.00"),
            is_active=True,
            is_default=True,
        )

    def _forged_precomputed_payload(self):
        return {
            "energy": {
                "total_energy_wh": 999999,
                "total_energy_kwh": 999.999,
                "appliances": [
                    {
                        "name": "دستگاه جعلی",
                        "power_w": 999999,
                        "quantity": 1,
                        "usage_hours": 1,
                        "energy_wh": 999999,
                    }
                ],
            },
            "solar": {
                "required_panel_power_w": 1,
                "required_panel_power_kw": 0.001,
                "panel_count": 1,
                "psh": 5.0,
                "coefficient": 0.76,
            },
            "battery": {
                "battery_type": "lithium",
                "nominal_voltage_v": 48,
                "autonomy_days": 1,
                "battery_capacity_ah": 1,
                "battery_energy_kwh": 0.048,
                "coefficient": 1.25,
            },
            "city": "تهران",
        }

    def test_21_arbitrary_precomputed_energy_solar_battery_rejected(self):
        payload = self._forged_precomputed_payload()
        with patch(
            "apps.calculator.api.v1.views.calculator.generate_calculation_pdf",
            wraps=generate_calculation_pdf,
        ) as mock_pdf:
            res = self.client.post(self.pdf_url, payload, format="json")
            assert res.status_code == status.HTTP_400_BAD_REQUEST
            assert "error" in res.data
            mock_pdf.assert_not_called()

    def test_22_arbitrary_solar_or_battery_cannot_bypass_sizing(self):
        # Even if client sends appliances + forged solar/battery objects,
        # server must compute solar and battery from authoritative formulas, ignoring forged objects.
        payload = {
            "appliances": [
                {
                    "appliance_id": str(self.appliance.id),
                    "variant_id": str(self.variant_15w.id),
                    "quantity": 2,
                    "usage_hours": 5,
                }
            ],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
            "energy": {"total_energy_wh": 999999},
            "solar": {"required_panel_power_w": 1, "panel_count": 999},
            "battery": {"battery_capacity_ah": 1, "nominal_voltage_v": 999},
        }
        calc_res = self.client.post(self.calc_url, payload, format="json")
        assert calc_res.status_code == status.HTTP_200_OK
        assert calc_res.data["energy"]["total_energy_wh"] == Decimal("150.00")

        with patch(
            "apps.calculator.api.v1.views.calculator.generate_calculation_pdf",
            wraps=generate_calculation_pdf,
        ) as mock_pdf:
            pdf_res = self.client.post(self.pdf_url, payload, format="json")
            assert pdf_res.status_code == status.HTTP_200_OK
            assert pdf_res["Content-Type"] == "application/pdf"
            assert pdf_res.content.startswith(b"%PDF")
            assert b"%%EOF" in pdf_res.content

            mock_pdf.assert_called_once()
            rendered_data = mock_pdf.call_args[0][0]
            assert rendered_data["energy"]["total_energy_wh"] == calc_res.data["energy"]["total_energy_wh"]
            assert rendered_data["solar"]["required_panel_power_w"] == calc_res.data["solar"]["required_panel_power_w"]
            assert rendered_data["solar"]["panel_count"] == calc_res.data["solar"]["panel_count"]
            assert rendered_data["battery"]["battery_capacity_ah"] == calc_res.data["battery"]["battery_capacity_ah"]
            assert rendered_data["battery"]["nominal_voltage_v"] == 48

    def test_23_missing_required_inputs_rejected_for_pdf(self):
        invalid_payloads = [
            {},
            {"city": "تهران"},
            {"appliances": [{"appliance_id": str(self.appliance.id), "variant_id": str(self.variant_15w.id), "quantity": 1, "usage_hours": 4}]},
            {"appliances": [{"appliance_id": str(self.appliance.id), "variant_id": str(self.variant_15w.id), "quantity": 1, "usage_hours": 4}], "psh": 5.0},
            {"appliances": [{"appliance_id": str(self.appliance.id), "variant_id": str(self.variant_15w.id), "quantity": 1, "usage_hours": 4}], "psh": 5.0, "battery_type": "lithium"},
            {"psh": 5.0, "autonomy_days": 1.0, "battery_type": "lithium"},
            {"energy": {"total_energy_wh": 500}, "solar": {"required_panel_power_w": 100}},
        ]
        with patch(
            "apps.calculator.api.v1.views.calculator.generate_calculation_pdf",
            wraps=generate_calculation_pdf,
        ) as mock_pdf:
            for bad_payload in invalid_payloads:
                res = self.client.post(self.pdf_url, bad_payload, format="json")
                assert res.status_code == status.HTTP_400_BAD_REQUEST
            mock_pdf.assert_not_called()

    def test_24_history_id_pdf_uses_server_persisted_record(self):
        # Create server-persisted calculation via /calculate/ with save_history=True
        calc_payload = {
            "appliances": [
                {
                    "appliance_id": str(self.appliance.id),
                    "variant_id": str(self.variant_15w.id),
                    "quantity": 2,
                    "usage_hours": 5,
                }
            ],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
            "save_history": True,
        }
        calc_res = self.client.post(self.calc_url, calc_payload, format="json")
        assert calc_res.status_code == status.HTTP_200_OK
        history_id = calc_res.data["history_id"]
        assert history_id is not None

        with patch(
            "apps.calculator.api.v1.views.calculator.generate_calculation_pdf",
            wraps=generate_calculation_pdf,
        ) as mock_pdf:
            pdf_res = self.client.post(self.pdf_url, {"history_id": history_id}, format="json")
            assert pdf_res.status_code == status.HTTP_200_OK
            assert pdf_res["Content-Type"] == "application/pdf"
            assert pdf_res.content.startswith(b"%PDF")
            assert b"%%EOF" in pdf_res.content
            mock_pdf.assert_called_once()
            rendered = mock_pdf.call_args[0][0]
            assert Decimal(str(rendered["energy"]["total_energy_wh"])) == Decimal("150.00")

        # Unknown and malformed history_id must return 404
        assert self.client.post(self.pdf_url, {"history_id": str(uuid.uuid4())}, format="json").status_code == status.HTTP_404_NOT_FOUND
        assert self.client.post(self.pdf_url, {"history_id": "not-a-uuid"}, format="json").status_code == status.HTTP_404_NOT_FOUND

    def test_25_catalog_custom_and_mixed_pdf_parity_and_content(self):
        # Mixed catalog (2 * 15W * 5h = 150 Wh) + custom (1 * 200W * 4h = 800 Wh) => 950 Wh
        mixed_payload = {
            "appliances": [
                {
                    "appliance_id": str(self.appliance.id),
                    "variant_id": str(self.variant_15w.id),
                    "quantity": 2,
                    "usage_hours": 5,
                },
                {
                    "is_custom": True,
                    "name": "پمپ آکواریوم",
                    "power_w": 200,
                    "quantity": 1,
                    "usage_hours": 4,
                },
            ],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }
        calc_res = self.client.post(self.calc_url, mixed_payload, format="json")
        assert calc_res.status_code == status.HTTP_200_OK
        assert calc_res.data["energy"]["total_energy_wh"] == Decimal("950.00")

        with patch(
            "apps.calculator.api.v1.views.calculator.generate_calculation_pdf",
            wraps=generate_calculation_pdf,
        ) as mock_pdf:
            pdf_res = self.client.post(self.pdf_url, mixed_payload, format="json")
            assert pdf_res.status_code == status.HTTP_200_OK
            assert pdf_res["Content-Type"] == "application/pdf"
            assert pdf_res.content.startswith(b"%PDF")
            assert b"%%EOF" in pdf_res.content
            mock_pdf.assert_called_once()
            rendered = mock_pdf.call_args[0][0]
            assert rendered["energy"]["total_energy_wh"] == Decimal("950.00")
            assert rendered["energy"]["appliances"][0]["is_custom"] is False
            assert rendered["energy"]["appliances"][0]["power_w"] == Decimal("15.00")
            assert rendered["energy"]["appliances"][1]["is_custom"] is True
            assert rendered["energy"]["appliances"][1]["power_w"] == Decimal("200.00")

        # Catalog item with client-supplied power_w must still be rejected on PDF
        forged_catalog = {
            "appliances": [
                {
                    "appliance_id": str(self.appliance.id),
                    "variant_id": str(self.variant_15w.id),
                    "power_w": 99999,
                    "quantity": 1,
                    "usage_hours": 5,
                }
            ],
            "psh": 5.0,
            "autonomy_days": 1.0,
            "battery_type": "lithium",
        }
        assert self.client.post(self.pdf_url, forged_catalog, format="json").status_code == status.HTTP_400_BAD_REQUEST
