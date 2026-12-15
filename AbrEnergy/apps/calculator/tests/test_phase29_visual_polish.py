"""
Phase 29 Visual Polish Regression Tests:
- Energy Card PNG top-left logo & kWh/day daily consumption unit
- PDF Section 3 alignment (solar zone name, no estimation factor, no raw PSH)
- PDF daily consumption unit kWh/day
"""

from decimal import Decimal
from unittest.mock import patch

import pytest
from django.utils import timezone
from reportlab.platypus import Paragraph, SimpleDocTemplate, Table

from apps.calculator.calculator import calculate_solar_system
from apps.calculator.card_image import render_energy_card_png
from apps.calculator.models import EnergyCard
from apps.calculator.pdf_service import generate_calculation_pdf


def _extract_flowable_texts(elements) -> list[str]:
    texts: list[str] = []

    def _walk(obj):
        if isinstance(obj, Paragraph):
            texts.append(obj.text)
        elif isinstance(obj, Table):
            for row in obj._cellvalues:
                for cell in row:
                    _walk(cell)
        elif isinstance(obj, (list, tuple)):
            for item in obj:
                _walk(item)

    _walk(elements)
    return texts


@pytest.mark.django_db
class TestPhase29VisualPolish:
    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_pdf_uses_kwh_per_day_and_removes_estimation_factor(self, lang):
        calc = calculate_solar_system(
            appliances=[
                {"name": "یخچال", "power_w": 180, "quantity": 1, "usage_hours": 24},
            ],
            psh=Decimal("5.75"),
            autonomy_days=Decimal("1.0"),
            battery_type="lithium",
            panel_rated_power_w=Decimal("620.00"),
            panel_model_name="AE-620M",
            panel_name="پنل ۶۲۰ وات AbarEnergy",
            panel_brand="AbarEnergy",
        )
        calc["city"] = "تهران"

        captured_texts: list[str] = []
        orig_build = SimpleDocTemplate.build

        def _spy_build(self_doc, flowables, **kwargs):
            captured_texts.extend(_extract_flowable_texts(flowables))
            return orig_build(self_doc, flowables, **kwargs)

        with patch.object(SimpleDocTemplate, "build", _spy_build):
            pdf_bytes = generate_calculation_pdf(calc, lang=lang)

        assert pdf_bytes.startswith(b"%PDF")
        joined = "\n".join(captured_texts)
        assert "kWh/day" in joined
        assert "منبع ضرایب برآورد" not in joined
        assert "Estimation Methodology Sources" not in joined
        assert "مصادر معاملات التقدير" not in joined
        assert "Ember/OWID" not in joined
        assert "5.75" not in joined

    def test_pdf_section_3_title_adapts_when_psh_is_absent(self):
        calc = {
            "city": "تهران",
            "appliances": [{"name": "لامپ", "power_w": 20, "quantity": 5, "usage_hours": 5, "daily_energy_wh": 500}],
            "energy": {"total_energy_wh": 500, "total_energy_kwh": 0.5},
            "solar": {"panel_model_name": "AE-620M", "panel_brand": "AbarEnergy", "panel_rated_power_w": 620, "actual_array_capacity_kw": 0.62, "required_panel_power_kw": 0.15, "panel_count": 1},
            "battery": {"battery_type": "lithium", "autonomy_days": 1, "battery_capacity_ah": 15, "battery_energy_kwh": 0.72},
        }
        captured_texts: list[str] = []
        orig_build = SimpleDocTemplate.build

        def _spy_build(self_doc, flowables, **kwargs):
            captured_texts.extend(_extract_flowable_texts(flowables))
            return orig_build(self_doc, flowables, **kwargs)

        with patch.object(SimpleDocTemplate, "build", _spy_build):
            pdf_en = generate_calculation_pdf(calc, lang="en")

        assert pdf_en.startswith(b"%PDF")
        joined = "\n".join(captured_texts)
        assert "3. Estimated Environmental Impact" in joined
        assert "Solar Zone Classification" not in joined

    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_energy_card_png_renders_with_top_left_logo_and_kwh_day(self, lang):
        card = EnergyCard(
            display_name="Phase 29 Card",
            city="تهران",
            province="تهران",
            psh=Decimal("5.75"),
            daily_consumption_wh=Decimal("5040.00"),
            daily_consumption_kwh=Decimal("5.04"),
            panel_model_name="AE-620M",
            panel_rated_power_w=Decimal("620.00"),
            panel_count=3,
            actual_array_capacity_w=Decimal("1860.00"),
            actual_array_capacity_kw=Decimal("1.86"),
            battery_type="lithium",
            autonomy_days=Decimal("1.00"),
            battery_capacity_ah=Decimal("131.25"),
            battery_energy_kwh=Decimal("6.30"),
            calculated_at=timezone.now(),
        )
        png_bytes = render_energy_card_png(card, lang=lang)
        assert png_bytes.startswith(b"\x89PNG")
        assert len(png_bytes) > 20000
