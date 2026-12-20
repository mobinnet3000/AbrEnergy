"""
AbarEnergy Energy Card PNG Renderer — Phase 32.

Generates a high-resolution (1280x720) PNG image of an EnergyCard using Pillow,
with Raqm-aware Persian/Arabic RTL shaping:
- When Pillow has libraqm (HarfBuzz + FriBidi, typical on Linux production),
  passes raw logical Unicode text with direction="rtl"/"ltr" and Unicode BiDi
  isolates — NEVER double-reshaping or double-reordering.
- When Pillow lacks libraqm (typical on Windows dev or minimal containers),
  falls back to arabic_reshaper + python-bidi (isolate_and_shape_rtl).
Never renders private fields (phone number, email, internal IDs).
"""

import io
import logging
import os
import re
from typing import Any, Dict, Optional

import jdatetime
from PIL import Image, ImageDraw, ImageFont, features

from apps.calculator.models import EnergyCard
from apps.calculator.pdf_service import _isolate_ltr_spans, get_font_family_candidates, isolate_and_shape_rtl

logger = logging.getLogger(__name__)


def _has_raqm() -> bool:
    """Return True when Pillow is compiled with libraqm (HarfBuzz + FriBidi)."""
    try:
        return bool(features.check("raqm"))
    except Exception:
        return False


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


def get_card_renderer_status() -> Dict[str, Any]:
    """Return renderer capabilities (raqm/fribidi/harfbuzz), fonts, and brand logo resolution."""
    from apps.calculator.output_presenter import get_brand_context

    status = get_card_font_status()
    status["raqm"] = _has_raqm()
    for feat in ("fribidi", "harfbuzz", "freetype2"):
        try:
            status[feat] = bool(features.check(feat))
        except Exception:
            status[feat] = False
    status["logo_path"] = get_brand_context().get("logo_path")
    return status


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
_LTR_ISOLATE_START = "\u2066"
_ISOLATE_END = "\u2069"
_RLM = "\u200f"
_LTR_RUN_RE = re.compile(
    r"\([A-Za-z0-9][A-Za-z0-9.,:/\-\+%°\s]*[A-Za-z0-9%]\)"
    r"|[A-Za-z0-9][A-Za-z0-9.,:/\-\+%°\s]*[A-Za-z0-9%]"
)


def _prepare_raqm_rtl(text: str) -> str:
    """Wrap embedded LTR spans in Unicode LRI..PDI isolates for HarfBuzz/FriBidi."""
    if not text:
        return ""
    s = str(text)
    if not _ARABIC_SCRIPT_RE.search(s):
        return s
    isolated = _LTR_RUN_RE.sub(lambda m: f"{_LTR_ISOLATE_START}{m.group(0)}{_ISOLATE_END}", s)
    return isolated.replace(" • ", f"{_RLM} • {_RLM}").replace(" | ", f"{_RLM} | {_RLM}")


def _rtl(text: str, base_dir: Optional[str] = None) -> str:
    """
    Legacy fallback shaper for environments WITHOUT libraqm (arabic_reshaper + python-bidi).
    When libraqm is active, callers MUST use _draw_text() directly with raw logical Unicode.
    """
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


def _draw_text(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float],
    text: str,
    *,
    fill: tuple[int, int, int] | tuple[int, int, int, int],
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    anchor: str = "la",
    base_dir: str = "L",
    language: Optional[str] = None,
    use_raqm: Optional[bool] = None,
) -> None:
    """
    Render text cleanly across BOTH libraqm-enabled (Linux prod) and non-raqm (Windows dev) Pillow builds.
    Never double-shapes or double-reorders Persian/Arabic strings.
    """
    if not text:
        return
    s = str(text)
    has_rtl_chars = bool(_ARABIC_SCRIPT_RE.search(s))
    effective_dir = base_dir if base_dir in ("L", "R") else ("R" if has_rtl_chars else "L")
    raqm_active = _has_raqm() if use_raqm is None else bool(use_raqm)

    if raqm_active:
        payload = _prepare_raqm_rtl(s) if (effective_dir == "R" and has_rtl_chars) else s
        kwargs: Dict[str, Any] = {
            "fill": fill,
            "font": font,
            "anchor": anchor,
            "direction": "rtl" if effective_dir == "R" else "ltr",
        }
        if language in ("fa", "ar", "en"):
            kwargs["language"] = language
        draw.text(xy, payload, **kwargs)
    else:
        payload = _rtl(s, base_dir=effective_dir) if has_rtl_chars else s
        draw.text(xy, payload, fill=fill, font=font, anchor=anchor)


def _format_date(card: EnergyCard, lang: str) -> str:
    dt = card.calculated_at
    if lang == "fa":
        jdt = jdatetime.datetime.fromgregorian(datetime=dt)
        return jdt.strftime("%Y/%m/%d")
    return dt.strftime("%Y-%m-%d")


def render_energy_card_png(card: EnergyCard, lang: str = "fa", public_url: Optional[str] = None) -> bytes:
    """
    Render an EnergyCard into a 1280x720 high-resolution PNG byte buffer (Phase 32).
    - Uses Unified Public Output Presenter (no raw PSH, no 0.76/1.25 formulas, no panel count text).
    - Includes official AbarEnergy logo (top-left), brand name, site_url (once), local QR code, and isometric solar view.
    - Uses Raqm-aware Persian/Arabic shaping (no double-BiDi on Linux production).
    - Includes documented environmental estimate when available (without grid coefficient text).
    """
    from apps.calculator.environmental import get_documented_environmental_impact
    from apps.calculator.isometric_renderer import build_qr_pillow_image, render_isometric_png_image
    from apps.calculator.output_presenter import get_brand_context, get_public_psh_zone

    loc = lang if lang in ("fa", "en", "ar") else "fa"
    is_rtl = loc in ("fa", "ar")
    text_dir = "R" if is_rtl else "L"
    use_raqm = _has_raqm()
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

    # Outer card container + clipped decorative solar rings inside card bounds
    card_box = (28, 28, width - 28, height - 28)
    draw.rounded_rectangle(card_box, radius=26, fill=card_bg + (255,))

    # Subtle decorative glow rings clipped strictly inside the rounded card
    deco_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    deco_draw = ImageDraw.Draw(deco_layer, "RGBA")
    deco_draw.ellipse((width - 360, -130, width + 90, 320), outline=(16, 185, 129, 75), width=2)
    deco_draw.ellipse((width - 290, -85, width + 45, 250), outline=(245, 158, 11, 60), width=1)
    card_mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(card_mask).rounded_rectangle(card_box, radius=26, fill=255)
    img.paste(deco_layer, (0, 0), Image.composite(deco_layer.split()[3], Image.new("L", (width, height), 0), card_mask))

    # Crisp card border drawn over clipped decorations
    draw.rounded_rectangle(card_box, radius=26, outline=border_col + (255,), width=3)

    font_brand = _find_font(25, bold=True)
    font_title = _find_font(30, bold=True)
    font_sub = _find_font(19, bold=False)
    font_kpi_val = _find_font(26, bold=True)
    font_kpi_lbl = _find_font(16, bold=False)
    font_small = _find_font(15, bold=False)

    def put(
        xy: tuple[float, float],
        s: str,
        *,
        fill: tuple[int, int, int] | tuple[int, int, int, int],
        font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
        anchor: str = "la",
        direction: Optional[str] = None,
    ) -> None:
        _draw_text(
            draw,
            xy,
            s,
            fill=fill,
            font=font,
            anchor=anchor,
            base_dir=direction if direction in ("L", "R") else text_dir,
            language=loc,
            use_raqm=use_raqm,
        )

    # Header bar with true transparent official logo (NO white box / NO border):
    # - fa / ar (RTL): logo top-right, brand title right-aligned left of logo, metadata on far left.
    # - en (LTR): logo top-left, brand title left-aligned right of logo, metadata on far right.
    logo_max_w, logo_max_h = 186, 54
    logo_img = None
    logo_source = brand.get("logo_dark_surface_path") or brand.get("logo_path")
    if logo_source:
        try:
            loaded_logo = Image.open(logo_source).convert("RGBA")
            # Tightly crop any transparent padding so placement & spacing are exact
            alpha_bbox = loaded_logo.split()[3].getbbox()
            if alpha_bbox:
                loaded_logo = loaded_logo.crop(alpha_bbox)
            loaded_logo.thumbnail((logo_max_w, logo_max_h), Image.Resampling.LANCZOS)
            logo_img = loaded_logo
        except Exception as exc:
            logger.warning("Failed to load Energy Card logo %s: %s", logo_source, exc)
            logo_img = None

    date_str = _format_date(card, loc)
    date_label = f"تاریخ: {date_str}" if loc == "fa" else (f"التاريخ: {date_str}" if loc == "ar" else f"Date: {date_str}")
    site_display = (brand.get("site_display") or "").strip()
    brand_title = (
        f"{brand['brand_en']} | کارت هویت انرژی خورشیدی"
        if loc == "fa"
        else (f"{brand['brand_en']} | بطاقة الهوية الشمسية" if loc == "ar" else f"{brand['brand_en']} | Solar Energy Card")
    )

    header_cy = 77
    if logo_img is not None:
        logo_y = header_cy - logo_img.height // 2
        if is_rtl:
            logo_x = width - 56 - logo_img.width
        else:
            logo_x = 56
        img.paste(logo_img, (logo_x, logo_y), logo_img)
        logo_edge_gap = 22
        title_anchor_x = (logo_x - logo_edge_gap) if is_rtl else (logo_x + logo_img.width + logo_edge_gap)
    else:
        title_anchor_x = (width - 56) if is_rtl else 56

    if is_rtl:
        # Top-right logo -> title sits cleanly to its left, meta sits cleanly on the left side
        put((title_anchor_x, header_cy), brand_title, fill=accent_emerald, font=font_brand, anchor="rm", direction="R")
        if site_display:
            put((56, header_cy), site_display, fill=text_muted, font=font_small, anchor="lm", direction="L")
            site_bbox = draw.textbbox((0, 0), site_display, font=font_small)
            site_w = site_bbox[2] - site_bbox[0]
            sep_x = 56 + site_w + 14
            put((sep_x, header_cy), "•", fill=accent_emerald, font=font_small, anchor="mm", direction="L")
            put((sep_x + 14, header_cy), date_label, fill=text_muted, font=font_small, anchor="lm", direction="R")
        else:
            put((56, header_cy), date_label, fill=text_muted, font=font_small, anchor="lm", direction="R")
    else:
        put((title_anchor_x, header_cy), brand_title, fill=accent_emerald, font=font_brand, anchor="lm", direction="L")
        meta_en = f"{site_display}  •  {date_label}" if site_display else date_label
        put((width - 56, header_cy), meta_en, fill=text_muted, font=font_small, anchor="rm", direction="L")

    draw.line((56, 126, width - 56, 126), fill=border_col + (255,), width=2)

    # Owner & Location / PSH Zone (NO raw PSH! Omitted if PSH missing/invalid.)
    owner_name = card.display_name.strip() or (
        "پیکربندی سیستم خورشیدی" if loc == "fa" else ("تكوين النظام الشمسي" if loc == "ar" else "Solar System Profile")
    )
    location_parts = [p.strip() for p in [card.city, card.province] if p and p.strip()]
    location_str = ("، ".join(location_parts) if is_rtl else ", ".join(location_parts)) if location_parts else ""
    zone_prefix = "زون تابش: " if loc == "fa" else ("المنطقة الشمسية: " if loc == "ar" else "Solar Zone: ")
    zone_str = f"{zone_prefix}{psh_zone['name']}" if (psh_zone and psh_zone.get("name")) else ""
    sub_line = " • ".join([p for p in [location_str, zone_str] if p])

    if is_rtl:
        put((width - 60, 142), owner_name, fill=text_white, font=font_title, anchor="ra", direction="R")
        if sub_line:
            put((width - 60, 186), sub_line, fill=text_muted, font=font_sub, anchor="ra", direction="R")
    else:
        put((60, 142), owner_name, fill=text_white, font=font_title, anchor="la", direction="L")
        if sub_line:
            sub_dir = "R" if _ARABIC_SCRIPT_RE.search(sub_line) and not zone_str else "L"
            put((60, 186), sub_line, fill=text_muted, font=font_sub, anchor="la", direction=sub_dir)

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
        env_val_dir = "L"
        env_sub = (
            f"≈ {env_impact['urban_tree_equivalent_annual']} درخت/سال (برآورد)"
            if loc == "fa"
            else (f"≈ {env_impact['urban_tree_equivalent_annual']} شجرة/سنة" if loc == "ar" else f"≈ {env_impact['urban_tree_equivalent_annual']} urban trees/yr")
        )
    else:
        env_val = "ناموجود" if loc == "fa" else ("غير متاح" if loc == "ar" else "N/A")
        env_val_dir = text_dir
        env_sub = "داده معتبر موجود نیست" if loc == "fa" else ("لا تتوفر بيانات موثقة" if loc == "ar" else "No verified data")

    daily_wh_str = f"{float(card.daily_consumption_wh):,.0f} Wh/d"
    if loc == "fa":
        kpis = [
            ("ظرفیت سیستم خورشیدی", f"{card.actual_array_capacity_kw} kW", "L", f"{card.panel_model_name}", "L"),
            ("بانک باتری", f"{card.battery_capacity_ah} Ah", "L", f"{battery_label} • {card.battery_energy_kwh} kWh", "R"),
            ("مصرف روزانه", f"{card.daily_consumption_kwh} kWh/day", "L", daily_wh_str, "L"),
            ("برآورد کاهش CO2", env_val, env_val_dir, env_sub, "R"),
        ]
    elif loc == "ar":
        kpis = [
            ("سعة النظام الشمسي", f"{card.actual_array_capacity_kw} kW", "L", f"{card.panel_model_name}", "L"),
            ("بنك البطاريات", f"{card.battery_capacity_ah} Ah", "L", f"{battery_label} • {card.battery_energy_kwh} kWh", "R"),
            ("الاستهلاك اليومي", f"{card.daily_consumption_kwh} kWh/day", "L", daily_wh_str, "L"),
            ("تقدير خفض CO2", env_val, env_val_dir, env_sub, "R"),
        ]
    else:
        kpis = [
            ("Solar Array Capacity", f"{card.actual_array_capacity_kw} kW", "L", f"{card.panel_model_name}", "L"),
            ("Battery Bank", f"{card.battery_capacity_ah} Ah", "L", f"{battery_label} • {card.battery_energy_kwh} kWh", "L"),
            ("Daily Consumption", f"{card.daily_consumption_kwh} kWh/day", "L", daily_wh_str, "L"),
            ("Est. CO2e Avoided", env_val, env_val_dir, env_sub, "L"),
        ]

    for idx, (lbl, val, val_dir, sub, sub_dir) in enumerate(kpis):
        col = idx % 2
        row = idx // 2
        x0 = grid_x + col * (tile_w + tile_gap)
        y0 = iso_y + row * (tile_h + tile_gap)
        draw.rounded_rectangle((x0, y0, x0 + tile_w, y0 + tile_h), radius=16, fill=tile_bg + (255,), outline=border_col + (255,), width=2)
        cx = x0 + tile_w // 2
        put((cx, y0 + 24), lbl, fill=text_muted, font=font_kpi_lbl, anchor="ma", direction=text_dir)
        put((cx, y0 + 60), val, fill=accent_gold if idx == 0 else text_white, font=font_kpi_val, anchor="ma", direction=val_dir)
        put((cx, y0 + 105), sub, fill=accent_emerald, font=font_small, anchor="ma", direction=sub_dir)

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
        put((width - 60, 588), footer_note, fill=text_white, font=font_sub, anchor="ra", direction="R")
        put((width - 60, 624), qr_caption, fill=text_muted, font=font_small, anchor="ra", direction="R")
    else:
        put((60, 588), footer_note, fill=text_white, font=font_sub, anchor="la", direction="L")
        put((60, 624), qr_caption, fill=text_muted, font=font_small, anchor="la", direction="L")

    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="PNG", optimize=True)
    return buf.getvalue()
