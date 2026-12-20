from datetime import datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from reportlab.platypus import SimpleDocTemplate

from apps.calculator.card_image import render_energy_card_png
from apps.calculator.pdf_service import generate_calculation_pdf, isolate_and_shape_rtl


def _extract_texts(flowables):
    texts = []
    for item in flowables:
        if hasattr(item, "text"):
            texts.append(str(item.text))
        elif hasattr(item, "_cellvalues"):
            for row in item._cellvalues:
                for cell in row:
                    if hasattr(cell, "text"):
                        texts.append(str(cell.text))
                    elif hasattr(cell, "_cellvalues"):
                        texts.extend(_extract_texts([cell]))
    return texts


@pytest.mark.django_db
class TestPhase31PdfAndEnergyCard:
    @pytest.mark.parametrize(
        "lang,expected_brand_label",
        [
            ("fa", "برند پنل پیشنهادی"),
            ("en", "Recommended Panel Brand"),
            ("ar", "العلامة التجارية للوح المقترح"),
        ],
    )
    def test_table2_uses_brand_label_and_omits_620w(self, lang, expected_brand_label):
        calc = {
            "city": "تهران",
            "appliances": [{"name": "یخچال (48V DC)", "power_w": 150, "quantity": 1, "usage_hours": 12, "daily_energy_wh": 1800}],
            "energy": {"total_energy_wh": 1800, "total_energy_kwh": 1.8},
            "solar": {
                "required_panel_power_kw": 0.5,
                "actual_array_capacity_kw": 0.62,
                "actual_array_capacity_w": 620,
                "panel_model_name": "AE-620M",
                "panel_brand": "Trina Solar",
                "panel_rated_power_w": 620,
                "panel_count": 2,
                "psh": 5.1,
            },
            "battery": {"battery_type": "lithium", "battery_capacity_ah": 100, "battery_energy_kwh": 4.8},
            "inputs": {"psh": 5.1, "autonomy_days": 2, "battery_type": "lithium"},
        }
        captured = []
        orig_build = SimpleDocTemplate.build

        def _spy(self_doc, flowables, **kwargs):
            captured.extend(_extract_texts(flowables))
            return orig_build(self_doc, flowables, **kwargs)

        with patch.object(SimpleDocTemplate, "build", _spy):
            pdf_bytes = generate_calculation_pdf(calc, lang=lang)

        assert pdf_bytes.startswith(b"%PDF")
        joined = "\n".join(captured)
        assert "620 W" not in joined
        assert "AE-620M" not in joined
        assert "Trina Solar" in joined
        # Check shaped/raw label is present
        expected_shaped = isolate_and_shape_rtl(expected_brand_label) if lang in ("fa", "ar") else expected_brand_label
        assert expected_shaped in joined or expected_brand_label in joined

    def test_unconfigured_brand_handled_gracefully(self):
        calc = {
            "city": "تهران",
            "appliances": [{"name": "Lamp", "power_w": 20, "quantity": 2, "usage_hours": 5, "daily_energy_wh": 200}],
            "energy": {"total_energy_wh": 200, "total_energy_kwh": 0.2},
            "solar": {
                "required_panel_power_kw": 0.1,
                "actual_array_capacity_kw": 0.62,
                "panel_model_name": "AE-620M",
                "panel_brand": "",
                "panel_rated_power_w": 620,
                "panel_count": 1,
            },
            "battery": {"battery_type": "lithium", "battery_capacity_ah": 20, "battery_energy_kwh": 0.96},
            "inputs": {"autonomy_days": 1, "battery_type": "lithium"},
        }
        captured = []
        orig_build = SimpleDocTemplate.build

        def _spy(self_doc, flowables, **kwargs):
            captured.extend(_extract_texts(flowables))
            return orig_build(self_doc, flowables, **kwargs)

        with patch.object(SimpleDocTemplate, "build", _spy):
            pdf_bytes = generate_calculation_pdf(calc, lang="en")

        assert pdf_bytes.startswith(b"%PDF")
        joined = "\n".join(captured)
        assert "Not specified" in joined

    def test_rtl_mixed_bidi_isolation_preserves_units_and_parens(self):
        out1 = isolate_and_shape_rtl("لیتیوم • 9.6 kWh", base_dir="R")
        assert "9.6 kWh" in out1

        out2 = isolate_and_shape_rtl("مصرف روزانه (1,800 Wh/d)", base_dir="R")
        assert "(1,800 Wh/d)" in out2

        out3 = isolate_and_shape_rtl("فارسی همراه با عدد 48 و واحد V", base_dir="R")
        assert "48" in out3 and "V" in out3

    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_energy_card_png_mixed_rtl_ltr(self, lang):
        card = SimpleNamespace(
            display_name="فارسی همراه با عدد 48 و واحد V",
            city="تهران",
            province="تهران",
            panel_count=4,
            panel_model_name="AE-620M",
            panel_rated_power_w=620,
            actual_array_capacity_w=2480,
            actual_array_capacity_kw=2.48,
            battery_type="lithium",
            battery_capacity_ah=200,
            battery_energy_kwh=9.6,
            daily_consumption_wh=3600,
            daily_consumption_kwh=3.6,
            psh=Decimal("5.1"),
            calculated_at=datetime.now(timezone.utc),
            calculation=None,
        )
        png_bytes = render_energy_card_png(card, lang=lang)
        assert png_bytes.startswith(b"\x89PNG")
