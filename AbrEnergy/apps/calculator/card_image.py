"""
AbarEnergy Energy Card PNG Renderer — Phase 18.

Generates a high-resolution (1200x675) PNG image of an EnergyCard using Pillow,
with proper Persian/Arabic RTL shaping via arabic_reshaper + python-bidi,
and Jalali/Gregorian date formatting.
Never renders private fields (phone number, email, internal IDs).
"""

import io
import logging
import os
import re
from typing import Any, Dict, Optional

import arabic_reshaper
from bidi.algorithm import get_display
import jdatetime
from PIL import Image, ImageDraw, ImageFont

from apps.calculator.models import EnergyCard
from apps.calculator.pdf_service import get_font_family_candidates, isolate_and_shape_rtl

logger = logging.getLogger(__name__)


def _resolve_card_font_path(bold: bool = False) -> tuple[str, Optional[str]]:
    """Resolve the font family name and path using the shared PDF font-selection policy."""
    for name, reg_path, bold_path in get_font_family_candidates():
        candidate_path = bold_path if (bold and bold_path) else reg_path
        if candidate_path and os.path.exists(candidate_path):
            return name, candidate_path
        if bold and reg_path and os.path.exists(reg_path):
            return name, reg_path
    return "Default", None


def get_card_font_status() -> Dict[str, Any]:
    """Return resolved Energy Card font paths for diagnostics and consistency checks."""
    reg_name, reg_path = _resolve_card_font_path(bold=False)
    bold_name, bold_path = _resolve_card_font_path(bold=True)
    return {
        "regular_family": reg_name,
        "regular_path": reg_path,
        "bold_family": bold_name,
        "bold_path": bold_path,
    }


def _find_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for name, reg_path, bold_path in get_font_family_candidates():
        paths_to_try = [bold_path, reg_path] if bold else [reg_path]
        for path in paths_to_try:
            if path and os.path.exists(path):
                try:
                    return ImageFont.truetype(path, size=size)
                except Exception as exc:
                    logger.warning("Failed to load Energy Card font %s (%s): %s", name, path, exc)
                    continue
    logger.warning("No TTF font found for Energy Card rendering; falling back to Pillow default font.")
    return ImageFont.load_default()


_ARABIC_SCRIPT_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")


def _rtl(text: str, base_dir: Optional[str] = None) -> str:
    if not text:
        return ""
    s = str(text)
    if not _ARABIC_SCRIPT_RE.search(s):
        return s
    try:
        effective_dir = base_dir if base_dir in ("L", "R") else "R"
        return isolate_and_shape_rtl(s, base_dir=effective_dir)
    except Exception:
        return s


def _format_date(card: EnergyCard, lang: str) -> str:
    dt = card.calculated_at
    if lang == "fa":
        jdt = jdatetime.datetime.fromgregorian(datetime=dt)
        return jdt.strftime("%Y/%m/%d")
    return dt.strftime("%Y-%m-%d")


def render_energy_card_png(card: EnergyCard, lang: str = "fa", public_url: Optional[str] = None) -> bytes:
    """
    Render an EnergyCard into a 1280x720 high-resolution PNG byte buffer (Phase 28).
    - Uses Unified Public Output Presenter (no raw PSH, no 0.76/1.25 formulas, no panel count text).
    - Includes official AbarEnergy logo, brand name, site_url, local QR code, and isometric solar view.
    - Includes documented environmental estimate when available.
    """
    from apps.calculator.environmental import get_documented_environmental_impact
    from apps.calculator.isometric_renderer import build_qr_pillow_image, render_isometric_png_image
    from apps.calculator.output_presenter import get_brand_context, get_public_psh_zone

    loc = lang if lang in ("fa", "en", "ar") else "fa"
    is_rtl = loc in ("fa", "ar")
    width, height = 1280, 720

    brand = get_brand_context(lang=loc)
    psh_zone = get_public_psh_zone(card.psh, lang=loc)
    env_impact = get_documented_environmental_impact(card.daily_consumption_kwh)
    appliances = []
    if getattr(card, "calculation", None) and isinstance(card.calculation.appliances, list):
        appliances = card.calculation.appliances

    # Official AbarEnergy Emerald / Deep Forest palette
    bg_dark = (4, 36, 28)
    card_bg = (8, 54, 42)
    accent_emerald = (16, 185, 129)
    accent_gold = (245, 158, 11)
    text_white = (248, 250, 252)
    text_muted = (167, 243, 208)
    border_col = (20, 108, 84)
    tile_bg = (6, 42, 33)

    img = Image.new("RGBA", (width, height), bg_dark + (255,))
    draw = ImageDraw.Draw(img, "RGBA")

    # Subtle decorative solar rings
    draw.ellipse((width - 360, -130, width + 90, 320), outline=(16, 185, 129, 70), width=2)
    draw.ellipse((width - 290, -85, width + 45, 250), outline=(245, 158, 11, 55), width=1)

    # Outer card container
    draw.rounded_rectangle((28, 28, width - 28, height - 28), radius=26, fill=card_bg + (255,), outline=border_col + (255,), width=3)

    font_brand = _find_font(26, bold=True)
    font_title = _find_font(30, bold=True)
    font_sub = _find_font(19, bold=False)
    font_kpi_val = _find_font(26, bold=True)
    font_kpi_lbl = _find_font(16, bold=False)
    font_small = _find_font(15, bold=False)

    def txt(s: str) -> str:
        return _rtl(s, base_dir="R" if is_rtl else "L")

    # Header bar with official logo (always top-left, proportional, high-contrast light pill)
    logo_max_w, logo_max_h = 140, 56
    logo_img = None
    if brand.get("logo_path"):
        try:
            loaded_logo = Image.open(brand["logo_path"]).convert("RGBA")
            loaded_logo.thumbnail((logo_max_w, logo_max_h), Image.Resampling.LANCZOS)
            logo_img = loaded_logo
        except Exception:
            logo_img = None

    date_str = _format_date(card, loc)
    date_label = f"تاریخ: {date_str}" if loc == "fa" else (f"التاريخ: {date_str}" if loc == "ar" else f"Date: {date_str}")
    brand_title = (
        f"{brand['brand_en']} | کارت هویت انرژی خورشیدی"
        if loc == "fa"
        else (f"{brand['brand_en']} | بطاقة الهوية الشمسية" if loc == "ar" else f"{brand['brand_en']} | Solar Energy Card")
    )

    pill_right_x = 56
    if logo_img is not None:
        pad_x, pad_y = 14, 8
        pill_x0, pill_y0 = 56, 38
        pill_w = logo_img.width + pad_x * 2
        pill_h = logo_img.height + pad_y * 2
        draw.rounded_rectangle(
            (pill_x0, pill_y0, pill_x0 + pill_w, pill_y0 + pill_h),
            radius=14,
            fill=(255, 255, 255, 245),
            outline=(167, 243, 208, 150),
            width=2,
        )
        img.paste(logo_img, (pill_x0 + pad_x, pill_y0 + pad_y), logo_img)
        pill_right_x = pill_x0 + pill_w

    if is_rtl:
        draw.text((width - 56, 52), txt(brand_title), fill=accent_emerald, font=font_brand, anchor="ra")
        draw.text((width - 56, 88), txt(f"{date_label}  •  {brand['site_display']}"), fill=text_muted, font=font_small, anchor="ra")
    else:
        brand_x = (pill_right_x + 18) if logo_img is not None else 56
        draw.text((brand_x, 62), brand_title, fill=accent_emerald, font=font_brand, anchor="la")
        draw.text((width - 56, 66), f"{brand['site_display']}  •  {date_label}", fill=text_muted, font=font_small, anchor="ra")

    draw.line((56, 124, width - 56, 124), fill=border_col + (255,), width=2)

    # Owner & Location / PSH Zone (NO raw PSH!)
    owner_name = card.display_name.strip() or (
        "پیکربندی سیستم خورشیدی" if loc == "fa" else ("تكوين النظام الشمسي" if loc == "ar" else "Solar System Profile")
    )
    location_parts = [p for p in [card.city, card.province] if p]
    location_str = "، ".join(location_parts) if (location_parts and is_rtl) else ", ".join(location_parts)
    zone_prefix = "زون تابش: " if loc == "fa" else ("المنطقة الشمسية: " if loc == "ar" else "Solar Zone: ")
    zone_str = f"{zone_prefix}{psh_zone['name']}" if psh_zone else ""
    sub_line = " • ".join([p for p in [location_str, zone_str] if p])

    if is_rtl:
        draw.text((width - 60, 142), txt(owner_name), fill=text_white, font=font_title, anchor="ra")
        if sub_line:
            draw.text((width - 60, 186), txt(sub_line), fill=text_muted, font=font_sub, anchor="ra")
    else:
        draw.text((60, 142), txt(owner_name), fill=text_white, font=font_title, anchor="la")
        if sub_line:
            draw.text((60, 186), txt(sub_line), fill=text_muted, font=font_sub, anchor="la")

    # Isometric Solar Building panel on left (RTL) or right (LTR)
    iso_w, iso_h = 460, 290
    iso_x = 60 if is_rtl else (width - 60 - iso_w)
    iso_y = 230
    draw.rounded_rectangle((iso_x, iso_y, iso_x + iso_w, iso_y + iso_h), radius=20, fill=tile_bg + (255,), outline=border_col + (255,), width=2)
    iso_img = render_isometric_png_image(appliances, card.panel_count, width=iso_w - 16, height=iso_h - 16)
    img.paste(iso_img, (iso_x + 8, iso_y + 8), iso_img)

    # 4 KPI Tiles in a 2x2 grid beside the isometric visual (NO panel count text!)
    grid_x = (iso_x + iso_w + 24) if is_rtl else 60
    grid_w = width - 60 - grid_x if is_rtl else (iso_x - 24 - 60)
    tile_gap = 16
    tile_w = (grid_w - tile_gap) // 2
    tile_h = (iso_h - tile_gap) // 2

    battery_label = (
        "لیتیوم" if card.battery_type == "lithium" else "لیداسید"
    ) if loc == "fa" else (
        "ليثيوم" if card.battery_type == "lithium" else "رصاص حمضي"
    ) if loc == "ar" else (
        "Lithium" if card.battery_type == "lithium" else "Lead-Acid"
    )

    if env_impact.get("available"):
        env_val = f"{env_impact['annual_co2_avoided_kg']:,.0f} kg/yr"
        env_sub = (
            f"≈ {env_impact['urban_tree_equivalent_annual']} درخت/سال (برآورد)"
            if loc == "fa"
            else (f"≈ {env_impact['urban_tree_equivalent_annual']} شجرة/سنة" if loc == "ar" else f"≈ {env_impact['urban_tree_equivalent_annual']} urban trees/yr")
        )
    else:
        env_val = "UNAVAILABLE"
        env_sub = "داده معتبر موجود نیست" if loc == "fa" else "No verified data"

    if loc == "fa":
        kpis = [
            ("ظرفیت سیستم خورشیدی", f"{card.actual_array_capacity_kw} kW", f"{card.panel_model_name}"),
            ("بانک باتری", f"{card.battery_capacity_ah} Ah", f"{battery_label} • {card.battery_energy_kwh} kWh"),
            ("مصرف روزانه", f"{card.daily_consumption_kwh} kWh/day", f"{int(card.daily_consumption_wh)} Wh/d"),
            ("برآورد کاهش CO2", env_val, env_sub),
        ]
    elif loc == "ar":
        kpis = [
            ("سعة النظام الشمسي", f"{card.actual_array_capacity_kw} kW", f"{card.panel_model_name}"),
            ("بنك البطاريات", f"{card.battery_capacity_ah} Ah", f"{battery_label} • {card.battery_energy_kwh} kWh"),
            ("الاستهلاك اليومي", f"{card.daily_consumption_kwh} kWh/day", f"{int(card.daily_consumption_wh)} Wh/d"),
            ("تقدير خفض CO2", env_val, env_sub),
        ]
    else:
        kpis = [
            ("Solar Array Capacity", f"{card.actual_array_capacity_kw} kW", f"{card.panel_model_name}"),
            ("Battery Bank", f"{card.battery_capacity_ah} Ah", f"{battery_label} • {card.battery_energy_kwh} kWh"),
            ("Daily Consumption", f"{card.daily_consumption_kwh} kWh/day", f"{int(card.daily_consumption_wh)} Wh/d"),
            ("Est. CO2e Avoided", env_val, env_sub),
        ]

    for idx, (lbl, val, sub) in enumerate(kpis):
        col = idx % 2
        row = idx // 2
        x0 = grid_x + col * (tile_w + tile_gap)
        y0 = iso_y + row * (tile_h + tile_gap)
        draw.rounded_rectangle((x0, y0, x0 + tile_w, y0 + tile_h), radius=16, fill=tile_bg + (255,), outline=border_col + (255,), width=2)
        cx = x0 + tile_w // 2
        draw.text((cx, y0 + 22), txt(lbl), fill=text_muted, font=font_kpi_lbl, anchor="ma")
        draw.text((cx, y0 + 58), txt(val), fill=accent_gold if idx == 0 else text_white, font=font_kpi_val, anchor="ma")
        draw.text((cx, y0 + 104), txt(sub), fill=accent_emerald, font=font_small, anchor="ma")

    # Footer with local QR code pointing to configured site_url (Scope E.2)
    draw.line((60, 548, width - 60, 548), fill=border_col + (255,), width=2)

    qr_target_url = brand["site_url"]
    qr_size = 112
    qr_img = build_qr_pillow_image(qr_target_url, size=qr_size, quiet_modules=3)
    qr_pad = 6
    qr_box_x = 60 if is_rtl else (width - 60 - qr_size - qr_pad * 2)
    qr_box_y = 562
    draw.rounded_rectangle(
        (qr_box_x, qr_box_y, qr_box_x + qr_size + qr_pad * 2, qr_box_y + qr_size + qr_pad * 2),
        radius=14,
        fill=(255, 255, 255, 255),
    )
    img.paste(qr_img, (qr_box_x + qr_pad, qr_box_y + qr_pad))

    footer_note = (
        f"{brand['brand_local']} — طراحی مهندسی سیستم‌های انرژی خورشیدی"
        if loc == "fa"
        else (f"{brand['brand_local']} — حلول الطاقة الشمسية" if loc == "ar" else f"{brand['brand_en']} — Solar Energy Engineering")
    )
    qr_caption = (
        "اسکن کد QR برای دسترسی سریع به وب‌سایت"
        if loc == "fa"
        else ("امسح رمز الاستجابة السريعة لزيارة الموقع" if loc == "ar" else "Scan QR code for quick website access")
    )

    if is_rtl:
        draw.text((width - 60, 588), txt(footer_note), fill=text_white, font=font_sub, anchor="ra")
        draw.text((width - 60, 624), txt(qr_caption), fill=text_muted, font=font_small, anchor="ra")
    else:
        draw.text((60, 588), footer_note, fill=text_white, font=font_sub, anchor="la")
        draw.text((60, 624), qr_caption, fill=text_muted, font=font_small, anchor="la")

    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="PNG", optimize=True)
    return buf.getvalue()
