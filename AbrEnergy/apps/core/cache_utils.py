"""
Public read-only cache helpers for non-personal, non-session-dependent catalog and site endpoints.

SECURITY INVARIANT (Phase 28):
- NEVER cache personal data, CalculationHistory, user profiles, EnergyCards, or session-dependent responses.
- Always include language / query parameters in cache keys when they affect output.
- Invalidate or version-bump on model mutations so admin edits take effect immediately and tests stay isolated.
"""

import hashlib
from typing import Any, Callable, Optional
from django.core.cache import cache


def _version_key(namespace: str) -> str:
    return f"pub_ver:{namespace}"


def get_cache_version(namespace: str) -> int:
    ver = cache.get(_version_key(namespace))
    if ver is None:
        ver = 1
        cache.set(_version_key(namespace), ver, timeout=None)
    return int(ver)


def bump_cache_version(namespace: str) -> None:
    key = _version_key(namespace)
    try:
        cache.incr(key)
    except ValueError:
        cache.set(key, 2, timeout=None)


def make_public_cache_key(namespace: str, *parts: Any) -> str:
    ver = get_cache_version(namespace)
    raw = "|".join(str(p) for p in parts)
    digest = hashlib.md5(raw.encode("utf-8")).hexdigest()[:12] if raw else "default"
    return f"pub:{namespace}:v{ver}:{digest}"


def get_or_set_public(
    namespace: str,
    builder: Callable[[], Any],
    *key_parts: Any,
    timeout: int = 300,
) -> Any:
    key = make_public_cache_key(namespace, *key_parts)
    cached = cache.get(key)
    if cached is not None:
        return cached
    value = builder()
    cache.set(key, value, timeout=timeout)
    return value


def register_public_cache_invalidation() -> None:
    """Connect post_save/post_delete signals to bump public cache versions on admin edits."""
    from django.apps import apps
    from django.db.models.signals import post_delete, post_save

    model_namespaces = [
        ("core", "SiteSettings", ("site_config",)),
        ("calculator", "ApplianceCategory", ("calc_categories", "calc_appliances")),
        ("calculator", "Appliance", ("calc_appliances",)),
        ("calculator", "ApplianceVariant", ("calc_appliances",)),
        ("calculator", "SolarZone", ("calc_zones", "calc_cities")),
        ("calculator", "Province", ("calc_provinces", "calc_cities")),
        ("calculator", "City", ("calc_cities",)),
        ("calculator", "SolarPanel", ("calc_panels",)),
        ("homepage", "HomepageConfig", ("homepage",)),
        ("homepage", "HomepageSection", ("homepage",)),
        ("homepage", "HomepageHero", ("homepage",)),
        ("homepage", "HomepageVisual", ("homepage",)),
        ("products", "Product", ("homepage",)),
        ("products", "ProductCategory", ("homepage",)),
        ("services", "Service", ("homepage",)),
        ("projects", "Project", ("homepage",)),
        ("articles", "Article", ("homepage",)),
    ]

    for app_label, model_name, namespaces in model_namespaces:
        try:
            model = apps.get_model(app_label, model_name)
        except LookupError:
            continue

        def _make_handler(ns_tuple):
            def _invalidate(**kwargs):
                for ns in ns_tuple:
                    bump_cache_version(ns)
            return _invalidate

        handler = _make_handler(namespaces)
        uid = f"pub_cache_inv_{app_label}_{model_name}"
        post_save.connect(handler, sender=model, weak=False, dispatch_uid=f"{uid}_save")
        post_delete.connect(handler, sender=model, weak=False, dispatch_uid=f"{uid}_del")
