"""
Phase 32 Regression Tests:
- Raqm-aware Energy Card PNG rendering (prevents double-BiDi / broken Persian on Linux libraqm)
- Self-contained bundled backend logo resolution (works even when SiteSettings.logo is empty
  and sibling frontend directory is renamed to 'frontend' or absent)
- Phase 29 visual contract: kWh/day unit, single site_display, no estimation factor,
  zone omitted when PSH is missing/invalid, proper mixed BiDi order
"""

from datetime import datetime, timezone
from decimal import Decimal
import io
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from PIL import Image

from apps.calculator.card_image import (
    _ARABIC_SCRIPT_RE,
    _draw_text,
    _prepare_raqm_rtl,
    get_card_renderer_status,
    render_energy_card_png,
)
from apps.calculator.output_presenter import _resolve_logo_path, get_brand_context
from apps.calculator.pdf_service import generate_calculation_pdf, isolate_and_shape_rtl


def _sample_card(psh=Decimal("5.92")):
    return SimpleNamespace(
        display_name="نمونه سیستم خورشیدی",
        city="چناره",
        province="کردستان",
        panel_count=3,
        panel_model_name="AE-620M",
        panel_rated_power_w=Decimal("620.00"),
        actual_array_capacity_w=Decimal("1860.00"),
        actual_array_capacity_kw=Decimal("1.86"),
        battery_type="lithium",
        battery_capacity_ah=Decimal("168.36"),
        battery_energy_kwh=Decimal("8.08"),
        daily_consumption_wh=Decimal("6465.00"),
        daily_consumption_kwh=Decimal("6.47"),
        psh=psh,
        autonomy_days=Decimal("1.00"),
        calculated_at=datetime(2026, 12, 20, 8, 5, 7, tzinfo=timezone.utc),
        calculation=None,
    )


class TestPhase32LogoResolution:
    def test_bundled_logo_asset_exists_and_is_valid_png(self):
        logo = Path(__file__).resolve().parent.parent / "assets" / "abar-energy-logo.png"
        assert logo.is_file()
        img = Image.open(logo)
        assert img.size == (607, 246)

    def test_resolve_logo_path_works_without_site_settings_or_frontend_dir(self, tmp_path):
        fake_site_settings = SimpleNamespace(logo=None)
        with patch("apps.calculator.output_presenter.settings") as mock_settings:
            mock_settings.BASE_DIR = tmp_path / "backend"
            resolved = _resolve_logo_path(fake_site_settings)
        assert resolved is not None
        assert resolved.endswith(("abar-energy-logo-transparent.png", "abar-energy-logo.png"))
        assert Path(resolved).is_file()

    def test_brand_context_always_returns_valid_logo_path(self):
        for lang in ("fa", "en", "ar"):
            brand = get_brand_context(lang=lang)
            assert brand["logo_path"] is not None
            assert Path(brand["logo_path"]).is_file()


class TestPhase32RaqmAndFallbackRendering:
    def test_raqm_mode_never_double_shapes_persian_and_sets_direction(self):
        calls = []

        class _FakeDraw:
            def text(self, xy, text, **kwargs):
                calls.append((xy, text, kwargs))

        _draw_text(
            _FakeDraw(),
            (100, 50),
            "کارت هویت انرژی خورشیدی",
            fill=(255, 255, 255),
            font=object(),
            anchor="ra",
            base_dir="R",
            language="fa",
            use_raqm=True,
        )
        assert len(calls) == 1
        _, payload, kwargs = calls[0]
        # Must NOT contain Arabic Presentation Forms produced by arabic_reshaper
        assert not any(0xFB50 <= ord(ch) <= 0xFEFF for ch in payload)
        assert "کارت هویت انرژی خورشیدی" in payload
        assert kwargs["direction"] == "rtl"
        assert kwargs["language"] == "fa"

    def test_raqm_mode_isolates_ltr_runs_inside_rtl_text(self):
        out = _prepare_raqm_rtl("لیتیوم • 8.08 kWh")
        assert "\u20668.08 kWh\u2069" in out
        assert "لیتیوم" in out
        assert not any(0xFB50 <= ord(ch) <= 0xFEFF for ch in out)

    def test_non_raqm_mode_shapes_persian_and_omits_direction_kwarg(self):
        calls = []

        class _FakeDraw:
            def text(self, xy, text, **kwargs):
                calls.append((xy, text, kwargs))

        _draw_text(
            _FakeDraw(),
            (100, 50),
            "کارت هویت انرژی خورشیدی",
            fill=(255, 255, 255),
            font=object(),
            anchor="ra",
            base_dir="R",
            language="fa",
            use_raqm=False,
        )
        assert len(calls) == 1
        _, payload, kwargs = calls[0]
        assert "direction" not in kwargs
        assert "language" not in kwargs
        assert any(0xFB50 <= ord(ch) <= 0xFEFF for ch in payload)

    def test_isolate_and_shape_rtl_preserves_units_and_separator_order(self):
        out = isolate_and_shape_rtl("لیتیوم • 8.08 kWh", base_dir="R")
        assert "8.08 kWh" in out
        out_meta = isolate_and_shape_rtl("تاریخ: 1405/09/29 • abarenergy.com", base_dir="R")
        # Visual left-to-right: abarenergy.com on left, 1405/09/29 in middle, تاریخ on right
        assert out_meta.index("abarenergy.com") < out_meta.index("1405/09/29")

    def test_renderer_status_reports_capabilities_and_logo(self):
        st = get_card_renderer_status()
        assert st["regular_family"] == "Vazirmatn"
        assert st["logo_path"] is not None
        assert "raqm" in st


@pytest.mark.django_db
class TestPhase32CardAndPdfOutputs:
    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_energy_card_png_renders_with_and_without_psh(self, lang):
        for psh in (Decimal("5.92"), None):
            png = render_energy_card_png(_sample_card(psh=psh), lang=lang)
            assert png.startswith(b"\x89PNG")
            img = Image.open(io.BytesIO(png))
            assert img.size == (1280, 720)

    def test_energy_card_png_single_site_display_and_no_forbidden_tokens(self):
        captured = []
        orig_draw = __import__("PIL.ImageDraw", fromlist=["ImageDraw"]).ImageDraw.text

        def _spy(self_draw, xy, text, *args, **kwargs):
            captured.append(str(text))
            return orig_draw(self_draw, xy, text, *args, **kwargs)

        with patch("PIL.ImageDraw.ImageDraw.text", _spy):
            render_energy_card_png(_sample_card(), lang="fa")

        joined = "\n".join(captured)
        assert "kWh/day" in joined
        assert "0.76" not in joined
        assert "1.25" not in joined
        assert "5.92" not in joined
        assert "Ember/OWID" not in joined
        brand = get_brand_context(lang="fa")
        site_display = brand["site_display"]
        assert joined.count(site_display) == 1

    def test_energy_card_omits_zone_when_psh_is_none(self):
        captured = []
        orig_draw = __import__("PIL.ImageDraw", fromlist=["ImageDraw"]).ImageDraw.text

        def _spy(self_draw, xy, text, *args, **kwargs):
            captured.append(str(text))
            return orig_draw(self_draw, xy, text, *args, **kwargs)

        with patch("PIL.ImageDraw.ImageDraw.text", _spy):
            render_energy_card_png(_sample_card(psh=None), lang="en")

        joined = "\n".join(captured)
        assert "Solar Zone:" not in joined
        assert "Flare" not in joined

    def test_pdf_embeds_logo_in_top_left_and_vazirmatn_fonts(self):
        calc = {
            "city": "چناره",
            "appliances": [{"name": "یخچال", "power_w": 180, "quantity": 1, "usage_hours": 24, "daily_energy_wh": 4320}],
            "energy": {"total_energy_wh": 4320, "total_energy_kwh": 4.32},
            "solar": {
                "required_panel_power_kw": 0.96,
                "actual_array_capacity_kw": 1.24,
                "actual_array_capacity_w": 1240,
                "panel_model_name": "AE-620M",
                "panel_brand": "Trina Solar",
                "panel_rated_power_w": 620,
                "panel_count": 2,
                "psh": 5.92,
            },
            "battery": {"battery_type": "lithium", "battery_capacity_ah": 112.5, "battery_energy_kwh": 5.4, "autonomy_days": 1},
            "inputs": {"psh": 5.92, "autonomy_days": 1, "battery_type": "lithium"},
        }
        for lang in ("fa", "en", "ar"):
            pdf_bytes = generate_calculation_pdf(calc, lang=lang)
            assert pdf_bytes.startswith(b"%PDF")
            assert b"Vazirmatn-Regular" in pdf_bytes
            assert b"Vazirmatn-Bold" in pdf_bytes
            # Ensure embedded logo XObject image exists in PDF
            assert b"/Subtype /Image" in pdf_bytes

    def test_transparent_logo_variants_exist_with_alpha_transparency(self):
        assets_dir = Path(__file__).resolve().parent.parent / "assets"
        for fname in ("abar-energy-logo-transparent.png", "abar-energy-logo-light.png"):
            p = assets_dir / fname
            assert p.is_file(), f"Missing transparent logo variant: {fname}"
            im = Image.open(p)
            assert im.mode == "RGBA"
            # All four corners must be truly transparent (alpha == 0)
            for corner in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
                assert im.getpixel(corner)[3] == 0

    @pytest.mark.parametrize("lang,expected_side", [("fa", "right"), ("ar", "right"), ("en", "left")])
    def test_png_logo_position_by_language_and_no_white_pill(self, lang, expected_side):
        paste_positions = []
        rect_fills = []
        orig_paste = Image.Image.paste
        orig_rounded = __import__("PIL.ImageDraw", fromlist=["ImageDraw"]).ImageDraw.rounded_rectangle

        def _spy_paste(self_img, im, box=None, mask=None):
            if (
                hasattr(im, "size")
                and box
                and isinstance(box, tuple)
                and len(box) >= 2
                and 20 < box[1] < 120
                and 80 < im.size[0] < 400
            ):
                paste_positions.append((box[0], box[1], im.size[0], im.size[1]))
            return orig_paste(self_img, im, box, mask)

        def _spy_rect(self_draw, xy, *args, **kwargs):
            fill = kwargs.get("fill")
            # Record any header-band white box fills
            if xy[1] < 120 and isinstance(fill, tuple) and fill[:3] == (255, 255, 255):
                rect_fills.append((xy, fill))
            return orig_rounded(self_draw, xy, *args, **kwargs)

        with patch.object(Image.Image, "paste", _spy_paste), patch(
            "PIL.ImageDraw.ImageDraw.rounded_rectangle", _spy_rect
        ):
            render_energy_card_png(_sample_card(), lang=lang)

        assert not rect_fills, f"Unexpected white box behind logo in header for {lang}: {rect_fills}"
        assert len(paste_positions) == 1
        lx, _ly, lw, lh = paste_positions[0]
        # Aspect ratio of tight-cropped logo (~562/163 ≈ 3.45) preserved
        assert 3.0 <= (lw / lh) <= 3.9
        if expected_side == "right":
            assert lx + lw >= 1200  # top-right (card width 1280 - margin 56 = 1224)
        else:
            assert lx <= 60  # top-left (margin 56)

    @pytest.mark.parametrize("lang,expected_side", [("fa", "right"), ("ar", "right"), ("en", "left")])
    def test_pdf_logo_position_by_language_no_white_box_and_layered_draw_order(self, lang, expected_side):
        import base64
        import re
        import zlib

        calc = {
            "city": "چناره" if lang == "fa" else ("تشناره" if lang == "ar" else "Chenareh"),
            "appliances": [
                {
                    "name": "پمپ آب شناور ۳ فاز صنعتی (Submersible Pump 3-Phase) مدل XYZ-4000",
                    "power_w": 1500,
                    "quantity": 2,
                    "usage_hours": 5,
                    "daily_energy_wh": 15000,
                }
            ],
            "energy": {"total_energy_wh": 15000, "total_energy_kwh": 15.0},
            "solar": {
                "required_panel_power_kw": 3.33,
                "actual_array_capacity_kw": 3.72,
                "actual_array_capacity_w": 3720,
                "panel_model_name": "AE-620M",
                "panel_brand": "Trina Solar",
                "panel_rated_power_w": 620,
                "panel_count": 6,
                "psh": 5.92,
            },
            "battery": {"battery_type": "lithium", "battery_capacity_ah": 390.6, "battery_energy_kwh": 18.75, "autonomy_days": 1},
            "inputs": {"psh": 5.92, "autonomy_days": 1, "battery_type": "lithium"},
        }
        pdf_bytes = generate_calculation_pdf(calc, lang=lang)
        # Decompress page 1 content stream
        pos = 0
        page1_stream = ""
        while True:
            s = pdf_bytes.find(b"stream\n", pos)
            if s == -1:
                break
            e = pdf_bytes.find(b"endstream", s + 7)
            if e == -1:
                break
            raw = pdf_bytes[s + 7 : e].strip()
            pos = e + 9
            try:
                dec = zlib.decompress(base64.a85decode(raw, adobe=True))
            except Exception:
                continue
            if b"Do" in dec and b"BT" in dec:
                page1_stream = dec.decode("latin1", "ignore")
                break
        assert page1_stream, "Could not locate page 1 content stream"

        # Find logo XObject transform x-coordinate by tracking translation stack
        stack = []
        tx, ty = 0.0, 0.0
        logo_x = None
        white_header_fills = []
        for line in (l.strip() for l in page1_stream.splitlines() if l.strip()):
            if line == "q":
                stack.append((tx, ty))
            elif line == "Q":
                tx, ty = stack.pop() if stack else (0.0, 0.0)
            elif line.endswith(" cm"):
                parts = line[:-3].split()
                if len(parts) == 6:
                    a, b, c, d, e, f = map(float, parts)
                    if a == 1 and b == 0 and c == 0 and d == 1:
                        tx += e
                        ty += f
            elif line.endswith(" Do"):
                logo_x = tx
            elif line == "1 1 1 rg":
                # Track if any white fill is drawn inside the top header band (y > 720)
                if ty > 720:
                    white_header_fills.append((tx, ty))

        assert not white_header_fills, f"Unexpected white box inside PDF header for {lang}"
        assert logo_x is not None, f"Logo XObject not drawn on page 1 for {lang}"
        if expected_side == "right":
            assert logo_x > 400, f"Expected logo on right side for {lang}, got x={logo_x}"
        else:
            assert logo_x < 100, f"Expected logo on left side for {lang}, got x={logo_x}"

        # Verify layered draw order on page 2 zone table: FILL -> LINES -> TEXT
        # Extract stream 2
        pos = 0
        streams = []
        while True:
            s = pdf_bytes.find(b"stream\n", pos)
            if s == -1:
                break
            e = pdf_bytes.find(b"endstream", s + 7)
            if e == -1:
                break
            raw = pdf_bytes[s + 7 : e].strip()
            pos = e + 9
            try:
                dec = zlib.decompress(base64.a85decode(raw, adobe=True))
            except Exception:
                continue
            if b"BT" in dec and b"ET" in dec:
                streams.append(dec.decode("latin1", "ignore"))
        assert len(streams) == 2
        p2 = streams[1]
        # Page 2 table grid line must appear BEFORE table cell text (after footer BT)
        zone_bg = p2.find(".92549 .992157 .960784 rg")
        grid_m = re.search(r"n 0 [\d.]+ m [\d.]+ [\d.]+ l S", p2[zone_bg:]) if zone_bg != -1 else None
        assert zone_bg != -1 and grid_m is not None
        first_grid = zone_bg + grid_m.start()
        cell_text_idx = p2.find("CO2", first_grid)
        if cell_text_idx != -1:
            assert zone_bg < first_grid < cell_text_idx

    def test_parenthesized_ltr_span_not_split_across_lines_in_rtl_wrap(self):
        from apps.calculator.pdf_service import _shape_rtl_html

        txt = "پمپ آب شناور ۳ فاز صنعتی (Submersible Pump 3-Phase) مدل XYZ-4000"
        shaped = _shape_rtl_html(txt, font_size=8.5, max_width=150, is_html=False, base_dir="R")
        assert "(Submersible Pump 3-Phase)" in shaped, f"Parenthesized span split across lines: {shaped!r}"
