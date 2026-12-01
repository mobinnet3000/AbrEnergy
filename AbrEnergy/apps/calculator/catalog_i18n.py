"""
Deterministic multilingual catalog name resolution for AbarEnergy solar calculator.

Supported locales:
- fa (Persian)
- en (English)
- ar (Arabic)
"""

from typing import Any, Mapping, Optional

SUPPORTED_LOCALES = ("fa", "en", "ar")
DEFAULT_LOCALE = "fa"

# Deterministic fallback chains per requested locale.
# For Arabic, English precedes Persian when Arabic is missing so Latin/English
# product/catalog labels are preferred over Persian script leakage on /ar/.
LOCALE_FALLBACK_CHAINS: dict[str, tuple[str, ...]] = {
    "fa": ("name", "name_en", "name_ar"),
    "en": ("name_en", "name", "name_ar"),
    "ar": ("name_ar", "name_en", "name"),
}


def normalize_locale(raw_locale: Optional[str], default: str = DEFAULT_LOCALE) -> str:
    """
    Normalize a locale tag or Accept-Language entry (e.g. 'ar-SA', 'en_US', 'fa')
    to one of ('fa', 'en', 'ar'), or return default if unsupported.
    """
    if not raw_locale or not isinstance(raw_locale, str):
        return default

    # Parse comma-separated Accept-Language values in order, stripping ";q=..." weights.
    candidates: list[tuple[float, str]] = []
    for idx, part in enumerate(raw_locale.split(",")):
        token = part.strip()
        if not token:
            continue
        lang_part, *params = token.split(";")
        primary = lang_part.strip().lower().replace("_", "-").split("-")[0]
        q = 1.0
        for param in params:
            param = param.strip().lower()
            if param.startswith("q="):
                try:
                    q = float(param[2:])
                except ValueError:
                    q = 0.0
        if primary in SUPPORTED_LOCALES and q > 0:
            # Stable tie-breaker by original order
            candidates.append((q, -idx, primary))

    if not candidates:
        return default

    candidates.sort(reverse=True)
    return candidates[0][2]


def resolve_request_locale(request: Any, default: str = DEFAULT_LOCALE) -> str:
    """
    Resolve the effective locale from an HTTP request.
    Precedence:
    1. Explicit query parameter (?lang= or ?locale=)
    2. Accept-Language HTTP header
    3. Default locale ('fa')
    """
    if request is None:
        return default

    query_params = getattr(request, "query_params", None) or getattr(request, "GET", None)
    if query_params is not None:
        for param_name in ("lang", "locale"):
            raw_param = query_params.get(param_name)
            if raw_param:
                normalized = normalize_locale(raw_param, default="")
                if normalized in SUPPORTED_LOCALES:
                    return normalized

    headers = getattr(request, "headers", None)
    if headers is not None:
        accept_lang = headers.get("Accept-Language")
        if accept_lang:
            return normalize_locale(accept_lang, default=default)

    meta = getattr(request, "META", None)
    if isinstance(meta, dict):
        accept_lang = meta.get("HTTP_ACCEPT_LANGUAGE")
        if accept_lang:
            return normalize_locale(accept_lang, default=default)

    return default


def _read_attr_or_key(obj: Any, field: str) -> str:
    if isinstance(obj, Mapping):
        val = obj.get(field, "")
    else:
        val = getattr(obj, field, "")
    if val is None:
        return ""
    return str(val).strip()


def resolve_localized_name(
    obj: Any,
    locale: Optional[str],
    extra_fallbacks: tuple[str, ...] = (),
) -> str:
    """
    Resolve a localized display name from a catalog model or dict using the
    deterministic fallback chain for the requested locale.
    Never returns an empty string if any valid localized name (or extra fallback) exists.
    """
    if obj is None:
        return ""

    effective_locale = normalize_locale(locale)
    chain = LOCALE_FALLBACK_CHAINS.get(effective_locale, LOCALE_FALLBACK_CHAINS[DEFAULT_LOCALE])

    for field in (*chain, *extra_fallbacks):
        value = _read_attr_or_key(obj, field)
        if value:
            return value

    return ""
