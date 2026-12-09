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
from apps.calculator.pdf_service import get_font_family_candidates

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


_ARABIC_SCRIPT_RE = re.compile(r"[\u0600-\u06FF]")


def _rtl(text: str, base_dir: Optional[str] = None) -> str:
    if not text:
        return ""
    s = str(text)
    if not _ARABIC_SCRIPT_RE.search(s):
        return s
    try:
        reshaped = arabic_reshaper.reshape(s)
        if base_dir in ("L", "R"):
            return get_display(reshaped, base_dir=base_dir)
        return get_display(reshaped)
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
    Render an EnergyCard into a 1200x675 high-resolution PNG byte buffer.
    """
    width, height = 1200, 675
    is_rtl = lang in ("fa", "ar")

    # Official AbarEnergy Emerald / Deep Forest palette
    bg_dark = (6, 46, 36)
    card_bg = (10, 62, 48)
    accent_emerald = (16, 185, 129)
    accent_gold = (245, 158, 11)
    text_white = (248, 250, 252)
    text_muted = (167, 243, 208)
    border_col = (20, 108, 84)
    tile_bg = (8, 52, 40)

    img = Image.new("RGB", (width, height), bg_dark)
    draw = ImageDraw.Draw(img)

    # Subtle decorative solar rings in top-right / top-left
    draw.ellipse((width - 340, -120, width + 80, 300), outline=(16, 185, 129), width=2)
    draw.ellipse((width - 280, -80, width + 40, 240), outline=(245, 158, 11), width=1)

    # Outer card container
    draw.rounded_rectangle((36, 36, width - 36, height - 36), radius=28, fill=card_bg, outline=border_col, width=3)

    font_brand = _find_font(30, bold=True)
    font_title = _find_font(36, bold=True)
    font_sub = _find_font(22, bold=False)
    font_kpi_val = _find_font(34, bold=True)
    font_kpi_lbl = _find_font(18, bold=False)
    font_small = _find_font(16, bold=False)

    def txt(s: str) -> str:
        return _rtl(s, base_dir="R" if is_rtl else "L")

    # Header bar
    brand_text = "AbarEnergy | کارت هویت انرژی خورشیدی" if lang == "fa" else (
        "AbarEnergy | بطاقة الهوية الشمسية" if lang == "ar" else "AbarEnergy | Solar Energy Identity Card"
    )
    date_str = _format_date(card, lang)
    date_label = f"تاریخ: {date_str}" if lang == "fa" else (f"التاريخ: {date_str}" if lang == "ar" else f"Date: {date_str}")

    if is_rtl:
        draw.text((width - 72, 68), txt(brand_text), fill=accent_emerald, font=font_brand, anchor="ra")
        draw.text((72, 72), txt(date_label), fill=text_muted, font=font_small, anchor="la")
    else:
        draw.text((72, 68), brand_text, fill=accent_emerald, font=font_brand, anchor="la")
        draw.text((width - 72, 72), date_label, fill=text_muted, font=font_small, anchor="ra")

    # Owner / Location headline
    owner_name = card.display_name.strip() or (
        "پیکربندی سیستم خورشیدی" if lang == "fa" else ("تكوين النظام الشمسي" if lang == "ar" else "Solar System Profile")
    )
    location_parts = [p for p in [card.city, card.province] if p]
    location_str = "، ".join(location_parts) if (location_parts and is_rtl) else ", ".join(location_parts)
    if not location_str:
        location_str = f"PSH {card.psh} h/day"
    else:
        location_str = f"{location_str} • PSH {card.psh}"

    if is_rtl:
        draw.text((width - 72, 130), txt(owner_name), fill=text_white, font=font_title, anchor="ra")
        draw.text((width - 72, 182), txt(location_str), fill=text_muted, font=font_sub, anchor="ra")
    else:
        draw.text((72, 130), txt(owner_name), fill=text_white, font=font_title, anchor="la")
        draw.text((72, 182), txt(location_str), fill=text_muted, font=font_sub, anchor="la")

    # 4 KPI Tiles
    battery_label = (
        "لیتیوم 48V" if card.battery_type == "lithium" else "لیداسید 12V"
    ) if lang == "fa" else (
        "ليثيوم 48V" if card.battery_type == "lithium" else "رصاص حمضي 12V"
    ) if lang == "ar" else (
        "Lithium 48V" if card.battery_type == "lithium" else "Lead-Acid 12V"
    )

    if lang == "fa":
        kpis = [
            ("تعداد پنل پیشنهادی", f"{card.panel_count} عدد", f"{card.panel_model_name} ({int(card.panel_rated_power_w)}W)"),
            ("ظرفیت واقعی آرایه", f"{card.actual_array_capacity_kw} kW", f"{int(card.actual_array_capacity_w)} W"),
            ("بانک باتری", f"{card.battery_capacity_ah} Ah", f"{battery_label} • {card.battery_energy_kwh} kWh"),
            ("مصرف روزانه", f"{card.daily_consumption_kwh} kWh", f"{int(card.daily_consumption_wh)} Wh/day"),
        ]
    elif lang == "ar":
        kpis = [
            ("عدد الألواح الموصى به", f"{card.panel_count}", f"{card.panel_model_name} ({int(card.panel_rated_power_w)}W)"),
            ("سعة المصفوفة الفعلية", f"{card.actual_array_capacity_kw} kW", f"{int(card.actual_array_capacity_w)} W"),
            ("بنك البطاريات", f"{card.battery_capacity_ah} Ah", f"{battery_label} • {card.battery_energy_kwh} kWh"),
            ("الاستهلاك اليومي", f"{card.daily_consumption_kwh} kWh", f"{int(card.daily_consumption_wh)} Wh/day"),
        ]
    else:
        kpis = [
            ("Recommended Panels", f"{card.panel_count} pcs", f"{card.panel_model_name} ({int(card.panel_rated_power_w)}W)"),
            ("Actual Array Capacity", f"{card.actual_array_capacity_kw} kW", f"{int(card.actual_array_capacity_w)} W"),
            ("Battery Bank", f"{card.battery_capacity_ah} Ah", f"{battery_label} • {card.battery_energy_kwh} kWh"),
            ("Daily Consumption", f"{card.daily_consumption_kwh} kWh", f"{int(card.daily_consumption_wh)} Wh/day"),
        ]

    tile_w = 248
    tile_h = 210
    gap = 20
    start_x = 72
    top_y = 245

    for idx, (lbl, val, sub) in enumerate(kpis):
        x0 = start_x + idx * (tile_w + gap)
        y0 = top_y
        draw.rounded_rectangle((x0, y0, x0 + tile_w, y0 + tile_h), radius=18, fill=tile_bg, outline=border_col, width=2)
        cx = x0 + tile_w // 2
        draw.text((cx, y0 + 36), txt(lbl), fill=text_muted, font=font_kpi_lbl, anchor="ma")
        draw.text((cx, y0 + 95), txt(val), fill=accent_gold if idx == 0 else text_white, font=font_kpi_val, anchor="ma")
        draw.text((cx, y0 + 158), txt(sub), fill=accent_emerald, font=font_small, anchor="ma")

    # Footer bar: achievements badge + public URL / verified engineering notice
    draw.line((72, 500, width - 72, 500), fill=border_col, width=2)
    ach_count = len(card.unlocked_achievement_codes or [])
    ach_text = (
        f"دستاوردهای بازشده: {ach_count} نشان" if lang == "fa" else (
            f"الإنجازات المفتوحة: {ach_count}" if lang == "ar" else f"Unlocked Achievements: {ach_count}"
        )
    )
    footer_note = (
        "محاسبه مهندسی معتبر AbarEnergy (ضریب PSH×0.76 | باتری 1.25)" if lang == "fa" else (
            "حساب هندسي معتمد من AbarEnergy" if lang == "ar" else "Verified AbarEnergy Solar Engineering"
        )
    )

    if is_rtl:
        draw.text((width - 72, 535), txt(ach_text), fill=accent_gold, font=font_sub, anchor="ra")
        draw.text((width - 72, 580), txt(footer_note), fill=text_muted, font=font_small, anchor="ra")
    else:
        draw.text((72, 535), ach_text, fill=accent_gold, font=font_sub, anchor="la")
        draw.text((72, 580), footer_note, fill=text_muted, font=font_small, anchor="la")

    if public_url:
        draw.text((72 if is_rtl else width - 72, 555), public_url[:64], fill=text_white, font=font_small, anchor="la" if is_rtl else "ra")

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()
