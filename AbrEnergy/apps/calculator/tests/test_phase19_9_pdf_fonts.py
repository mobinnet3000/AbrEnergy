"""
Phase 19.9 — Unified PDF Typography, Real Bold Support & Font Discovery Tests.
"""

from decimal import Decimal
import io
from pathlib import Path

from django.utils import timezone
import pytest
from PIL import Image
from reportlab.lib.fonts import tt2ps
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.platypus import Paragraph

from apps.calculator import pdf_service
from apps.calculator.calculator import calculate_solar_system
from apps.calculator.card_image import get_card_font_status, render_energy_card_png
from apps.calculator.models import EnergyCard


def _sample_calc_data(appliances=None, city="تهران", panel_name="پنل مونوکریستال ۶۲۰ وات AbarEnergy"):
    if appliances is None:
        appliances = [
            {"name": "یخچال و فریزر (Fridge & Freezer)", "power_w": 180, "quantity": 1, "usage_hours": 24},
            {"name": "روشنایی LED <Indoor>", "power_w": 20, "quantity": 8, "usage_hours": 6},
        ]
    res = calculate_solar_system(
        appliances=appliances,
        psh=Decimal("5.0"),
        autonomy_days=Decimal("1.0"),
        battery_type="lithium",
        panel_rated_power_w=Decimal("620.00"),
        panel_model_name="AE-620M",
        panel_name=panel_name,
        panel_brand="AbarEnergy",
    )
    res["city"] = city
    return res


@pytest.fixture(autouse=True)
def _restore_pdf_fonts():
    yield
    pdf_service._init_fonts(force=True)


class TestPhase199FontDiscovery:
    def test_bundled_vazirmatn_is_primary_over_tahoma(self):
        status = pdf_service.get_pdf_font_status()
        assert status["font_name"] == "Vazirmatn"
        assert status["bold_font_name"] == "Vazirmatn-Bold"
        assert status["has_real_bold"] is True
        assert status["supports_rtl_unicode"] is True
        assert status["font_path"].endswith("Vazirmatn-Regular.ttf")
        assert status["bold_font_path"].endswith("Vazirmatn-Bold.ttf")
        assert "tahoma" not in status["font_path"].lower()

    def test_font_assets_and_official_license_exist_together(self):
        fonts_dir = Path(pdf_service.__file__).resolve().parent / "fonts"
        assert (fonts_dir / "Vazirmatn-Regular.ttf").is_file()
        assert (fonts_dir / "Vazirmatn-Bold.ttf").is_file()
        ofl = fonts_dir / "OFL.txt"
        assert ofl.is_file()
        content = ofl.read_text(encoding="utf-8")
        assert "SIL OPEN FONT LICENSE Version 1.1" in content
        assert "Vazirmatn" in content

    def test_pdf_and_energy_card_use_consistent_font_discovery(self):
        pdf_status = pdf_service.get_pdf_font_status()
        card_status = get_card_font_status()
        assert card_status["regular_family"] == pdf_status["font_name"]
        assert card_status["regular_path"] == pdf_status["font_path"]
        assert card_status["bold_path"] == pdf_status["bold_font_path"]

    def test_dejavu_or_system_fallback_when_vazirmatn_unavailable(self, tmp_path):
        fake_missing = str(tmp_path / "missing-vazirmatn.ttf")
        # Use DejaVuSans if present on system, otherwise Windows Tahoma/Arial, or empty -> Helvetica
        candidates = [
            ("Vazirmatn", fake_missing, str(tmp_path / "missing-vazirmatn-bold.ttf")),
            *pdf_service.get_font_family_candidates()[2:],  # skip bundled Vazirmatn? filter below
        ]
        non_vazirmatn = [c for c in candidates if c[0] != "Vazirmatn"]
        pdf_service._init_fonts(force=True, candidates=non_vazirmatn)
        st = pdf_service.get_pdf_font_status()
        assert st["font_name"] != "Vazirmatn"

    def test_missing_all_fonts_falls_back_safely_with_diagnostic(self, tmp_path):
        missing_reg = str(tmp_path / "nope.ttf")
        pdf_service._init_fonts(force=True, candidates=[("CustomPDFFont", missing_reg, None)])
        st = pdf_service.get_pdf_font_status()
        assert st["font_name"] == "Helvetica"
        assert st["supports_rtl_unicode"] is False
        assert st["has_real_bold"] is False
        assert any("not found" in d.lower() or "helvetica" in d.lower() for d in st["diagnostics"])


class TestPhase199ReportLabRegistration:
    def test_regular_and_bold_fonts_registered_and_family_mapped(self):
        pdf_service._init_fonts(force=True)
        registered = pdfmetrics.getRegisteredFontNames()
        assert "Vazirmatn" in registered
        assert "Vazirmatn-Bold" in registered
        assert tt2ps("Vazirmatn", 0, 0) == "Vazirmatn"
        assert tt2ps("Vazirmatn", 1, 0) == "Vazirmatn-Bold"

    def test_bold_tag_resolves_to_actual_bold_font_face(self):
        pdf_service._init_fonts(force=True)
        styles = getSampleStyleSheet()
        style = ParagraphStyle("TestVazir", parent=styles["Normal"], fontName="Vazirmatn", fontSize=10)
        p = Paragraph("Regular <b>Bold</b>", style)
        p.wrap(300, 100)
        frag_fonts = [frag.fontName for line in p.blPara.lines for frag in line.words]
        assert "Vazirmatn" in frag_fonts
        assert "Vazirmatn-Bold" in frag_fonts

    def test_repeated_initialization_is_idempotent(self):
        pdf_service._init_fonts(force=True)
        pdf_service._init_fonts(force=False)
        pdf_service._init_fonts(force=True)
        st = pdf_service.get_pdf_font_status()
        assert st["font_name"] == "Vazirmatn"
        assert st["bold_font_name"] == "Vazirmatn-Bold"


class TestPhase199MultilingualAndBoldPDF:
    @pytest.mark.parametrize("lang", ["fa", "ar", "en"])
    def test_multilingual_pdf_embeds_vazirmatn_regular_and_bold(self, lang):
        pdf_bytes = pdf_service.generate_calculation_pdf(_sample_calc_data(), lang=lang)
        assert pdf_bytes.startswith(b"%PDF")
        assert b"Vazirmatn-Regular" in pdf_bytes
        assert b"Vazirmatn-Bold" in pdf_bytes

    def test_mixed_regular_and_bold_persian_arabic_preserves_bold_tags(self):
        fa_mixed = pdf_service._shape_rtl_html(
            "<b>فرمول مصوب کارفرما:</b> P = E / (PSH × 0.76)",
            pdf_service.PERSIAN_FONT_NAME,
            8.5,
            max_width=349,
            is_html=True,
        )
        assert "<b>" in fa_mixed and "</b>" in fa_mixed
        assert "P = E / (PSH" in fa_mixed

        ar_mixed = pdf_service._shape_rtl_html(
            "<b>المعادلة المعتمدة:</b> B(Ah) = (1.25 × E × D) / V",
            pdf_service.PERSIAN_FONT_NAME,
            8.5,
            max_width=349,
            is_html=True,
        )
        assert "<b>" in ar_mixed and "</b>" in ar_mixed
        assert "B(Ah)" in ar_mixed

        # Verify ReportLab Paragraph parses and uses both Regular and Bold faces
        styles = getSampleStyleSheet()
        style = ParagraphStyle("MixedTest", parent=styles["Normal"], fontName="Vazirmatn", fontSize=8.5)
        p = Paragraph(fa_mixed, style)
        p.wrap(349, 100)
        frag_fonts = {frag.fontName for line in p.blPara.lines for frag in line.words}
        assert "Vazirmatn" in frag_fonts
        assert "Vazirmatn-Bold" in frag_fonts

    def test_persian_arabic_english_numbers_currency_punctuation_wrapping(self):
        long_appliances = [
            {"name": "پمپ آب شناور ۳ فاز صنعتی (Submersible Pump 3-Phase) مدل XYZ-4000 با راندمان بالا", "power_w": 1500, "quantity": 2, "usage_hours": 5},
            {"name": "مكيف هواء سبليت (Split AC 24000 BTU) — السعر: $1,250 / تومان", "power_w": 2100, "quantity": 1, "usage_hours": 8},
        ]
        for lang in ("fa", "ar", "en"):
            data = _sample_calc_data(appliances=long_appliances)
            pdf_bytes = pdf_service.generate_calculation_pdf(data, lang=lang)
            assert pdf_bytes.startswith(b"%PDF")
            assert b"Vazirmatn-Regular" in pdf_bytes
            assert b"Vazirmatn-Bold" in pdf_bytes


class TestPhase199EnergyCardTypography:
    @pytest.mark.parametrize("lang", ["fa", "ar", "en"])
    def test_energy_card_renders_png_with_vazirmatn(self, lang):
        card = EnergyCard(
            display_name="مهندس جمالی" if lang == "fa" else ("المهندس جمالي" if lang == "ar" else "Eng. Jamali"),
            city="تهران" if lang == "fa" else ("الرياض" if lang == "ar" else "Tehran"),
            province="تهران" if lang == "fa" else ("الرياض" if lang == "ar" else "Tehran"),
            psh=Decimal("5.00"),
            daily_consumption_wh=Decimal("5280.00"),
            daily_consumption_kwh=Decimal("5.28"),
            panel_model_name="AE-620M",
            panel_rated_power_w=Decimal("620.00"),
            panel_count=3,
            actual_array_capacity_w=Decimal("1860.00"),
            actual_array_capacity_kw=Decimal("1.86"),
            battery_type="lithium",
            autonomy_days=Decimal("1.00"),
            battery_capacity_ah=Decimal("137.50"),
            battery_energy_kwh=Decimal("6.60"),
            unlocked_achievement_codes=["first_calc"],
            calculated_at=timezone.now(),
        )
        png_bytes = render_energy_card_png(card, lang=lang)
        assert png_bytes.startswith(b"\x89PNG")
        img = Image.open(io.BytesIO(png_bytes))
        assert img.size == (1200, 675)
