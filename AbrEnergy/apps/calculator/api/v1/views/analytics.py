"""
Phase 19 — Admin Analytics, Business Intelligence & Excel Export API Views.
All endpoints enforce server-side RBAC (`IsAnalyticsViewer`) and never expose user PII.
"""

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response

from apps.calculator.analytics_excel import build_analytics_excel
from apps.calculator.analytics_service import (
    TEHRAN_TZ,
    _extract_snapshot_items,
    build_city_lookup,
    get_appliances_analytics,
    get_calculations_queryset,
    get_capacity_analytics,
    get_filter_options,
    get_geography_analytics,
    get_overview_analytics,
    get_trends_analytics,
    parse_analytics_filters,
    resolve_city_meta,
)
from apps.core.services import log_activity
from apps.core.throttles import AnalyticsExportRateThrottle
from apps.users.api.v1.permissions import IsAnalyticsViewer


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
def analytics_overview(request):
    filters = parse_analytics_filters(request.query_params)
    return Response(get_overview_analytics(filters))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
def analytics_trends(request):
    filters = parse_analytics_filters(request.query_params)
    granularity = (request.query_params.get("granularity") or "daily").strip().lower()
    return Response(get_trends_analytics(filters, granularity=granularity))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
def analytics_appliances(request):
    filters = parse_analytics_filters(request.query_params)
    return Response(get_appliances_analytics(filters))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
def analytics_geography(request):
    filters = parse_analytics_filters(request.query_params)
    return Response(get_geography_analytics(filters))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
def analytics_capacity(request):
    filters = parse_analytics_filters(request.query_params)
    return Response(get_capacity_analytics(filters))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
def analytics_filters(request):
    return Response(get_filter_options())


class AdminAnalyticsCalculationsView(generics.ListAPIView):
    """
    Paginated, sortable, PII-free calculation history table for Admin Analytics.
    """
    permission_classes = [permissions.IsAuthenticated, IsAnalyticsViewer]

    def list(self, request, *args, **kwargs):
        filters = parse_analytics_filters(request.query_params)
        ordering = (request.query_params.get("ordering") or "-created_at").strip()
        qs = get_calculations_queryset(filters, ordering=ordering)
        page = self.paginate_queryset(qs)
        city_lookup = build_city_lookup()
        rows = page if page is not None else qs

        results = []
        for calc in rows:
            meta = resolve_city_meta(calc.city, city_lookup)
            snapshot_items = _extract_snapshot_items(calc.appliances, calc.calculation_details)
            app_count = len(snapshot_items) if snapshot_items else 0
            kwh = float(calc.daily_consumption or 0)
            panel_model = None
            if isinstance(calc.calculation_details, dict):
                sol = calc.calculation_details.get("solar")
                if isinstance(sol, dict):
                    panel_model = sol.get("panel_model_name")
            results.append({
                "id": str(calc.id),
                "created_at": calc.created_at.astimezone(TEHRAN_TZ).strftime("%Y-%m-%d %H:%M:%S"),
                "city": meta["city"],
                "province": meta["province"],
                "zone_name": meta["zone_name"],
                "appliance_count": app_count,
                "daily_consumption_wh": round(kwh * 1000.0, 2),
                "daily_consumption_kwh": round(kwh, 2),
                "panel_capacity_kw": float(calc.panel_capacity or 0),
                "panel_count": int(calc.panel_count or 0),
                "panel_model": panel_model,
                "battery_capacity_ah": float(calc.battery_capacity or 0),
                "battery_type": calc.battery_type,
                "system_type": calc.system_type,
                "status": "completed",
            })

        if page is not None:
            return self.get_paginated_response(results)
        return Response({"count": len(results), "results": results})


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated, IsAnalyticsViewer])
@throttle_classes([AnalyticsExportRateThrottle])
def analytics_export_excel(request):
    filters = parse_analytics_filters(request.query_params)
    xlsx_bytes = build_analytics_excel(filters)

    try:
        log_activity(
            user=request.user,
            action="create",
            model_name="AnalyticsExport",
            object_id="xlsx",
            object_repr="Admin Analytics Excel Export",
            changes={"filters": filters.to_metadata_dict()},
            ip_address=request.META.get("REMOTE_ADDR"),
            user_agent=(request.META.get("HTTP_USER_AGENT") or "")[:500],
        )
    except Exception:
        # Never break export if activity log fails
        pass

    ts = timezone.now().astimezone(TEHRAN_TZ).strftime("%Y%m%d_%H%M%S")
    filename = f"abarenergy_analytics_{ts}.xlsx"
    response = HttpResponse(
        xlsx_bytes,
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    response["Cache-Control"] = "no-store"
    return response
