import uuid
from decimal import Decimal
from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import HttpResponse
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.calculator.models import CalculationHistory
from apps.calculator.calculator import calculate_off_grid
from apps.calculator.services import calculate_solar_system
from apps.calculator.session import (
    check_history_ownership,
    get_or_create_anonymous_session,
    get_valid_session_id,
    set_anonymous_session_cookie,
)
from apps.calculator.gamification import (
    evaluate_calculation_achievements,
    get_or_create_progress,
    get_progress_summary,
    handle_level_up_notification,
)
from apps.calculator.environmental import get_documented_environmental_impact
from apps.calculator.pdf_service import generate_calculation_pdf
from apps.calculator.api.v1.serializers.calculator import (
    SolarEngineeringCalculateSerializer,
    CalculatorInputSerializer,
    CalculatorResultSerializer,
    CalculationHistoryListSerializer,
    CalculationHistoryDetailSerializer,
)
from apps.users.api.v1.permissions import IsAdminUser


def json_safe(obj):
    """Recursively convert Decimals to floats/ints for JSONField storage."""
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, dict):
        return {k: json_safe(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [json_safe(x) for x in obj]
    return obj


def _resolve_solar_panel(data):
    """Resolve active SolarPanel from panel_id or fallback to default panel."""
    from rest_framework.exceptions import ValidationError
    from apps.calculator.models import SolarPanel

    panel_id = data.get("panel_id")
    if panel_id:
        panel = SolarPanel.objects.filter(id=panel_id, is_active=True).first()
        if not panel:
            raise ValidationError({"panel_id": f"Solar panel '{panel_id}' was not found or is inactive."})
        panel_rated_power_w = panel.rated_power_w
    else:
        panel = SolarPanel.get_default_panel()
        panel_rated_power_w = data.get("panel_rated_power_w") or (panel.rated_power_w if panel else Decimal("620.00"))

    return {
        "panel_rated_power_w": panel_rated_power_w,
        "panel_model_name": panel.model_name if panel else "AE-620M",
        "panel_name": panel.name if panel else "پنل مونوکریستال ۶۲۰ وات AbarEnergy",
        "panel_brand": panel.brand if panel else "AbarEnergy",
    }


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def solar_calculate(request):
    """
    Authoritative Solar Calculator endpoint for Phase 13, 16, & 17.1.
    Accepts catalog appliance references (or legacy/custom loads), PSH, autonomy days, battery chemistry, and optional panel settings.
    Returns complete breakdown, formula steps, units, panel sizing recommendations, and assumptions.
    """
    serializer = SolarEngineeringCalculateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    panel_info = _resolve_solar_panel(data)

    result = calculate_solar_system(
        appliances=data["appliances"],
        psh=data["psh"],
        autonomy_days=data["autonomy_days"],
        battery_type=data["battery_type"],
        **panel_info,
    )

    auth_user = request.user if request.user.is_authenticated else None
    if auth_user is not None:
        session_id = None
        new_anon_cookie = None
    else:
        anon_session, new_anon_cookie = get_or_create_anonymous_session(request)
        session_id = str(anon_session.id) if anon_session else None

    history_id = None
    if data.get("save_history", False):
        calculation = CalculationHistory.objects.create(
            user=auth_user,
            session_id=session_id,
            city=data.get("city", ""),
            daily_consumption=result["energy"]["total_energy_kwh"],
            irradiation=data["psh"],
            battery_type=data["battery_type"],
            system_type="off_grid",
            panel_capacity=result["solar"]["required_panel_power_kw"],
            panel_count=result["solar"]["panel_count"],
            battery_capacity=result["battery"]["battery_capacity_ah"],
            inverter_power=Decimal("0.00"),
            estimated_cost=Decimal("0"),
            roi_years=Decimal("0.0"),
            appliances=json_safe(data["appliances"]),
            autonomy_days=data["autonomy_days"],
            calculation_details=json_safe(result),
        )
        history_id = str(calculation.id)

    prev_progress = get_or_create_progress(user=auth_user, session_id=session_id, lock=False)
    prev_level = prev_progress.level if prev_progress else 1

    newly_unlocked = evaluate_calculation_achievements(
        user=auth_user,
        session_id=session_id,
        validated_appliances=data["appliances"],
        calc_result=result,
    )
    gamification = get_progress_summary(user=auth_user, session_id=session_id)
    gamification["newly_unlocked"] = newly_unlocked
    gamification["level_up"] = handle_level_up_notification(
        user=auth_user,
        session_id=session_id,
        previous_level=prev_level,
        progress_summary=gamification,
    )

    environmental_impact = get_documented_environmental_impact(
        result.get("energy", {}).get("total_energy_kwh")
    )
    from apps.calculator.output_presenter import bucket_visual_panel_count, get_public_psh_zone
    psh_zone = get_public_psh_zone(data["psh"])
    visual_panel_count = bucket_visual_panel_count(result.get("solar", {}).get("panel_count"))

    response_data = {
        "success": True,
        **result,
        "history_id": history_id,
        "gamification": gamification,
        "environmental_impact": environmental_impact,
        "psh_zone": psh_zone,
        "visual_panel_count": visual_panel_count,
    }
    response = Response(response_data, status=status.HTTP_200_OK)
    if new_anon_cookie:
        set_anonymous_session_cookie(response, new_anon_cookie)
    return response


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def export_calculation_pdf(request):
    """
    Export calculation results as a downloadable, branded PDF report.
    Accepts validated calculation inputs (appliances + solar parameters) or a server-persisted history_id.
    """
    data = request.data
    # If appliances provided, always validate and compute via the authoritative serializer
    if "appliances" in data:
        serializer = SolarEngineeringCalculateSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        vdata = serializer.validated_data

        panel_info = _resolve_solar_panel(vdata)

        calc_result = calculate_solar_system(
            appliances=vdata["appliances"],
            psh=vdata["psh"],
            autonomy_days=vdata["autonomy_days"],
            battery_type=vdata["battery_type"],
            **panel_info,
        )
        if vdata.get("city"):
            calc_result["city"] = vdata["city"]
    elif "history_id" in data:
        try:
            hist = CalculationHistory.objects.get(id=data["history_id"])
            if not check_history_ownership(request, hist):
                return Response({"error": "Calculation history record not found."}, status=status.HTTP_404_NOT_FOUND)
            if hist.calculation_details:
                calc_result = dict(hist.calculation_details)
                if "appliances" not in calc_result and hist.appliances:
                    calc_result["appliances"] = hist.appliances
                if "city" not in calc_result and hist.city:
                    calc_result["city"] = hist.city
            else:
                calc_result = calculate_solar_system(
                    appliances=[{
                        "name": "General Load",
                        "power_w": Decimal("1000"),
                        "quantity": 1,
                        "usage_hours": hist.daily_consumption,
                    }],
                    psh=hist.irradiation,
                    autonomy_days=hist.autonomy_days or Decimal("1.0"),
                    battery_type="lithium" if hist.battery_type == "lithium" else "lead_acid",
                )
        except (CalculationHistory.DoesNotExist, ValueError, DjangoValidationError):
            return Response({"error": "Calculation history record not found."}, status=status.HTTP_404_NOT_FOUND)
    else:
        return Response(
            {"error": "Please provide either appliances with calculation parameters or a valid history_id."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    lang = str(data.get("lang") or request.query_params.get("lang") or "fa").strip().lower()
    if lang not in ("fa", "en", "ar"):
        lang = "fa"

    pdf_bytes = generate_calculation_pdf(calc_result, lang=lang)

    response = HttpResponse(pdf_bytes, content_type="application/pdf")
    filename = "AbarEnergy_Solar_Calculation_Report.pdf"
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def off_grid_calculate(request):
    """
    Legacy off-grid calculation endpoint.
    Maintains 100% backward compatibility for existing callers.
    """
    if "appliances" in request.data:
        return solar_calculate(request)

    serializer = CalculatorInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    result = calculate_off_grid(
        daily_consumption=data["daily_consumption"],
        irradiation=data["irradiation"],
        battery_type=data["battery_type"],
        city=data.get("city", "Tehran"),
    )

    auth_user = request.user if request.user.is_authenticated else None
    if auth_user is not None:
        sid = None
        new_anon_cookie = None
    else:
        anon_session, new_anon_cookie = get_or_create_anonymous_session(request)
        sid = str(anon_session.id) if anon_session else None

    calculation = CalculationHistory.objects.create(
        user=auth_user,
        session_id=sid,
        city=data.get("city", "Tehran"),
        daily_consumption=data["daily_consumption"],
        irradiation=data["irradiation"],
        battery_type=data["battery_type"],
        system_type=data["system_type"],
        **result,
    )

    response = Response(
        {
            "result": result,
            "history_id": str(calculation.id),
        },
        status=status.HTTP_200_OK,
    )
    if new_anon_cookie:
        set_anonymous_session_cookie(response, new_anon_cookie)
    return response


class CalculationHistoryView(generics.ListAPIView):
    serializer_class = CalculationHistoryListSerializer

    def get_queryset(self):
        base_qs = CalculationHistory.objects.prefetch_related("energy_cards").order_by("-created_at", "id")
        if self.request.user.is_authenticated:
            return base_qs.filter(user=self.request.user)
        session_id = get_valid_session_id(self.request)
        if session_id:
            return base_qs.filter(user__isnull=True, session_id=session_id)
        return CalculationHistory.objects.none()


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def calculation_history_detail(request, pk):
    """Retrieve a single CalculationHistory record enforcing user or AnonymousSession ownership."""
    try:
        hist = CalculationHistory.objects.prefetch_related("energy_cards").get(id=pk)
    except (CalculationHistory.DoesNotExist, ValueError, DjangoValidationError):
        return Response({"error": "Calculation history record not found."}, status=status.HTTP_404_NOT_FOUND)

    if not check_history_ownership(request, hist):
        return Response({"error": "Calculation history record not found."}, status=status.HTTP_404_NOT_FOUND)

    serializer = CalculationHistoryDetailSerializer(hist)
    return Response(serializer.data, status=status.HTTP_200_OK)


class AdminCalculationHistoryView(generics.ListAPIView):
    serializer_class = CalculationHistoryListSerializer
    permission_classes = [IsAdminUser]
    queryset = CalculationHistory.objects.select_related("user").prefetch_related("energy_cards").order_by("-created_at", "id")
