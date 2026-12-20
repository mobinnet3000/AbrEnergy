"""
Unified Public Output Presenter for AbarEnergy (Phase 28 — Scope G).

Single source of truth shared across:
- Calculation API / Results Page View Model
- Redesigned PDF Engineering Report (pdf_service.py)
- Redesigned Energy Card PNG & API Serializers (card_image.py, serializers/energy_card.py)

Enforces all Phase 28 public-output rules:
1. Never exposes raw numeric PSH in public output (only official PSH zone classification).
2. Never exposes internal engineering formulas, coefficients (0.76, 1.25), or debug/code tokens.
3. Separates real backend panel_count from 4-tier visual_panel_count (0, 2, 4, 8, 12).
4. Reads brand name, logo path, and site_url from SiteSettings / settings (never hardcoded).
5. Uses get_documented_environmental_impact() as the single environmental source of truth.
"""

from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List, Optional

from django.conf import settings

from apps.calculator.environmental import get_documented_environmental_impact
from apps.calculator.psh_zones import classify_psh_zone


def bucket_visual_panel_count(real_count: Any) -> int:
    """
    Map real calculated panel count to discrete visual tiers (2, 4, 8, 12) or 0.
    Boundaries:
      <= 0 or invalid -> 0
      1..2  -> 2
      3..5  -> 4
      6..10 -> 8
      > 10  -> 12
    """
    if real_count is None or isinstance(real_count, bool):
        return 0
    try:
        n = int(float(real_count))
    except (TypeError, ValueError):
        return 0
    if n <= 0:
        return 0
    if n <= 2:
        return 2
    if n <= 5:
        return 4
    if n <= 10:
        return 8
    return 12


_ZONE_PUBLIC_DESCRIPTIONS = {
    "zone_1": {
        "fa": "دسته‌بندی تابش: زون پرتو (تابش پایه — مناسب برای طراحی استاندارد سیستم خورشیدی).",
        "en": "Solar Zone: Ray (baseline solar irradiance tier for standard PV sizing).",
        "ar": "تصنيف الإشعاع: منطقة پرتو (Ray) — مستوى إشعاع أساسي مناسب للتصميم القياسي.",
    },
    "zone_2": {
        "fa": "دسته‌بندی تابش: زون شعله (تابش مطلوب — بازده مناسب تولید انرژی خورشیدی).",
        "en": "Solar Zone: Flare (favorable solar irradiance tier for reliable PV generation).",
        "ar": "تصنيف الإشعاع: منطقة شعلة (Flare) — إشعاع شمسي ملائم لتوليد طاقة موثوق.",
    },
    "zone_3": {
        "fa": "دسته‌بندی تابش: زون تابان (تابش بالا — پتانسیل بسیار خوب تولید برق خورشیدی).",
        "en": "Solar Zone: Taban (high solar irradiance tier with strong PV generation potential).",
        "ar": "تصنيف الإشعاع: منطقة تابان (Taban) — إشعاع شمسي مرتفع بإمكانات توليد ممتازة.",
    },
    "zone_4": {
        "fa": "دسته‌بندی تابش: زون خورشیدی (تابش بسیار بالا — بالاترین رده پتانسیل تابش خورشیدی).",
        "en": "Solar Zone: Khorshidi (very high solar irradiance tier — top PV potential category).",
        "ar": "تصنيف الإشعاع: منطقة خورشیدی (Khorshidi) — أعلى فئة لإمكانات الإشعاع الشمسي.",
    },
}


def get_public_psh_zone(psh: Any, lang: str = "fa") -> Optional[Dict[str, Any]]:
    """
    Classify raw PSH into the official zone WITHOUT exposing the raw PSH number.
    """
    if psh is None:
        return None
    try:
        zone = classify_psh_zone(psh)
    except Exception:
        return None

    desc_map = _ZONE_PUBLIC_DESCRIPTIONS.get(zone.code, {})
    return {
        "code": zone.code,
        "zone_number": zone.zone_number,
        "name_fa": zone.name_fa,
        "name_en": zone.name_en,
        "name_ar": zone.name_ar,
        "name": zone.localized_name(lang),
        "color": zone.color,
        "description": desc_map.get(lang, desc_map.get("fa", "")),
    }


def _resolve_logo_path(site_settings_obj: Any = None, surface: str = "light") -> Optional[str]:
    """
    Resolve official AbarEnergy transparent logo path from SiteSettings or bundled brand assets.
    surface="light" returns dark-ink transparent logo (for light/mint PDF headers).
    surface="dark" returns light-ink/emerald transparent logo (for dark emerald Energy Cards).
    """
    if site_settings_obj is not None and getattr(site_settings_obj, "logo", None):
        try:
            logo_path = site_settings_obj.logo.path
            if logo_path and Path(logo_path).is_file():
                return str(logo_path)
        except Exception:
            pass

    base_dir = Path(settings.BASE_DIR)
    app_dir = Path(__file__).resolve().parent
    variant_candidates = (
        [app_dir / "assets" / "abar-energy-logo-light.png"]
        if surface == "dark"
        else [app_dir / "assets" / "abar-energy-logo-transparent.png"]
    )
    candidates = [
        *variant_candidates,
        app_dir / "assets" / "abar-energy-logo.png",
        base_dir.parent / "frontend" / "public" / "abar-energy-logo.png",
        base_dir.parent / "abr-energy-frontend" / "public" / "abar-energy-logo.png",
        base_dir.parent / "abar logo.png",
        base_dir / "static" / "abar-energy-logo.png",
    ]
    for p in candidates:
        if p.is_file():
            return str(p)
    return None


def get_brand_context(lang: str = "fa") -> Dict[str, Any]:
    """
    Resolve authoritative brand name, logo path, and site_url from SiteSettings / settings.
    Never hardcodes an arbitrary external URL.
    """
    site_obj = None
    try:
        from apps.core.services import get_site_settings
        site_obj = get_site_settings()
    except Exception:
        site_obj = None

    raw_url = ""
    if site_obj and getattr(site_obj, "site_url", ""):
        raw_url = str(site_obj.site_url).strip()
    if not raw_url:
        raw_url = str(getattr(settings, "SITE_URL", "") or "https://abarenergy.com").strip()
    site_url = raw_url.rstrip("/")

    company_fa = (getattr(site_obj, "company_name", "") or "ابر انرژی").strip()
    company_en = (getattr(site_obj, "company_name_en", "") or "AbarEnergy").strip()
    company_ar = (getattr(site_obj, "company_name_ar", "") or "أبر إنيرجي").strip()

    localized_brand = company_en if lang == "en" else (company_ar if lang == "ar" else company_fa)
    return {
        "brand_en": company_en,
        "brand_local": localized_brand,
        "site_url": site_url,
        "site_display": site_url.replace("https://", "").replace("http://", ""),
        "logo_path": _resolve_logo_path(site_obj, surface="light"),
        "logo_dark_surface_path": _resolve_logo_path(site_obj, surface="dark"),
    }


def sanitize_public_appliances(appliances: Any) -> List[Dict[str, Any]]:
    """Strip internal IDs from appliances for public outputs."""
    if not isinstance(appliances, list):
        return []
    cleaned: List[Dict[str, Any]] = []
    for item in appliances:
        if not isinstance(item, dict):
            continue
        cleaned.append({
            "name": str(item.get("name") or "Load"),
            "power_w": float(item.get("power_w") or 0),
            "quantity": int(item.get("quantity") or 1),
            "usage_hours": float(item.get("usage_hours") or 0),
            "daily_wh": float(
                item.get("daily_energy_wh")
                or item.get("daily_wh")
                or (float(item.get("power_w") or 0) * int(item.get("quantity") or 1) * float(item.get("usage_hours") or 0))
            ),
            "icon": str(item.get("icon") or ""),
            "zone": str(item.get("zone") or ""),
        })
    return cleaned


def build_public_calculation_summary(calc_data: Dict[str, Any], lang: str = "fa") -> Dict[str, Any]:
    """
    Build a unified, sanitized public summary dict from calculation_details / calc_result.
    """
    inputs = calc_data.get("inputs") or {}
    energy = calc_data.get("energy") or {}
    solar = calc_data.get("solar") or {}
    battery = calc_data.get("battery") or {}

    psh_raw = inputs.get("psh")
    if psh_raw is None:
        psh_raw = solar.get("psh") or calc_data.get("psh") or calc_data.get("irradiation")

    real_panel_count = solar.get("panel_count", calc_data.get("panel_count", 0))
    daily_kwh = energy.get("total_energy_kwh", calc_data.get("daily_consumption", 0))

    return {
        "city": str(calc_data.get("city") or ""),
        "energy": {
            "total_energy_wh": float(energy.get("total_energy_wh") or 0),
            "total_energy_kwh": float(daily_kwh or 0),
        },
        "solar": {
            "required_panel_power_kw": float(solar.get("required_panel_power_kw") or 0),
            "actual_array_capacity_kw": float(solar.get("actual_array_capacity_kw") or solar.get("required_panel_power_kw") or 0),
            "actual_array_capacity_w": float(solar.get("actual_array_capacity_w") or 0),
            "panel_model_name": str(solar.get("panel_model_name") or "AE-620M"),
            "panel_brand": str(solar.get("panel_brand") or "").strip(),
            "panel_rated_power_w": float(solar.get("panel_rated_power_w") or 620),
            "visual_panel_count": bucket_visual_panel_count(real_panel_count),
        },
        "battery": {
            "battery_type": str(battery.get("battery_type") or inputs.get("battery_type") or "lithium"),
            "battery_capacity_ah": float(battery.get("battery_capacity_ah") or 0),
            "battery_energy_kwh": float(battery.get("battery_energy_kwh") or 0),
            "autonomy_days": float(inputs.get("autonomy_days") or calc_data.get("autonomy_days") or 1),
        },
        "psh_zone": get_public_psh_zone(psh_raw, lang=lang),
        "environmental_impact": get_documented_environmental_impact(daily_kwh),
        "appliances": sanitize_public_appliances(calc_data.get("appliances") or energy.get("appliances") or []),
        "brand": get_brand_context(lang=lang),
    }
