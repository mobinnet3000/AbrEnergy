"""
Phase 28 — Comprehensive Backend Tests for:
- Panel bucketing (0, 2, 4, 8, 12)
- PSH zone-only public presenter (hiding raw PSH)
- Redesigned PDF (RTL/LTR, no formulas/0.76/1.25, isometric drawing, brand/site_url)
- Redesigned Energy Card PNG (logo, site_url, local QR code, isometric visual)
- Environmental data consistency
- Public cache invalidation on model save
"""

import io
from decimal import Decimal
import pytest
from PIL import Image
from django.utils import timezone
from django.urls import reverse
from rest_framework.test import APIClient

from apps.calculator.calculator import calculate_solar_system
from apps.calculator.card_image import render_energy_card_png
from apps.calculator.isometric_renderer import (
    build_isometric_reportlab_drawing,
    build_qr_pillow_image,
    render_isometric_png_image,
)
from apps.calculator.models import CalculationHistory, EnergyCard, Province
from apps.calculator.output_presenter import (
    bucket_visual_panel_count,
    build_public_calculation_summary,
    get_public_psh_zone,
)
from apps.calculator.pdf_service import generate_calculation_pdf
from apps.core.models import SiteSettings
from apps.users.models import User


class TestPhase28PanelBucketingAndPshZone:
    @pytest.mark.parametrize(
        "real_count,expected_visual",
        [
            (None, 0),
            (-2, 0),
            (0, 0),
            (1, 2),
            (2, 2),
            (3, 4),
            (5, 4),
            (6, 8),
            (10, 8),
            (11, 12),
            (18, 12),
        ],
    )
    def test_visual_panel_count_buckets(self, real_count, expected_visual):
        assert bucket_visual_panel_count(real_count) == expected_visual

    @pytest.mark.parametrize(
        "psh,expected_code",
        [
            ("5.49", "zone_1"),
            ("5.50", "zone_2"),
            ("5.99", "zone_2"),
            ("6.00", "zone_3"),
            ("6.50", "zone_3"),
            ("6.51", "zone_4"),
        ],
    )
    def test_public_psh_zone_boundaries_hide_raw_number(self, psh, expected_code):
        zone = get_public_psh_zone(Decimal(psh), lang="fa")
        assert zone is not None
        assert zone["code"] == expected_code
        assert str(psh) not in zone["name"]
        assert str(psh) not in zone["description"]


@pytest.mark.django_db
class TestPhase28RedesignedOutputs:
    def _sample_calc(self):
        res = calculate_solar_system(
            appliances=[
                {"name": "یخچال و فریزر", "power_w": 180, "quantity": 1, "usage_hours": 24},
                {"name": "روشنایی LED", "power_w": 20, "quantity": 6, "usage_hours": 6},
            ],
            psh=Decimal("5.75"),
            autonomy_days=Decimal("1.0"),
            battery_type="lithium",
            panel_rated_power_w=Decimal("620.00"),
            panel_model_name="AE-620M",
            panel_name="پنل مونوکریستال ۶۲۰ وات AbarEnergy",
            panel_brand="AbarEnergy",
        )
        res["city"] = "تهران"
        return res

    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_redesigned_pdf_has_no_formulas_or_raw_psh(self, lang):
        import re
        import zlib
        calc = self._sample_calc()
        pdf_bytes = generate_calculation_pdf(calc, lang=lang)
        assert pdf_bytes.startswith(b"%PDF")
        assert b"/Count 2" in pdf_bytes
        # Decompress PDF content streams to inspect rendered text tokens
        streams = re.findall(rb"stream\r?\n(.*?)\r?\nendstream", pdf_bytes, flags=re.S)
        decompressed = b"\n".join(
            zlib.decompress(s) if s.startswith(b"x\x9c") else s for s in streams
        )
        assert b"0.76" not in decompressed
        assert b"PSH =" not in decompressed
        assert b"5.75" not in decompressed
        assert b"Phase 16" not in decompressed

    def test_isometric_renderers_and_local_qr(self):
        appliances = [
            {"name": "Fridge", "zone": "kitchen"},
            {"name": "TV", "zone": "living"},
            {"name": "AC", "zone": "climate"},
            {"name": "Pump", "zone": "utility"},
        ]
        drawing = build_isometric_reportlab_drawing(appliances, 7)
        assert len(drawing.contents) > 20

        iso_img = render_isometric_png_image(appliances, 11)
        assert iso_img.size == (560, 340)

        qr_img = build_qr_pillow_image("https://abrenv.com", size=160)
        assert qr_img.size == (160, 160)
        # Verify QR has both dark modules and white quiet zone
        extrema = qr_img.convert("L").getextrema()
        assert extrema[0] < 50 and extrema[1] > 240

    @pytest.mark.parametrize("lang", ["fa", "en", "ar"])
    def test_redesigned_energy_card_png(self, lang):
        SiteSettings.objects.update_or_create(pk=1, defaults={"site_url": "https://abrenv.com"})
        card = EnergyCard(
            display_name="آزمایش فاز ۲۸" if lang == "fa" else "Phase 28 Test",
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
            unlocked_achievement_codes=["first_calc"],
            calculated_at=timezone.now(),
        )
        png_bytes = render_energy_card_png(card, lang=lang)
        assert png_bytes.startswith(b"\x89PNG")
        img = Image.open(io.BytesIO(png_bytes))
        assert img.size == (1280, 720)

    def test_public_cache_invalidation_on_model_save(self):
        client = APIClient()
        Province.objects.create(name="تهران", name_en="Tehran", slug="tehran", is_active=True)
        url = "/api/v1/calculator/catalog/provinces/"
        r1 = client.get(url)
        assert r1.status_code == 200
        assert r1.data["count"] == 1

        Province.objects.create(name="اصفهان", name_en="Isfahan", slug="isfahan", is_active=True)
        r2 = client.get(url)
        assert r2.status_code == 200
        assert r2.data["count"] == 2

    def test_calculation_history_detail_includes_unified_fields_and_enforces_ownership(self):
        user_a = User.objects.create_user(email="p28_a@test.com", password="Password123!", full_name="User A")
        user_b = User.objects.create_user(email="p28_b@test.com", password="Password123!", full_name="User B")

        hist = CalculationHistory.objects.create(
            user=user_a,
            city="تهران",
            daily_consumption=Decimal("5.00"),
            irradiation=Decimal("6.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.24"),
            panel_count=3,
            battery_capacity=Decimal("130.21"),
            autonomy_days=Decimal("1.00"),
            calculation_details={"solar": {"panel_count": 3}, "energy": {"total_energy_kwh": 5.0}},
        )

        client = APIClient()
        url = reverse("calculator:calculation-history-detail", kwargs={"pk": hist.id})

        client.force_authenticate(user=user_b)
        assert client.get(url).status_code == 404

        client.force_authenticate(user=user_a)
        res = client.get(url)
        assert res.status_code == 200
        assert res.data["visual_panel_count"] == 4
        assert res.data["psh_zone"]["code"] == "zone_3"
        assert res.data["environmental_impact"]["available"] is True
        assert "site_url" in res.data["brand"]
