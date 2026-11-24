import uuid
from decimal import Decimal
from django.http import HttpResponse
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.calculator.models import CalculationHistory
from apps.calculator.calculator import calculate_off_grid
from apps.calculator.services import calculate_solar_system
from apps.calculator.pdf_service import generate_calculation_pdf
from apps.calculator.api.v1.serializers.calculator import (
    SolarEngineeringCalculateSerializer,
    CalculatorInputSerializer,
    CalculatorResultSerializer,
    CalculationHistoryListSerializer,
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


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def solar_calculate(request):
    """
    Authoritative Solar Calculator endpoint for Phase 13.
    Accepts appliances list, PSH, autonomy days, battery chemistry.
    Returns complete breakdown, formula steps, units, and assumptions.
    """
    serializer = SolarEngineeringCalculateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    result = calculate_solar_system(
        appliances=data["appliances"],
        psh=data["psh"],
        autonomy_days=data["autonomy_days"],
        battery_type=data["battery_type"],
    )

    history_id = None
    if data.get("save_history", False):
        calculation = CalculationHistory.objects.create(
            user=request.user if request.user.is_authenticated else None,
            session_id=request.headers.get("X-Session-ID", str(uuid.uuid4())),
            city=data.get("city", ""),
            daily_consumption=result["energy"]["total_energy_kwh"],
            irradiation=data["psh"],
            battery_type=data["battery_type"],
            system_type="off_grid",
            panel_capacity=result["solar"]["required_panel_power_kw"],
            panel_count=0,
            battery_capacity=result["battery"]["battery_capacity_ah"],
            inverter_power=Decimal("0.00"),
            estimated_cost=Decimal("0"),
            roi_years=Decimal("0.0"),
            appliances=json_safe(data["appliances"]),
            autonomy_days=data["autonomy_days"],
            calculation_details=json_safe(result),
        )
        history_id = str(calculation.id)

    response_data = {
        "success": True,
        **result,
        "history_id": history_id,
    }
    return Response(response_data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def export_calculation_pdf(request):
    """
    Export calculation results as a downloadable, branded PDF report.
    Accepts direct calculation inputs or precomputed results.
    """
    data = request.data
    # If appliances provided, compute calculation
    if "appliances" in data and "psh" in data and "battery_type" in data:
        serializer = SolarEngineeringCalculateSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        vdata = serializer.validated_data
        calc_result = calculate_solar_system(
            appliances=vdata["appliances"],
            psh=vdata["psh"],
            autonomy_days=vdata["autonomy_days"],
            battery_type=vdata["battery_type"],
        )
    elif "energy" in data and "solar" in data and "battery" in data:
        calc_result = data
    elif "history_id" in data:
        try:
            hist = CalculationHistory.objects.get(id=data["history_id"])
            if hist.calculation_details:
                calc_result = hist.calculation_details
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
        except CalculationHistory.DoesNotExist:
            return Response({"error": "Calculation history record not found."}, status=status.HTTP_404_NOT_FOUND)
    else:
        return Response(
            {"error": "Please provide either appliances with calculation parameters or a valid history_id."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    pdf_bytes = generate_calculation_pdf(calc_result)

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

    calculation = CalculationHistory.objects.create(
        user=request.user if request.user.is_authenticated else None,
        session_id=request.headers.get("X-Session-ID", str(uuid.uuid4())),
        city=data.get("city", "Tehran"),
        daily_consumption=data["daily_consumption"],
        irradiation=data["irradiation"],
        battery_type=data["battery_type"],
        system_type=data["system_type"],
        **result,
    )

    return Response(
        {
            "result": result,
            "history_id": str(calculation.id),
        },
        status=status.HTTP_200_OK,
    )


class CalculationHistoryView(generics.ListAPIView):
    serializer_class = CalculationHistoryListSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return CalculationHistory.objects.filter(user=self.request.user)
        session_id = self.request.headers.get("X-Session-ID", "")
        if session_id:
            return CalculationHistory.objects.filter(session_id=session_id)
        return CalculationHistory.objects.none()


class AdminCalculationHistoryView(generics.ListAPIView):
    serializer_class = CalculationHistoryListSerializer
    permission_classes = [IsAdminUser]
    queryset = CalculationHistory.objects.select_related("user").all()
