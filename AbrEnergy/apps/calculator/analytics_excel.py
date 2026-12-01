"""
Phase 19 — Streaming Excel Export Service for Admin Analytics.

Uses openpyxl write-only mode for low memory usage, enforces formula-injection
sanitization on every string cell, and excludes all user PII.
"""

from __future__ import annotations

from io import BytesIO
from typing import Any, Dict, List

from django.utils import timezone
from openpyxl import Workbook

from apps.calculator.analytics_service import (
    TEHRAN_TZ,
    UNKNOWN_LABEL,
    AnalyticsFilterParams,
    _extract_snapshot_items,
    build_city_lookup,
    get_appliances_analytics,
    get_calculations_queryset,
    get_capacity_analytics,
    get_geography_analytics,
    get_overview_analytics,
    resolve_city_meta,
)

MAX_EXPORT_ROWS = 10000
FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_excel_cell(value: Any) -> Any:
    """Prevent CSV/Excel formula injection on string cells."""
    if value is None:
        return ""
    if isinstance(value, str):
        stripped = value.lstrip(" ")
        if stripped and stripped[0] in FORMULA_PREFIXES:
            return f"'{value}"
        return value
    return value


def _append_sanitized_row(ws: Any, row: List[Any]) -> None:
    ws.append([sanitize_excel_cell(cell) for cell in row])


def build_analytics_excel(filters: AnalyticsFilterParams) -> bytes:
    """Generate a multi-sheet .xlsx workbook reflecting the active analytics filters."""
    wb = Workbook(write_only=True)

    overview = get_overview_analytics(filters)
    appliances_data = get_appliances_analytics(filters)
    geo_data = get_geography_analytics(filters)
    capacity_data = get_capacity_analytics(filters)
    city_lookup = build_city_lookup()
    calc_qs = get_calculations_queryset(filters, ordering="-created_at")

    # 1. Executive Summary
    ws_summary = wb.create_sheet(title="Executive Summary")
    _append_sanitized_row(ws_summary, ["Metric", "Status", "Value", "Unit", "Previous Value", "Delta (%)", "Notes"])
    for key, kpi in overview["kpis"].items():
        _append_sanitized_row(ws_summary, [
            key,
            kpi.get("status", "AVAILABLE"),
            kpi.get("value") if kpi.get("value") is not None else "UNAVAILABLE",
            kpi.get("unit", ""),
            kpi.get("previous_value") if kpi.get("previous_value") is not None else "",
            kpi.get("delta_pct") if kpi.get("delta_pct") is not None else "",
            kpi.get("reason", ""),
        ])

    # 2. Calculations (no PII, capped at MAX_EXPORT_ROWS)
    ws_calc = wb.create_sheet(title="Calculations")
    _append_sanitized_row(ws_calc, [
        "Calculation ID",
        "Date (Asia/Tehran)",
        "City",
        "Province",
        "Appliance Count",
        "Daily Consumption (Wh/day)",
        "Daily Consumption (kWh/day)",
        "Recommended PV Capacity (kW)",
        "Panel Count",
        "Battery Capacity (Ah)",
        "Battery Type",
        "System Type",
        "Status",
    ])
    exported_rows = 0
    truncated = False
    for calc in calc_qs.iterator(chunk_size=1000):
        if exported_rows >= MAX_EXPORT_ROWS:
            truncated = True
            break
        meta = resolve_city_meta(calc.city, city_lookup)
        local_dt = calc.created_at.astimezone(TEHRAN_TZ).strftime("%Y-%m-%d %H:%M:%S")
        snapshot_items = _extract_snapshot_items(calc.appliances, calc.calculation_details)
        app_count = len(snapshot_items) if snapshot_items else 0
        kwh = float(calc.daily_consumption or 0)
        wh = round(kwh * 1000.0, 2)
        _append_sanitized_row(ws_calc, [
            str(calc.id),
            local_dt,
            meta["city"],
            meta["province"],
            app_count,
            wh,
            round(kwh, 2),
            float(calc.panel_capacity or 0),
            int(calc.panel_count or 0),
            float(calc.battery_capacity or 0),
            calc.battery_type or UNKNOWN_LABEL,
            calc.system_type or UNKNOWN_LABEL,
            "completed",
        ])
        exported_rows += 1

    # 3. Appliance Usage
    ws_app = wb.create_sheet(title="Appliance Usage")
    _append_sanitized_row(ws_app, [
        "Appliance Name",
        "Source",
        "Calculations Count",
        "Total Quantity",
        "Avg Daily Hours (h/day)",
        "Total Energy (Wh/day)",
        "Energy Share (%)",
    ])
    for item in appliances_data["top_appliances"]:
        _append_sanitized_row(ws_app, [
            item["name"],
            "Custom" if item["is_custom"] else "Catalog Snapshot",
            item["usage_count"],
            item["total_quantity"],
            item["avg_daily_hours"],
            item["total_energy_wh"],
            item["energy_share_pct"],
        ])

    # 4. Geographic Analysis
    ws_geo = wb.create_sheet(title="Geographic Analysis")
    _append_sanitized_row(ws_geo, [
        "Level",
        "Name",
        "Province / Zone",
        "Zone Status",
        "Calculations Count",
        "Avg Daily Consumption (Wh/day)",
        "Avg PV Capacity (kW)",
        "Avg Panel Count",
    ])
    for p in geo_data["by_province"]:
        _append_sanitized_row(ws_geo, [
            "Province",
            p["province"],
            "",
            "",
            p["calculations_count"],
            p["avg_daily_consumption_wh"],
            p["avg_pv_capacity_kw"],
            p["avg_panel_count"],
        ])
    for c in geo_data["by_city"]:
        _append_sanitized_row(ws_geo, [
            "City",
            c["city"],
            f"{c['province']} | {c['zone_name']}",
            c["zone_status"],
            c["calculations_count"],
            c["avg_daily_consumption_wh"],
            c["avg_pv_capacity_kw"],
            c["avg_panel_count"],
        ])

    # 5. System Capacity
    ws_cap = wb.create_sheet(title="System Capacity")
    _append_sanitized_row(ws_cap, ["Dimension", "Bucket / Label", "Calculations Count"])
    for dim_key, dim_label in [
        ("pv_capacity_distribution", "PV Capacity (kW)"),
        ("panel_count_distribution", "Panel Count"),
        ("battery_capacity_distribution", "Battery Capacity (Ah)"),
        ("system_voltage_distribution", "System Voltage (V)"),
        ("panel_model_distribution", "Panel Model"),
        ("system_type_distribution", "System Type"),
        ("battery_type_distribution", "Battery Type"),
    ]:
        for row in capacity_data[dim_key]:
            _append_sanitized_row(ws_cap, [dim_label, row["label"], row["count"]])

    # 6. Metadata
    ws_meta = wb.create_sheet(title="Metadata")
    generated_at = timezone.now().astimezone(TEHRAN_TZ).strftime("%Y-%m-%d %H:%M:%S %z")
    _append_sanitized_row(ws_meta, ["Field", "Value"])
    _append_sanitized_row(ws_meta, ["Generated At", generated_at])
    _append_sanitized_row(ws_meta, ["Timezone", "Asia/Tehran"])
    _append_sanitized_row(ws_meta, ["Exported Calculation Rows", exported_rows])
    _append_sanitized_row(ws_meta, ["Row Limit Applied", f"Yes (max {MAX_EXPORT_ROWS})" if truncated else "No"])
    _append_sanitized_row(ws_meta, ["Records With Appliance Snapshot", appliances_data["snapshot_coverage"]["records_with_snapshot"]])
    _append_sanitized_row(ws_meta, ["Records Without Appliance Snapshot", appliances_data["snapshot_coverage"]["records_without_snapshot"]])
    for fk, fv in filters.to_metadata_dict().items():
        _append_sanitized_row(ws_meta, [f"Filter: {fk}", fv if fv is not None else "All"])

    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()
