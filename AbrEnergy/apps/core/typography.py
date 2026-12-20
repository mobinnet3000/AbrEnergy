"""Typography configuration schema, defaults, and validation for SiteSettings."""

from copy import deepcopy
from typing import Any, Dict

ALLOWED_FONT_FAMILIES = frozenset({
    "estedad",
    "vazirmatn",
    "inter",
    "noto-sans-arabic",
    "system",
})

ALLOWED_FONT_WEIGHTS = frozenset({"300", "400", "500", "600", "700", "800"})

ALLOWED_SECTIONS = frozenset({
    "headings",
    "hero",
    "product_titles",
    "product_descriptions",
    "articles",
    "projects",
    "services",
    "calculator",
    "admin_content",
    "pdf_report",
})

DEFAULT_TYPOGRAPHY_SETTINGS: Dict[str, Any] = {
    "global": {
        "heading_font": "estedad",
        "body_font": "vazirmatn",
        "latin_font": "inter",
        "arabic_font": "noto-sans-arabic",
        "heading_weight": "700",
        "body_weight": "400",
        "base_size_px": 16,
        "line_height": 1.7,
    },
    "sections": {},
}


def get_default_typography_settings() -> Dict[str, Any]:
    """Return a deep copy of the default typography configuration."""
    return deepcopy(DEFAULT_TYPOGRAPHY_SETTINGS)


def _validate_float_range(value: Any, min_val: float, max_val: float, field_name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{field_name} must be a number.")
    num = float(value)
    if num < min_val or num > max_val:
        raise ValueError(f"{field_name} must be between {min_val} and {max_val}.")
    return round(num, 2)


def _validate_int_range(value: Any, min_val: int, max_val: int, field_name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{field_name} must be an integer.")
    num = int(round(value))
    if num < min_val or num > max_val:
        raise ValueError(f"{field_name} must be between {min_val} and {max_val}.")
    return num


def validate_typography_settings_payload(value: Any) -> Dict[str, Any]:
    """Validate and normalize typography_settings JSON payload."""
    if value is None or value == {}:
        return get_default_typography_settings()

    if not isinstance(value, dict):
        raise ValueError("typography_settings must be a JSON object.")

    allowed_top_keys = {"global", "sections"}
    extra_top = set(value.keys()) - allowed_top_keys
    if extra_top:
        raise ValueError(f"Unsupported typography_settings keys: {', '.join(sorted(extra_top))}")

    defaults = get_default_typography_settings()
    raw_global = value.get("global", {})
    if not isinstance(raw_global, dict):
        raise ValueError("typography_settings.global must be an object.")

    allowed_global_keys = set(defaults["global"].keys())
    extra_global = set(raw_global.keys()) - allowed_global_keys
    if extra_global:
        raise ValueError(f"Unsupported global typography keys: {', '.join(sorted(extra_global))}")

    normalized_global = dict(defaults["global"])
    for font_key in ("heading_font", "body_font", "latin_font", "arabic_font"):
        if font_key in raw_global:
            font_val = str(raw_global[font_key]).strip()
            if font_val not in ALLOWED_FONT_FAMILIES:
                raise ValueError(f"Invalid font family '{font_val}' for {font_key}.")
            normalized_global[font_key] = font_val

    for weight_key in ("heading_weight", "body_weight"):
        if weight_key in raw_global:
            weight_val = str(raw_global[weight_key]).strip()
            if weight_val not in ALLOWED_FONT_WEIGHTS:
                raise ValueError(f"Invalid font weight '{weight_val}' for {weight_key}.")
            normalized_global[weight_key] = weight_val

    if "base_size_px" in raw_global:
        normalized_global["base_size_px"] = _validate_int_range(
            raw_global["base_size_px"], 13, 20, "global.base_size_px"
        )

    if "line_height" in raw_global:
        normalized_global["line_height"] = _validate_float_range(
            raw_global["line_height"], 1.2, 2.2, "global.line_height"
        )

    raw_sections = value.get("sections", {})
    if not isinstance(raw_sections, dict):
        raise ValueError("typography_settings.sections must be an object.")

    extra_sections = set(raw_sections.keys()) - ALLOWED_SECTIONS
    if extra_sections:
        raise ValueError(f"Unsupported section keys: {', '.join(sorted(extra_sections))}")

    allowed_section_keys = {"inherit", "font_family", "weight", "size_scale", "line_height"}
    normalized_sections: Dict[str, Dict[str, Any]] = {}
    for sec_name, sec_cfg in raw_sections.items():
        if not isinstance(sec_cfg, dict):
            raise ValueError(f"Section '{sec_name}' must be an object.")
        extra_sec = set(sec_cfg.keys()) - allowed_section_keys
        if extra_sec:
            raise ValueError(f"Unsupported keys in section '{sec_name}': {', '.join(sorted(extra_sec))}")

        inherit = bool(sec_cfg.get("inherit", True))
        clean_sec: Dict[str, Any] = {"inherit": inherit}
        if not inherit:
            if "font_family" in sec_cfg and sec_cfg["font_family"]:
                ff = str(sec_cfg["font_family"]).strip()
                if ff not in ALLOWED_FONT_FAMILIES:
                    raise ValueError(f"Invalid font_family '{ff}' in section '{sec_name}'.")
                clean_sec["font_family"] = ff
            if "weight" in sec_cfg and sec_cfg["weight"]:
                wt = str(sec_cfg["weight"]).strip()
                if wt not in ALLOWED_FONT_WEIGHTS:
                    raise ValueError(f"Invalid weight '{wt}' in section '{sec_name}'.")
                clean_sec["weight"] = wt
            if "size_scale" in sec_cfg and sec_cfg["size_scale"] is not None:
                clean_sec["size_scale"] = _validate_float_range(
                    sec_cfg["size_scale"], 0.8, 1.5, f"{sec_name}.size_scale"
                )
            if "line_height" in sec_cfg and sec_cfg["line_height"] is not None:
                clean_sec["line_height"] = _validate_float_range(
                    sec_cfg["line_height"], 1.1, 2.3, f"{sec_name}.line_height"
                )
        normalized_sections[sec_name] = clean_sec

    return {
        "global": normalized_global,
        "sections": normalized_sections,
    }
