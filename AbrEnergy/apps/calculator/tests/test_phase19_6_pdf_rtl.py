"""
Phase 19.6 — PDF RTL Rendering & Arabic Table Layout Regression Tests.
"""

from decimal import Decimal
import pytest
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph

from apps.calculator.calculator import calculate_solar_system
from apps.calculator.pdf_service import (
    _PDF_STRINGS,
    _format_text,
    _shape_rtl_html,
    PERSIAN_FONT_NAME,
    fa,
    generate_calculation_pdf,
    get_pdf_font_status,
)


def _sample_calc_data():
    res = calculate_solar_system(
        appliances=[
            {"name": "یخچال و فریزر (Fridge & Freezer)", "power_w": 180, "quantity": 1, "usage_hours": 24},
            {"name": "روشنایی LED <Indoor>", "power_w": 20, "quantity": 8, "usage_hours": 6},
        ],
        psh=Decimal("5.0"),
        autonomy_days=Decimal("1.0"),
        battery_type="lithium",
        panel_rated_power_w=Decimal("620.00"),
        panel_model_name="AE-620M",
        panel_name="پنل مونوکریستال ۶۲۰ وات AbarEnergy",
        panel_brand="AbarEnergy",
    )
    res["city"] = "تهران"
    return res


class TestPhase196RTLMultilineNotices:
    def test_empty_and_single_line_notices(self):
        assert _shape_rtl_html("", PERSIAN_FONT_NAME, 7.5, max_width=505) == ""
        assert fa("") == ""
        single = _shape_rtl_html("یادداشت مهندسی", PERSIAN_FONT_NAME, 7.5, max_width=505)
        assert "<br/>" not in single
        assert len(single) > 0

    def test_persian_multiline_notice_preserves_line_order_and_bullets(self):
        raw = _PDF_STRINGS["fa"]["notice_html"].format(pp="620")
        shaped = _shape_rtl_html(raw, PERSIAN_FONT_NAME, 7.5, max_width=505, is_html=True)
        lines = shaped.split("<br/>")
        assert len(lines) >= 6
        assert lines[0].startswith("<b>") and lines[0].endswith("</b>")
        # Each bullet line in RTL visual order has the bullet '•' at the RIGHT end
        for bullet_line in lines[1:]:
            if "•" in bullet_line:
                assert bullet_line.rstrip().endswith("•")

    def test_arabic_multiline_notice_preserves_line_order_and_bullets(self):
        raw = _PDF_STRINGS["ar"]["notice_html"].format(pp="620")
        shaped = _shape_rtl_html(raw, PERSIAN_FONT_NAME, 7.5, max_width=505, is_html=True)
        lines = shaped.split("<br/>")
        assert len(lines) >= 6
        assert lines[0].startswith("<b>") and lines[0].endswith("</b>")
        for bullet_line in lines[1:]:
            if "•" in bullet_line:
                assert bullet_line.rstrip().endswith("•")

    def test_long_rtl_line_wraps_in_logical_top_to_bottom_order(self):
        # First word: شروع، last word: پایان. When wrapped into >= 2 lines,
        # line 0 must contain the shaped start of the sentence and the last line must contain the end.
        text = "شروع متن بسیار طولانی مهندسی برای بررسی شکستن صحیح خطوط راست به چپ در گزارش و پایان"
        shaped = _shape_rtl_html(text, PERSIAN_FONT_NAME, 8.5, max_width=140, is_html=False)
        lines = shaped.split("<br/>")
        assert len(lines) >= 2
        start_word_shaped = fa("شروع")
        end_word_shaped = fa("پایان")
        assert start_word_shaped in lines[0]
        assert end_word_shaped in lines[-1]

    def test_mixed_persian_english_and_arabic_numeric_content(self):
        mixed_fa = "تعداد پنل با رابطه Panel Count = ceil(P / Panel Rated Power) محاسبه شد."
        shaped_fa = _shape_rtl_html(mixed_fa, PERSIAN_FONT_NAME, 8.5, max_width=220, is_html=False)
        assert "Panel" in shaped_fa
        assert "ceil(P" in shaped_fa or "ceil(" in shaped_fa

        mixed_ar = "الجهد الاسمي لبنك البطاريات هو 48 فولت لليثيوم و 12 فولت للرصاص."
        shaped_ar = _shape_rtl_html(mixed_ar, PERSIAN_FONT_NAME, 8.5, max_width=220, is_html=False)
        assert "48" in shaped_ar
        assert "12" in shaped_ar

    def test_multiple_explicit_line_breaks(self):
        text = "خط اول<br/>خط دوم<br/><br/>خط چهارم"
        shaped = _shape_rtl_html(text, PERSIAN_FONT_NAME, 8.5, max_width=505, is_html=True)
        lines = shaped.split("<br/>")
        assert len(lines) == 4
        assert lines[2] == ""

    def test_html_special_chars_escaped_safely_in_dynamic_text(self):
        escaped = _format_text("یخچال & فریزر <2025>", "fa", max_width=164, is_html=False)
        assert "&amp;" in escaped
        assert "&lt;" in escaped
        assert "&gt;" in escaped
        # Must not raise in ReportLab Paragraph
        styles = getSampleStyleSheet()
        p = Paragraph(escaped, styles["Normal"])
        p.wrap(164, 1000)


class TestPhase196ArabicTableLayout:
    @pytest.mark.parametrize("lang,badge_key", [("ar", "total_badge"), ("fa", "total_badge"), ("en", "total_badge")])
    def test_total_badge_fits_single_line_in_widened_column(self, lang, badge_key):
        styles = getSampleStyleSheet()
        style_c = ParagraphStyle(
            "BodyCenter",
            parent=styles["Normal"],
            fontName=PERSIAN_FONT_NAME,
            fontSize=8.5,
            leading=11.5,
            alignment=1,
        )
        # Widened col_idx is 50pt; default Table left+right padding is 12pt -> 38pt inner width
        badge_text = _format_text(_PDF_STRINGS[lang][badge_key], lang, max_width=36)
        p = Paragraph(badge_text, style_c)
        p.wrap(50 - 12, 1000)
        assert len(p.blPara.lines) == 1, f"{lang} badge wrapped into {len(p.blPara.lines)} lines"

    def test_narrow_and_normal_layout_wrapping(self):
        long_label = "ظرفیت واقعی آرایه پنل خورشیدی پیشنهادی سیستم مهندسی"
        narrow = _shape_rtl_html(long_label, PERSIAN_FONT_NAME, 8.5, max_width=110, is_html=False)
        normal = _shape_rtl_html(long_label, PERSIAN_FONT_NAME, 8.5, max_width=349, is_html=False)
        assert len(narrow.split("<br/>")) > len(normal.split("<br/>"))


class TestPhase196MultilingualPDFGeneration:
    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_generate_real_multilingual_pdf_and_single_page_layout(self, lang):
        st = get_pdf_font_status()
        assert "font_name" in st
        calc_data = _sample_calc_data()
        pdf_bytes = generate_calculation_pdf(calc_data, lang=lang)
        assert pdf_bytes.startswith(b"%PDF")
        assert b"Phase 16" not in pdf_bytes
        # Verify 2-page layout (/Count 2 in PDF Pages dictionary) for Phase 28 report + isometric section
        assert b"/Count 2" in pdf_bytes
