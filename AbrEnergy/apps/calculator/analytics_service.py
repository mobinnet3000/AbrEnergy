"""
Phase 19 — Admin Analytics & Business Intelligence Service.

All metrics are computed strictly from real persisted database records.
No synthetic, estimated, or fallback numbers are ever generated.
Metrics without a reliable database denominator/source are explicitly marked UNAVAILABLE.
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from typing import Any, Dict, Iterable, List, Optional, Tuple
from zoneinfo import ZoneInfo

from django.db import connection
from django.db.models import Avg, Count, F, Min, Q, QuerySet, Subquery
from django.db.models.functions import TruncDate, TruncMonth, TruncWeek
from rest_framework.exceptions import ValidationError

from apps.calculator.models import (
    Appliance,
    ApplianceCategory,
    ApplianceVariant,
    CalculationHistory,
    City,
    EnergyCard,
    Province,
    SolarPanel,
    SolarZone,
)

TEHRAN_TZ = ZoneInfo("Asia/Tehran")
UNKNOWN_LABEL = "نامشخص"
UNRESOLVED_ZONE_LABEL = "نامشخص / زون تاییدنشده"

VALID_SYSTEM_TYPES = {c[0] for c in CalculationHistory.SYSTEM_TYPE_CHOICES}
VALID_BATTERY_TYPES = {c[0] for c in CalculationHistory.BATTERY_TYPE_CHOICES}
VALID_STATUSES = {"success", "failed", "all"}
VALID_GRANULARITIES = {"daily", "weekly", "monthly"}
VALID_ORDERINGS = {
    "created_at", "-created_at",
    "daily_consumption", "-daily_consumption",
    "panel_capacity", "-panel_capacity",
    "panel_count", "-panel_count",
    "battery_capacity", "-battery_capacity",
}


@dataclass(frozen=True)
class AnalyticsFilterParams:
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    province_id: Optional[str] = None
    city_id: Optional[str] = None
    zone_id: Optional[str] = None
    category_id: Optional[str] = None
    appliance_id: Optional[str] = None
    panel_model: Optional[str] = None
    system_type: Optional[str] = None
    battery_type: Optional[str] = None
    status: str = "all"

    def to_metadata_dict(self) -> Dict[str, Any]:
        return {
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "province_id": self.province_id,
            "city_id": self.city_id,
            "zone_id": self.zone_id,
            "category_id": self.category_id,
            "appliance_id": self.appliance_id,
            "panel_model": self.panel_model,
            "system_type": self.system_type,
            "battery_type": self.battery_type,
            "status": self.status,
        }


def _parse_date(raw: Optional[str], field: str) -> Optional[date]:
    if not raw:
        return None
    try:
        return date.fromisoformat(raw.strip())
    except ValueError:
        raise ValidationError({field: f"Invalid date format for '{field}'. Expected YYYY-MM-DD."})


def _parse_uuid(raw: Optional[str], field: str) -> Optional[str]:
    if not raw:
        return None
    try:
        return str(uuid.UUID(raw.strip()))
    except ValueError:
        raise ValidationError({field: f"Invalid UUID for '{field}'."})


def parse_analytics_filters(query_params: Any) -> AnalyticsFilterParams:
    """Validate and parse shared analytics filter parameters from request query_params."""
    start_date = _parse_date(query_params.get("start_date"), "start_date")
    end_date = _parse_date(query_params.get("end_date"), "end_date")
    if start_date and end_date and start_date > end_date:
        raise ValidationError({"start_date": "start_date cannot be after end_date."})

    province_id = _parse_uuid(query_params.get("province_id"), "province_id")
    city_id = _parse_uuid(query_params.get("city_id"), "city_id")
    zone_id = _parse_uuid(query_params.get("zone_id"), "zone_id")
    category_id = _parse_uuid(query_params.get("category_id"), "category_id")
    appliance_id = _parse_uuid(query_params.get("appliance_id"), "appliance_id")

    panel_model = (query_params.get("panel_model") or "").strip() or None
    system_type = (query_params.get("system_type") or "").strip() or None
    if system_type and system_type not in VALID_SYSTEM_TYPES:
        raise ValidationError({"system_type": f"Invalid system_type '{system_type}'."})

    battery_type = (query_params.get("battery_type") or "").strip() or None
    if battery_type and battery_type not in VALID_BATTERY_TYPES:
        raise ValidationError({"battery_type": f"Invalid battery_type '{battery_type}'."})

    status_val = (query_params.get("status") or "all").strip().lower()
    if status_val not in VALID_STATUSES:
        raise ValidationError({"status": f"Invalid status '{status_val}'. Expected one of: all, success, failed."})

    return AnalyticsFilterParams(
        start_date=start_date,
        end_date=end_date,
        province_id=province_id,
        city_id=city_id,
        zone_id=zone_id,
        category_id=category_id,
        appliance_id=appliance_id,
        panel_model=panel_model,
        system_type=system_type,
        battery_type=battery_type,
        status=status_val,
    )


def _date_bounds_tehran(start_date: Optional[date], end_date: Optional[date]) -> Tuple[Optional[datetime], Optional[datetime]]:
    start_dt = datetime.combine(start_date, time.min, tzinfo=TEHRAN_TZ) if start_date else None
    end_dt = datetime.combine(end_date, time.max, tzinfo=TEHRAN_TZ) if end_date else None
    return start_dt, end_dt


def build_city_lookup() -> Dict[str, Dict[str, Any]]:
    """
    Build O(1) lookup dictionary mapping normalized City.name / City.name_en -> metadata.
    Uses a single select_related query.
    """
    lookup: Dict[str, Dict[str, Any]] = {}
    cities = City.objects.select_related("province", "zone").all()
    for c in cities:
        meta = {
            "city_id": str(c.id),
            "city": c.name,
            "city_en": c.name_en,
            "province_id": str(c.province_id),
            "province": c.province.name if c.province else UNKNOWN_LABEL,
            "zone_id": str(c.zone_id) if c.zone_id else None,
            "zone_code": c.zone.code if c.zone else None,
            "zone_name": c.zone.display_name if c.zone else UNRESOLVED_ZONE_LABEL,
            "zone_status": "VERIFIED" if c.zone else "UNRESOLVED",
            "is_unknown": False,
        }
        if c.name:
            lookup[c.name.strip().lower()] = meta
        if c.name_en:
            lookup[c.name_en.strip().lower()] = meta
    return lookup


def resolve_city_meta(raw_city: Optional[str], city_lookup: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    """Resolve a CalculationHistory.city string against verified City records without guessing."""
    cleaned = (raw_city or "").strip()
    if not cleaned:
        return {
            "city_id": None,
            "city": UNKNOWN_LABEL,
            "city_en": "",
            "province_id": None,
            "province": UNKNOWN_LABEL,
            "zone_id": None,
            "zone_code": None,
            "zone_name": UNRESOLVED_ZONE_LABEL,
            "zone_status": "UNRESOLVED",
            "is_unknown": True,
        }
    meta = city_lookup.get(cleaned.lower())
    if meta:
        return meta
    return {
        "city_id": None,
        "city": cleaned,
        "city_en": "",
        "province_id": None,
        "province": UNKNOWN_LABEL,
        "zone_id": None,
        "zone_code": None,
        "zone_name": UNRESOLVED_ZONE_LABEL,
        "zone_status": "UNRESOLVED",
        "is_unknown": True,
    }


def _matching_city_names_for_geo_filters(
    filters: AnalyticsFilterParams,
    city_lookup: Dict[str, Dict[str, Any]],
) -> Optional[List[str]]:
    """
    Resolve province_id / city_id / zone_id into a list of matching city name strings (case-insensitive via Q).
    Returns None if no geographic filter is active.
    """
    if not (filters.province_id or filters.city_id or filters.zone_id):
        return None

    qs = City.objects.all()
    if filters.province_id:
        qs = qs.filter(province_id=filters.province_id)
    if filters.city_id:
        qs = qs.filter(id=filters.city_id)
    if filters.zone_id:
        qs = qs.filter(zone_id=filters.zone_id)

    names: List[str] = []
    for name, name_en in qs.values_list("name", "name_en"):
        if name:
            names.append(name.strip())
        if name_en:
            names.append(name_en.strip())
    return names


def _build_appliance_category_map() -> Dict[str, Tuple[str, str]]:
    """Map str(appliance_id) -> (category_id_str, category_name)."""
    mapping: Dict[str, Tuple[str, str]] = {}
    for app in Appliance.objects.select_related("category").only(
        "id", "category_id", "category_name", "category__id", "category__name"
    ):
        cat_id = str(app.category_id) if app.category_id else "uncategorized"
        cat_name = app.category.name if app.category else (app.category_name or "سایر")
        mapping[str(app.id)] = (cat_id, cat_name)
    return mapping


def _build_variant_appliance_map() -> Dict[str, str]:
    """Map str(variant_id) -> str(appliance_id)."""
    return {
        str(v.id): str(v.appliance_id)
        for v in ApplianceVariant.objects.only("id", "appliance_id")
    }


def _extract_snapshot_items(
    appliances_json: Any,
    details_json: Any,
) -> Optional[List[Dict[str, Any]]]:
    """Extract historical appliance snapshot items from CalculationHistory.appliances or fallback path."""
    if isinstance(appliances_json, list) and len(appliances_json) > 0:
        return appliances_json
    if isinstance(details_json, dict):
        energy_block = details_json.get("energy")
        if (
            isinstance(energy_block, dict)
            and isinstance(energy_block.get("appliances"), list)
            and len(energy_block["appliances"]) > 0
        ):
            return energy_block["appliances"]
    return None


def _resolve_snapshot_item_ids(
    item: Dict[str, Any],
    app_cat_map: Dict[str, Tuple[str, str]],
    var_app_map: Dict[str, str],
) -> Tuple[Optional[str], Optional[str], bool, Tuple[str, str]]:
    """
    Resolve (appliance_id, variant_id, is_custom, (category_id, category_name))
    from a historical snapshot item without letting catalog data overwrite snapshot values.
    """
    aid_raw = item.get("appliance_id")
    vid_raw = item.get("variant_id")
    aid_str = str(aid_raw).strip() if aid_raw else None
    vid_str = str(vid_raw).strip() if vid_raw else None

    explicit_custom = bool(item.get("is_custom"))
    if not aid_str and vid_str and not explicit_custom:
        # Resolve parent appliance from variant only when snapshot omitted appliance_id
        aid_str = var_app_map.get(vid_str)

    is_custom = explicit_custom or not aid_str

    snap_cat_id = item.get("category_id")
    if snap_cat_id:
        cat_info = (str(snap_cat_id), str(item.get("category_name") or UNKNOWN_LABEL))
    elif aid_str and aid_str in app_cat_map:
        cat_info = app_cat_map[aid_str]
    elif is_custom:
        cat_info = ("custom", "تجهیزات سفارشی")
    else:
        cat_info = ("uncategorized", UNKNOWN_LABEL)

    return aid_str, vid_str, is_custom, cat_info


def _matching_calc_ids_for_appliance_filters(
    qs: QuerySet[CalculationHistory],
    filters: AnalyticsFilterParams,
    app_cat_map: Optional[Dict[str, Tuple[str, str]]] = None,
    var_app_map: Optional[Dict[str, str]] = None,
) -> Optional[List[uuid.UUID]]:
    """Filter CalculationHistory IDs by appliance_id and/or category_id using both snapshot JSON paths."""
    if not (filters.appliance_id or filters.category_id):
        return None

    if app_cat_map is None:
        app_cat_map = _build_appliance_category_map() if filters.category_id else {}
    if var_app_map is None:
        var_app_map = _build_variant_appliance_map()

    matched_ids: List[uuid.UUID] = []
    for calc_id, appliances_json, details_json in qs.values_list(
        "id", "appliances", "calculation_details"
    ).iterator(chunk_size=1000):
        items = _extract_snapshot_items(appliances_json, details_json)
        if not items:
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            aid_str, _, _, cat_info = _resolve_snapshot_item_ids(item, app_cat_map, var_app_map)
            if filters.appliance_id and aid_str != filters.appliance_id:
                continue
            if filters.category_id and cat_info[0] != filters.category_id:
                continue
            matched_ids.append(calc_id)
            break
    return matched_ids


def get_filtered_calculations_qs(
    filters: AnalyticsFilterParams,
    city_lookup: Optional[Dict[str, Dict[str, Any]]] = None,
    app_cat_map: Optional[Dict[str, Tuple[str, str]]] = None,
) -> QuerySet[CalculationHistory]:
    """Build a filtered CalculationHistory QuerySet enforcing logical AND across all filters."""
    if filters.status == "failed":
        # Failed calculation attempts are not persisted in CalculationHistory.
        return CalculationHistory.objects.none()

    qs = CalculationHistory.objects.all()
    start_dt, end_dt = _date_bounds_tehran(filters.start_date, filters.end_date)
    if start_dt:
        qs = qs.filter(created_at__gte=start_dt)
    if end_dt:
        qs = qs.filter(created_at__lte=end_dt)

    if filters.system_type:
        qs = qs.filter(system_type=filters.system_type)
    if filters.battery_type:
        qs = qs.filter(battery_type=filters.battery_type)
    if filters.panel_model:
        qs = qs.filter(calculation_details__solar__panel_model_name__iexact=filters.panel_model)

    if city_lookup is None and (filters.province_id or filters.city_id or filters.zone_id):
        city_lookup = build_city_lookup()
    city_names = _matching_city_names_for_geo_filters(filters, city_lookup or {})
    if city_names is not None:
        if not city_names:
            return CalculationHistory.objects.none()
        city_q = Q()
        for cname in city_names:
            city_q |= Q(city__iexact=cname)
        qs = qs.filter(city_q)

    matched_ids = _matching_calc_ids_for_appliance_filters(qs, filters, app_cat_map)
    if matched_ids is not None:
        qs = qs.filter(id__in=matched_ids)

    return qs


def get_filtered_energy_cards_qs(
    filters: AnalyticsFilterParams,
    app_cat_map: Optional[Dict[str, Tuple[str, str]]] = None,
    var_app_map: Optional[Dict[str, str]] = None,
) -> QuerySet[EnergyCard]:
    """Build a filtered EnergyCard QuerySet enforcing all active analytics filters."""
    if filters.status == "failed":
        return EnergyCard.objects.none()

    qs = EnergyCard.objects.all()
    start_dt, end_dt = _date_bounds_tehran(filters.start_date, filters.end_date)
    if start_dt:
        qs = qs.filter(created_at__gte=start_dt)
    if end_dt:
        qs = qs.filter(created_at__lte=end_dt)

    if filters.battery_type:
        qs = qs.filter(battery_type=filters.battery_type)
    if filters.panel_model:
        qs = qs.filter(panel_model_name__iexact=filters.panel_model)
    if filters.system_type:
        qs = qs.filter(calculation__system_type=filters.system_type)

    city_names = _matching_city_names_for_geo_filters(filters, {})
    if city_names is not None:
        if not city_names:
            return EnergyCard.objects.none()
        city_q = Q()
        for cname in city_names:
            city_q |= Q(city__iexact=cname)
        qs = qs.filter(city_q)

    if filters.appliance_id or filters.category_id:
        calc_ids = list(
            qs.filter(calculation_id__isnull=False)
            .values_list("calculation_id", flat=True)
            .distinct()
        )
        if not calc_ids:
            return EnergyCard.objects.none()
        matched_calc_ids = _matching_calc_ids_for_appliance_filters(
            CalculationHistory.objects.filter(id__in=calc_ids),
            filters,
            app_cat_map=app_cat_map,
            var_app_map=var_app_map,
        )
        if not matched_calc_ids:
            return EnergyCard.objects.none()
        qs = qs.filter(calculation_id__in=matched_calc_ids)

    return qs.distinct()


def _round_or_none(val: Any, decimals: int = 2) -> Optional[float]:
    if val is None:
        return None
    return round(float(val), decimals)


def _compute_delta_pct(current: Optional[float], previous: Optional[float]) -> Optional[float]:
    if current is None or previous is None or previous <= 0:
        return None
    return round(((current - previous) / previous) * 100.0, 1)


def _aggregate_overview_metrics(
    calc_qs: QuerySet[CalculationHistory],
    card_qs: QuerySet[EnergyCard],
) -> Dict[str, Any]:
    agg = calc_qs.aggregate(
        total_calculations=Count("id"),
        registered_users=Count("user_id", distinct=True, filter=Q(user_id__isnull=False)),
        anon_sessions=Count("session_id", distinct=True, filter=Q(user_id__isnull=True, session_id__isnull=False)),
        avg_daily_kwh=Avg("daily_consumption", filter=Q(daily_consumption__gt=0)),
        avg_pv_kw=Avg("panel_capacity", filter=Q(panel_capacity__gt=0)),
        avg_panels=Avg("panel_count", filter=Q(panel_count__gt=0)),
        avg_battery_ah=Avg("battery_capacity", filter=Q(battery_capacity__gt=0)),
    )
    card_agg = card_qs.aggregate(
        created=Count("id"),
        public=Count("id", filter=Q(is_public=True)),
    )
    avg_wh = round(float(agg["avg_daily_kwh"]) * 1000.0, 2) if agg["avg_daily_kwh"] is not None else None
    return {
        "total_calculations": agg["total_calculations"] or 0,
        "successful_calculations": agg["total_calculations"] or 0,
        "registered_calculator_users": agg["registered_users"] or 0,
        "active_calculator_users": agg["registered_users"] or 0,
        "anonymous_sessions_count": agg["anon_sessions"] or 0,
        "avg_daily_consumption_wh": avg_wh,
        "avg_pv_capacity_kw": _round_or_none(agg["avg_pv_kw"], 2),
        "avg_panel_count": _round_or_none(agg["avg_panels"], 1),
        "avg_battery_capacity_ah": _round_or_none(agg["avg_battery_ah"], 2),
        "energy_cards_created": card_agg["created"] or 0,
        "energy_cards_public": card_agg["public"] or 0,
    }


def get_overview_analytics(filters: AnalyticsFilterParams) -> Dict[str, Any]:
    """Compute all overview KPIs, previous-period deltas (when valid), and UNAVAILABLE statuses."""
    calc_qs = get_filtered_calculations_qs(filters)
    card_qs = get_filtered_energy_cards_qs(filters)
    current = _aggregate_overview_metrics(calc_qs, card_qs)

    prev_metrics: Optional[Dict[str, Any]] = None
    comparison_period: Optional[Dict[str, str]] = None
    if filters.start_date and filters.end_date:
        delta_days = (filters.end_date - filters.start_date).days + 1
        prev_end = filters.start_date - timedelta(days=1)
        prev_start = prev_end - timedelta(days=delta_days - 1)
        prev_filters = AnalyticsFilterParams(
            start_date=prev_start,
            end_date=prev_end,
            province_id=filters.province_id,
            city_id=filters.city_id,
            zone_id=filters.zone_id,
            category_id=filters.category_id,
            appliance_id=filters.appliance_id,
            panel_model=filters.panel_model,
            system_type=filters.system_type,
            battery_type=filters.battery_type,
            status=filters.status,
        )
        prev_metrics = _aggregate_overview_metrics(
            get_filtered_calculations_qs(prev_filters),
            get_filtered_energy_cards_qs(prev_filters),
        )
        comparison_period = {
            "start_date": prev_start.isoformat(),
            "end_date": prev_end.isoformat(),
        }

    def kpi_entry(key: str, unit: str) -> Dict[str, Any]:
        val = current[key]
        prev_val = prev_metrics[key] if prev_metrics else None
        return {
            "status": "AVAILABLE",
            "value": val,
            "unit": unit,
            "previous_value": prev_val,
            "delta_pct": _compute_delta_pct(val, prev_val) if prev_metrics else None,
        }

    return {
        "kpis": {
            "total_calculations": kpi_entry("total_calculations", "count"),
            "successful_calculations": kpi_entry("successful_calculations", "count"),
            "failed_calculations": {
                "status": "UNAVAILABLE",
                "value": None,
                "unit": "count",
                "reason": "Failed calculation attempts are not persisted in CalculationHistory.",
            },
            "completion_rate": {
                "status": "UNAVAILABLE",
                "value": None,
                "unit": "%",
                "reason": "Denominator (started or failed calculation attempts) is not tracked in the database.",
            },
            "registered_calculator_users": kpi_entry("registered_calculator_users", "users"),
            "active_calculator_users": {
                **kpi_entry("active_calculator_users", "users"),
                "anonymous_sessions_count": current["anonymous_sessions_count"],
            },
            "avg_daily_consumption_wh": kpi_entry("avg_daily_consumption_wh", "Wh/day"),
            "avg_pv_capacity_kw": kpi_entry("avg_pv_capacity_kw", "kW"),
            "avg_panel_count": kpi_entry("avg_panel_count", "panels"),
            "avg_battery_capacity_ah": kpi_entry("avg_battery_capacity_ah", "Ah"),
            "energy_cards_created": kpi_entry("energy_cards_created", "cards"),
            "energy_cards_public": kpi_entry("energy_cards_public", "cards"),
        },
        "comparison_period": comparison_period,
        "timezone": "Asia/Tehran",
    }


def _generate_bucket_dates(start_d: date, end_d: date, granularity: str) -> List[date]:
    buckets: List[date] = []
    if granularity == "daily":
        if (end_d - start_d).days > 366:
            return []
        cur = start_d
        while cur <= end_d:
            buckets.append(cur)
            cur += timedelta(days=1)
    elif granularity == "weekly":
        cur = start_d - timedelta(days=start_d.weekday())
        end_w = end_d - timedelta(days=end_d.weekday())
        while cur <= end_w and len(buckets) < 105:
            buckets.append(cur)
            cur += timedelta(days=7)
    elif granularity == "monthly":
        cur = start_d.replace(day=1)
        end_m = end_d.replace(day=1)
        while cur <= end_m and len(buckets) < 61:
            buckets.append(cur)
            if cur.month == 12:
                cur = cur.replace(year=cur.year + 1, month=1)
            else:
                cur = cur.replace(month=cur.month + 1)
    return buckets


def _to_bucket_date(dt_val: Any) -> date:
    if isinstance(dt_val, datetime):
        return dt_val.astimezone(TEHRAN_TZ).date() if dt_val.tzinfo else dt_val.date()
    return dt_val


def get_trends_analytics(filters: AnalyticsFilterParams, granularity: str = "daily") -> Dict[str, Any]:
    """Compute time-series trends in Asia/Tehran timezone with provable zero-filling."""
    if granularity not in VALID_GRANULARITIES:
        raise ValidationError({"granularity": f"Invalid granularity '{granularity}'. Expected daily, weekly, or monthly."})

    trunc_fn = {
        "daily": lambda field: TruncDate(field, tzinfo=TEHRAN_TZ),
        "weekly": lambda field: TruncWeek(field, tzinfo=TEHRAN_TZ),
        "monthly": lambda field: TruncMonth(field, tzinfo=TEHRAN_TZ),
    }[granularity]

    calc_qs = get_filtered_calculations_qs(filters)
    card_qs = get_filtered_energy_cards_qs(filters)

    calc_rows = (
        calc_qs.annotate(bucket=trunc_fn("created_at"))
        .values("bucket")
        .annotate(count=Count("id"))
        .order_by("bucket")
    )
    calc_map = {_to_bucket_date(r["bucket"]): r["count"] for r in calc_rows if r["bucket"] is not None}

    card_rows = (
        card_qs.annotate(bucket=trunc_fn("created_at"))
        .values("bucket")
        .annotate(count=Count("id"))
        .order_by("bucket")
    )
    card_map = {_to_bucket_date(r["bucket"]): r["count"] for r in card_rows if r["bucket"] is not None}

    # New calculator-associated users: users whose global first-ever calculation
    # falls in the selected period and matches all active filters.
    new_user_map: Dict[date, int] = defaultdict(int)
    if filters.status != "failed":
        if connection.vendor == "postgresql":
            first_calc_subq = (
                CalculationHistory.objects.filter(user__isnull=False)
                .order_by("user_id", "created_at", "id")
                .distinct("user_id")
                .values("id")
            )
            new_user_rows = (
                calc_qs.filter(id__in=Subquery(first_calc_subq))
                .annotate(bucket=trunc_fn("created_at"))
                .values("bucket")
                .annotate(count=Count("id"))
                .order_by("bucket")
            )
        else:
            first_calc_ids: List[uuid.UUID] = []
            seen_users = set()
            for cid, uid in (
                CalculationHistory.objects.filter(user__isnull=False)
                .order_by("user_id", "created_at", "id")
                .values_list("id", "user_id")
                .iterator(chunk_size=2000)
            ):
                if uid not in seen_users:
                    seen_users.add(uid)
                    first_calc_ids.append(cid)
            new_user_rows = (
                calc_qs.filter(id__in=first_calc_ids)
                .annotate(bucket=trunc_fn("created_at"))
                .values("bucket")
                .annotate(count=Count("id"))
                .order_by("bucket")
            )
        new_user_map = {
            _to_bucket_date(r["bucket"]): r["count"]
            for r in new_user_rows
            if r["bucket"] is not None
        }

    if filters.start_date and filters.end_date:
        all_buckets = _generate_bucket_dates(filters.start_date, filters.end_date, granularity)
        if not all_buckets:
            all_buckets = sorted(set(calc_map) | set(card_map) | set(new_user_map))
    else:
        all_buckets = sorted(set(calc_map) | set(card_map) | set(new_user_map))

    series = [
        {
            "date": b.isoformat(),
            "calculations": calc_map.get(b, 0),
            "successful_calculations": calc_map.get(b, 0),
            "new_calculator_users": new_user_map.get(b, 0),
            "energy_cards_created": card_map.get(b, 0),
        }
        for b in all_buckets
    ]

    return {
        "granularity": granularity,
        "timezone": "Asia/Tehran",
        "series": series,
        "failed_calculations_series": {
            "status": "UNAVAILABLE",
            "reason": "Failed calculation attempts are not persisted in the database.",
        },
    }


def get_appliances_analytics(filters: AnalyticsFilterParams) -> Dict[str, Any]:
    """
    Analyze appliance usage, variant usage, category share, and energy share
    strictly from CalculationHistory snapshot JSON records.
    """
    app_cat_map = _build_appliance_category_map()
    var_app_map = _build_variant_appliance_map()
    calc_qs = get_filtered_calculations_qs(filters, app_cat_map=app_cat_map)

    variant_names: Dict[str, str] = {
        str(v.id): v.name for v in ApplianceVariant.objects.only("id", "name")
    }
    appliance_names: Dict[str, str] = {
        str(a.id): a.name for a in Appliance.objects.only("id", "name")
    }

    records_with_snapshot = 0
    records_without_snapshot = 0
    total_energy_wh = 0.0

    app_stats: Dict[str, Dict[str, Any]] = {}
    variant_stats: Dict[str, Dict[str, Any]] = {}
    category_stats: Dict[str, Dict[str, Any]] = {}

    for appliances_json, details_json in calc_qs.values_list("appliances", "calculation_details").iterator(chunk_size=1000):
        items = _extract_snapshot_items(appliances_json, details_json)
        if not items:
            records_without_snapshot += 1
            continue

        records_with_snapshot += 1
        seen_apps_in_calc = set()
        seen_variants_in_calc = set()
        seen_cats_in_calc = set()

        for item in items:
            if not isinstance(item, dict):
                continue
            aid_str, vid_str, is_custom, (cat_id, cat_name) = _resolve_snapshot_item_ids(
                item, app_cat_map, var_app_map
            )

            if filters.appliance_id and aid_str != filters.appliance_id:
                continue
            if filters.category_id and cat_id != filters.category_id:
                continue

            power_w = float(item.get("power_w") or 0)
            qty = int(item.get("quantity") or 1)
            hours = float(item.get("usage_hours") or 0)
            energy_wh = float(item.get("energy_wh")) if item.get("energy_wh") is not None else (power_w * qty * hours)
            total_energy_wh += energy_wh

            app_key = f"custom:{(item.get('name') or UNKNOWN_LABEL).strip()}" if is_custom else f"cat:{aid_str}"
            display_name = (
                (item.get("name") or UNKNOWN_LABEL).strip()
                if is_custom
                else appliance_names.get(aid_str, (item.get("name") or UNKNOWN_LABEL).strip())
            )

            if app_key not in app_stats:
                app_stats[app_key] = {
                    "appliance_id": aid_str,
                    "name": display_name,
                    "is_custom": is_custom,
                    "usage_count": 0,
                    "occurrence_count": 0,
                    "total_quantity": 0,
                    "hours_sum": 0.0,
                    "total_energy_wh": 0.0,
                }
            st = app_stats[app_key]
            if app_key not in seen_apps_in_calc:
                st["usage_count"] += 1
                seen_apps_in_calc.add(app_key)
            st["occurrence_count"] += 1
            st["total_quantity"] += qty
            st["hours_sum"] += hours
            st["total_energy_wh"] += energy_wh

            if vid_str:
                if vid_str not in variant_stats:
                    variant_stats[vid_str] = {
                        "variant_id": vid_str,
                        "appliance_id": aid_str,
                        "appliance_name": display_name,
                        "variant_name": variant_names.get(vid_str, item.get("name") or UNKNOWN_LABEL),
                        "usage_count": 0,
                        "total_energy_wh": 0.0,
                    }
                if vid_str not in seen_variants_in_calc:
                    variant_stats[vid_str]["usage_count"] += 1
                    seen_variants_in_calc.add(vid_str)
                variant_stats[vid_str]["total_energy_wh"] += energy_wh

            if cat_id not in category_stats:
                category_stats[cat_id] = {
                    "category_id": cat_id,
                    "category_name": cat_name,
                    "calculation_count": 0,
                    "item_count": 0,
                    "total_energy_wh": 0.0,
                }
            cst = category_stats[cat_id]
            if cat_id not in seen_cats_in_calc:
                cst["calculation_count"] += 1
                seen_cats_in_calc.add(cat_id)
            cst["item_count"] += 1
            cst["total_energy_wh"] += energy_wh

    top_appliances = []
    for st in sorted(app_stats.values(), key=lambda x: (-x["usage_count"], -x["total_energy_wh"])):
        occ = st["occurrence_count"] or 1
        top_appliances.append({
            "appliance_id": st["appliance_id"],
            "name": st["name"],
            "is_custom": st["is_custom"],
            "usage_count": st["usage_count"],
            "total_quantity": st["total_quantity"],
            "avg_daily_hours": round(st["hours_sum"] / occ, 2),
            "total_energy_wh": round(st["total_energy_wh"], 2),
            "energy_share_pct": round((st["total_energy_wh"] / total_energy_wh) * 100.0, 2) if total_energy_wh > 0 else 0.0,
        })

    variant_usage = sorted(
        [
            {
                **v,
                "total_energy_wh": round(v["total_energy_wh"], 2),
            }
            for v in variant_stats.values()
        ],
        key=lambda x: -x["usage_count"],
    )

    category_share = sorted(
        [
            {
                **c,
                "total_energy_wh": round(c["total_energy_wh"], 2),
                "energy_share_pct": round((c["total_energy_wh"] / total_energy_wh) * 100.0, 2) if total_energy_wh > 0 else 0.0,
            }
            for c in category_stats.values()
        ],
        key=lambda x: -x["total_energy_wh"],
    )

    return {
        "snapshot_coverage": {
            "records_with_snapshot": records_with_snapshot,
            "records_without_snapshot": records_without_snapshot,
            "total_energy_wh": round(total_energy_wh, 2),
        },
        "top_appliances": top_appliances[:25],
        "variant_usage": variant_usage[:25],
        "category_share": category_share,
    }


def get_geography_analytics(filters: AnalyticsFilterParams) -> Dict[str, Any]:
    """Aggregate calculations by Province, City, and SolarZone without guessing unmapped cities/zones."""
    city_lookup = build_city_lookup()
    calc_qs = get_filtered_calculations_qs(filters, city_lookup=city_lookup)

    rows = (
        calc_qs.values("city")
        .annotate(
            calculations_count=Count("id"),
            avg_daily_kwh=Avg("daily_consumption", filter=Q(daily_consumption__gt=0)),
            valid_kwh_count=Count("id", filter=Q(daily_consumption__gt=0)),
            avg_pv_kw=Avg("panel_capacity", filter=Q(panel_capacity__gt=0)),
            valid_pv_count=Count("id", filter=Q(panel_capacity__gt=0)),
            avg_panel_count=Avg("panel_count", filter=Q(panel_count__gt=0)),
            valid_panel_count=Count("id", filter=Q(panel_count__gt=0)),
        )
    )

    by_city: Dict[str, Dict[str, Any]] = {}
    by_province: Dict[str, Dict[str, Any]] = {}
    by_zone: Dict[str, Dict[str, Any]] = {}

    def _merge_bucket(bucket_map: Dict[str, Dict[str, Any]], key: str, base: Dict[str, Any], row: Dict[str, Any]):
        cnt = row["calculations_count"] or 0
        if key not in bucket_map:
            bucket_map[key] = {
                **base,
                "calculations_count": 0,
                "_kwh_sum": 0.0,
                "_kwh_n": 0,
                "_pv_sum": 0.0,
                "_pv_n": 0,
                "_panel_sum": 0.0,
                "_panel_n": 0,
            }
        b = bucket_map[key]
        b["calculations_count"] += cnt
        kwh_n = row["valid_kwh_count"] or 0
        if row["avg_daily_kwh"] is not None and kwh_n > 0:
            b["_kwh_sum"] += float(row["avg_daily_kwh"]) * kwh_n
            b["_kwh_n"] += kwh_n
        pv_n = row["valid_pv_count"] or 0
        if row["avg_pv_kw"] is not None and pv_n > 0:
            b["_pv_sum"] += float(row["avg_pv_kw"]) * pv_n
            b["_pv_n"] += pv_n
        panel_n = row["valid_panel_count"] or 0
        if row["avg_panel_count"] is not None and panel_n > 0:
            b["_panel_sum"] += float(row["avg_panel_count"]) * panel_n
            b["_panel_n"] += panel_n

    for row in rows:
        meta = resolve_city_meta(row["city"], city_lookup)
        city_key = meta["city_id"] or f"raw:{meta['city']}"
        _merge_bucket(
            by_city,
            city_key,
            {
                "city": meta["city"],
                "province": meta["province"],
                "zone_name": meta["zone_name"],
                "zone_status": meta["zone_status"],
                "is_unknown": meta["is_unknown"],
            },
            row,
        )
        prov_key = meta["province_id"] or UNKNOWN_LABEL
        _merge_bucket(
            by_province,
            prov_key,
            {"province": meta["province"], "is_unknown": meta["province_id"] is None},
            row,
        )
        zone_key = meta["zone_id"] or "UNRESOLVED"
        _merge_bucket(
            by_zone,
            zone_key,
            {
                "zone_code": meta["zone_code"],
                "zone_name": meta["zone_name"],
                "zone_status": meta["zone_status"],
            },
            row,
        )

    def _finalize(items: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
        out = []
        for b in items:
            out.append({
                **{k: v for k, v in b.items() if not k.startswith("_")},
                "avg_daily_consumption_wh": round((b["_kwh_sum"] / b["_kwh_n"]) * 1000.0, 2) if b["_kwh_n"] > 0 else None,
                "avg_pv_capacity_kw": round(b["_pv_sum"] / b["_pv_n"], 2) if b["_pv_n"] > 0 else None,
                "avg_panel_count": round(b["_panel_sum"] / b["_panel_n"], 1) if b["_panel_n"] > 0 else None,
            })
        return sorted(out, key=lambda x: -x["calculations_count"])

    return {
        "by_province": _finalize(by_province.values()),
        "by_city": _finalize(by_city.values()),
        "by_zone": _finalize(by_zone.values()),
    }


def _bucket_pv_kw(val: float) -> str:
    if val < 1:
        return "< 1 kW"
    if val < 3:
        return "1 - 3 kW"
    if val < 5:
        return "3 - 5 kW"
    if val < 10:
        return "5 - 10 kW"
    return ">= 10 kW"


def _bucket_panel_count(cnt: int) -> str:
    if cnt <= 2:
        return "1 - 2"
    if cnt <= 5:
        return "3 - 5"
    if cnt <= 10:
        return "6 - 10"
    if cnt <= 20:
        return "11 - 20"
    return "> 20"


def _bucket_battery_ah(val: float) -> str:
    if val < 100:
        return "< 100 Ah"
    if val < 200:
        return "100 - 200 Ah"
    if val < 500:
        return "200 - 500 Ah"
    if val < 1000:
        return "500 - 1000 Ah"
    return ">= 1000 Ah"


def get_capacity_analytics(filters: AnalyticsFilterParams) -> Dict[str, Any]:
    """Analyze recommended PV capacity, panel count, battery capacity, voltage, and panel models."""
    calc_qs = get_filtered_calculations_qs(filters)

    pv_dist: Dict[str, int] = defaultdict(int)
    panel_count_dist: Dict[str, int] = defaultdict(int)
    battery_dist: Dict[str, int] = defaultdict(int)
    voltage_dist: Dict[str, int] = defaultdict(int)
    panel_model_dist: Dict[str, int] = defaultdict(int)
    system_type_dist: Dict[str, int] = defaultdict(int)
    battery_type_dist: Dict[str, int] = defaultdict(int)

    for pv_kw, p_cnt, bat_ah, sys_type, bat_type, details in calc_qs.values_list(
        "panel_capacity",
        "panel_count",
        "battery_capacity",
        "system_type",
        "battery_type",
        "calculation_details",
    ).iterator(chunk_size=1000):
        if pv_kw is not None and pv_kw > 0:
            pv_dist[_bucket_pv_kw(float(pv_kw))] += 1
        if p_cnt is not None and p_cnt > 0:
            panel_count_dist[_bucket_panel_count(int(p_cnt))] += 1
        if bat_ah is not None and bat_ah > 0:
            battery_dist[_bucket_battery_ah(float(bat_ah))] += 1
        system_type_dist[sys_type or UNKNOWN_LABEL] += 1
        battery_type_dist[bat_type or UNKNOWN_LABEL] += 1

        voltage_label = UNKNOWN_LABEL
        panel_label = UNKNOWN_LABEL
        if isinstance(details, dict):
            bat_block = details.get("battery")
            if isinstance(bat_block, dict) and bat_block.get("nominal_voltage_v"):
                voltage_label = f"{bat_block['nominal_voltage_v']}V"
            sol_block = details.get("solar")
            if isinstance(sol_block, dict) and sol_block.get("panel_model_name"):
                panel_label = str(sol_block["panel_model_name"])
        voltage_dist[voltage_label] += 1
        panel_model_dist[panel_label] += 1

    def _to_list(d: Dict[str, int], order: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        if order:
            return [{"label": k, "count": d.get(k, 0)} for k in order if d.get(k, 0) > 0]
        return [{"label": k, "count": v} for k, v in sorted(d.items(), key=lambda x: -x[1])]

    return {
        "pv_capacity_distribution": _to_list(pv_dist, ["< 1 kW", "1 - 3 kW", "3 - 5 kW", "5 - 10 kW", ">= 10 kW"]),
        "panel_count_distribution": _to_list(panel_count_dist, ["1 - 2", "3 - 5", "6 - 10", "11 - 20", "> 20"]),
        "battery_capacity_distribution": _to_list(battery_dist, ["< 100 Ah", "100 - 200 Ah", "200 - 500 Ah", "500 - 1000 Ah", ">= 1000 Ah"]),
        "system_voltage_distribution": _to_list(voltage_dist),
        "panel_model_distribution": _to_list(panel_model_dist),
        "system_type_distribution": _to_list(system_type_dist),
        "battery_type_distribution": _to_list(battery_type_dist),
    }


def get_calculations_queryset(
    filters: AnalyticsFilterParams,
    ordering: str = "-created_at",
) -> QuerySet[CalculationHistory]:
    """Return filtered, sorted CalculationHistory queryset for admin table (no user PII)."""
    if ordering not in VALID_ORDERINGS:
        raise ValidationError({"ordering": f"Invalid ordering field '{ordering}'."})
    qs = get_filtered_calculations_qs(filters)
    return qs.only(
        "id",
        "created_at",
        "city",
        "daily_consumption",
        "panel_capacity",
        "panel_count",
        "battery_capacity",
        "battery_type",
        "system_type",
        "appliances",
        "calculation_details",
    ).order_by(ordering)


def get_filter_options() -> Dict[str, Any]:
    """Return available filter options from active catalog and calculation history."""
    provinces = [
        {"id": str(p.id), "name": p.name, "name_en": p.name_en}
        for p in Province.objects.filter(is_active=True).order_by("name")
    ]
    cities = [
        {
            "id": str(c.id),
            "name": c.name,
            "name_en": c.name_en,
            "province_id": str(c.province_id),
            "zone_id": str(c.zone_id) if c.zone_id else None,
        }
        for c in City.objects.filter(is_active=True).order_by("name")
    ]
    zones = [
        {"id": str(z.id), "code": z.code, "display_name": z.display_name}
        for z in SolarZone.objects.filter(is_active=True).order_by("display_order", "code")
    ]
    categories = [
        {"id": str(cat.id), "name": cat.name, "name_en": cat.name_en}
        for cat in ApplianceCategory.objects.filter(is_active=True).order_by("display_order", "name")
    ]
    appliances = [
        {
            "id": str(app.id),
            "name": app.name,
            "name_en": app.name_en,
            "category_id": str(app.category_id) if app.category_id else None,
        }
        for app in Appliance.objects.filter(is_active=True).order_by("display_order", "name")
    ]
    panel_models = sorted(
        {
            p.model_name
            for p in SolarPanel.objects.filter(is_active=True).only("model_name")
            if p.model_name
        }
    )
    return {
        "provinces": provinces,
        "cities": cities,
        "zones": zones,
        "categories": categories,
        "appliances": appliances,
        "panel_models": panel_models,
        "system_types": [{"value": k, "label": v} for k, v in CalculationHistory.SYSTEM_TYPE_CHOICES],
        "battery_types": [{"value": k, "label": v} for k, v in CalculationHistory.BATTERY_TYPE_CHOICES],
    }
