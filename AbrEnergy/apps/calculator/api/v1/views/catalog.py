from rest_framework import generics, permissions, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from django.db.models import Count, Prefetch, Q

from apps.calculator.models import (
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    CalculationHistory,
    SolarZone,
    Province,
    City,
    SolarPanel,
)
from apps.calculator.api.v1.serializers.catalog import (
    ApplianceCategorySerializer,
    ApplianceSerializer,
    ApplianceVariantSerializer,
    SolarZoneSerializer,
    ProvinceSerializer,
    CitySerializer,
    CityImportSerializer,
    SolarPanelSerializer,
)
from apps.calculator.city_import_service import import_iran_cities, DEFAULT_EXCEL_PATH
from apps.users.api.v1.permissions import IsAdminUser, IsEngineer, IsStaffOrAnalyst


class IsCalculatorAdmin(permissions.BasePermission):
    """
    Admins (Super Admin, Website Admin) and Engineers can manage calculator zones and cities.
    Analysts have read-only access.
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.role in ["super_admin", "website_admin", "engineer"]:
            return True
        if request.user.role == "analyst":
            return request.method in permissions.SAFE_METHODS
        return False


class IsCalculatorCatalogAdmin(permissions.BasePermission):
    """
    Admins (Super Admin, Website Admin), Engineers, and Product Managers can manage
    calculator catalog items (appliances, categories, variants, solar panels, achievements).
    Analysts have read-only access.
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.role in ["super_admin", "website_admin", "engineer", "product_manager"]:
            return True
        if request.user.role == "analyst":
            return request.method in permissions.SAFE_METHODS
        return False


# ==============================================================================
# Admin Appliance Management Views
# ==============================================================================

class AdminApplianceListCreateView(generics.ListCreateAPIView):
    serializer_class = ApplianceSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["category", "is_active"]
    search_fields = ["name", "name_en", "name_ar", "category_name", "subcategory", "model_or_variant"]
    ordering_fields = ["display_order", "created_at", "name", "default_power_w"]
    ordering = ["display_order", "-created_at", "id"]

    def get_queryset(self):
        qs = Appliance.objects.select_related("category").prefetch_related("variants")
        is_complete_param = self.request.query_params.get("is_complete")
        if is_complete_param is not None:
            if is_complete_param.lower() in ["true", "1"]:
                qs = qs.filter(default_power_w__isnull=False, default_daily_hours__isnull=False)
            elif is_complete_param.lower() in ["false", "0"]:
                qs = qs.filter(Q(default_power_w__isnull=True) | Q(default_daily_hours__isnull=True))
        return qs


class AdminApplianceDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Appliance.objects.select_related("category").prefetch_related("variants")
    serializer_class = ApplianceSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]

    def destroy(self, request, *args, **kwargs):
        with transaction.atomic():
            instance = self.get_object()
            q = Q(appliances__icontains=str(instance.id))
            for variant_id in instance.variants.values_list("id", flat=True):
                q = q | Q(appliances__icontains=str(variant_id))
            if CalculationHistory.objects.filter(q).exists():
                return Response(
                    {"detail": "این دستگاه در تاریخچه محاسبات استفاده شده است و امکان حذف فیزیکی آن وجود ندارد. می‌توانید آن را غیرفعال کنید."},
                    status=status.HTTP_409_CONFLICT,
                )
            return super().destroy(request, *args, **kwargs)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorCatalogAdmin])
def toggle_appliance_active(request, pk):
    try:
        appliance = Appliance.objects.get(pk=pk)
    except Appliance.DoesNotExist:
        return Response({"detail": "دستگاه مورد نظر یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    appliance.is_active = not appliance.is_active
    appliance.save(update_fields=["is_active", "updated_at"])
    return Response({
        "id": str(appliance.id),
        "is_active": appliance.is_active,
        "message": "وضعیت دستگاه با موفقیت به‌روزرسانی شد.",
    })


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorCatalogAdmin])
def add_appliance_variant(request, pk):
    try:
        appliance = Appliance.objects.get(pk=pk)
    except Appliance.DoesNotExist:
        return Response({"detail": "دستگاه مادر یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    data = request.data.copy()
    data["appliance"] = appliance.id
    serializer = ApplianceVariantSerializer(data=data)
    serializer.is_valid(raise_exception=True)
    variant = serializer.save()
    return Response(ApplianceVariantSerializer(variant).data, status=status.HTTP_201_CREATED)


class AdminApplianceVariantDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = ApplianceVariant.objects.select_related("appliance")
    serializer_class = ApplianceVariantSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]

    def destroy(self, request, *args, **kwargs):
        with transaction.atomic():
            instance = self.get_object()
            if CalculationHistory.objects.filter(appliances__icontains=str(instance.id)).exists():
                return Response(
                    {"detail": "این گونه دستگاه در تاریخچه محاسبات استفاده شده است و امکان حذف فیزیکی آن وجود ندارد. می‌توانید آن را غیرفعال کنید."},
                    status=status.HTTP_409_CONFLICT,
                )
            return super().destroy(request, *args, **kwargs)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorCatalogAdmin])
def toggle_variant_active(request, pk):
    try:
        variant = ApplianceVariant.objects.get(pk=pk)
    except ApplianceVariant.DoesNotExist:
        return Response({"detail": "مدل/گونه دستگاه یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    variant.is_active = not variant.is_active
    variant.save(update_fields=["is_active", "updated_at"])
    return Response({
        "id": str(variant.id),
        "is_active": variant.is_active,
        "message": "وضعیت مدل دستگاه تغییر یافت.",
    })


# ==============================================================================
# Admin Appliance Category Views
# ==============================================================================

class AdminApplianceCategoryListCreateView(generics.ListCreateAPIView):
    queryset = ApplianceCategory.objects.annotate(annotated_appliances_count=Count("appliances"))
    serializer_class = ApplianceCategorySerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "name_en", "name_ar", "slug"]
    ordering = ["display_order", "name"]


class AdminApplianceCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = ApplianceCategory.objects.all()
    serializer_class = ApplianceCategorySerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]

    def destroy(self, request, *args, **kwargs):
        with transaction.atomic():
            instance = self.get_object()
            for app_id in instance.appliances.values_list("id", flat=True):
                if CalculationHistory.objects.filter(appliances__icontains=str(app_id)).exists():
                    return Response(
                        {"detail": "تجهیزات این دسته‌بندی در تاریخچه محاسبات استفاده شده‌اند و امکان حذف فیزیکی آن وجود ندارد."},
                        status=status.HTTP_409_CONFLICT,
                    )
            return super().destroy(request, *args, **kwargs)


# ==============================================================================
# Admin Solar Radiation Zone Views
# ==============================================================================

class AdminSolarZoneListCreateView(generics.ListCreateAPIView):
    queryset = SolarZone.objects.annotate(annotated_cities_count=Count("cities"))
    serializer_class = SolarZoneSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "display_name", "code", "description"]
    ordering = ["display_order", "code", "id"]


class AdminSolarZoneDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SolarZone.objects.all()
    serializer_class = SolarZoneSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]


# ==============================================================================
# Admin Province and City Views
# ==============================================================================

class AdminProvinceListView(generics.ListAPIView):
    queryset = Province.objects.annotate(annotated_cities_count=Count("cities"))
    serializer_class = ProvinceSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "name_en", "slug"]
    ordering = ["name"]
    pagination_class = None  # Always return full list of 31 provinces


class AdminCityListCreateView(generics.ListCreateAPIView):
    serializer_class = CitySerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["province", "zone", "is_active"]
    search_fields = ["name", "name_en", "province__name"]
    ordering_fields = ["name", "province__name", "psh", "created_at"]
    ordering = ["province__name", "name", "id"]

    def get_queryset(self):
        qs = City.objects.select_related("province", "zone")
        unassigned_only = self.request.query_params.get("unassigned_zone")
        if unassigned_only in ["true", "1"]:
            qs = qs.filter(zone__isnull=True)
        return qs


class AdminCityDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = City.objects.select_related("province", "zone")
    serializer_class = CitySerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorAdmin])
def bulk_assign_zone(request):
    """
    Bulk assign selected cities to a specific SolarZone.
    """
    city_ids = request.data.get("city_ids", [])
    zone_id = request.data.get("zone_id")

    if not isinstance(city_ids, list) or not city_ids:
        return Response({"detail": "لیست شناسه‌های شهر الزامی است."}, status=status.HTTP_400_BAD_REQUEST)

    zone = None
    if zone_id:
        try:
            zone = SolarZone.objects.get(pk=zone_id)
        except SolarZone.DoesNotExist:
            return Response({"detail": "زون انتخاب‌شده معتبر نیست."}, status=status.HTTP_400_BAD_REQUEST)

    updated_count = City.objects.filter(id__in=city_ids).update(zone=zone)
    return Response({
        "success": True,
        "updated_count": updated_count,
        "zone_name": zone.name if zone else "بدون زون (نامشخص)",
        "message": f"تعداد {updated_count} شهر با موفقیت به‌روزرسانی شدند.",
    })


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorAdmin])
def trigger_excel_import(request):
    """
    Trigger transactional import from the verified Iranian cities Excel file.
    Safe and duplicate-free.
    """
    serializer = CityImportSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    file_path = serializer.validated_data.get("file_path") or DEFAULT_EXCEL_PATH
    assign_zones = serializer.validated_data.get("assign_zones", False)

    try:
        stats = import_iran_cities(excel_path=file_path, auto_assign_preliminary_zones=assign_zones)
        return Response({
            "success": True,
            "stats": stats,
            "message": "عملیات ایمپورت شهرهای ایران با موفقیت پایان یافت.",
        }, status=status.HTTP_200_OK)
    except FileNotFoundError as fnf:
        return Response({"detail": str(fnf)}, status=status.HTTP_404_NOT_FOUND)
    except Exception as exc:
        return Response({"detail": f"خطا در پردازش فایل اکسل: {exc}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==============================================================================
# Public / Calculator Integration Endpoints
# ==============================================================================

@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_appliances_catalog(request):
    """
    Public endpoint for solar calculator frontend: returns active appliances with their variants.
    """
    from apps.core.cache_utils import get_or_set_public

    host_key = request.build_absolute_uri("/")

    def _build():
        appliances = (
            Appliance.objects.filter(is_active=True)
            .select_related("category")
            .prefetch_related(
                Prefetch("variants", queryset=ApplianceVariant.objects.filter(is_active=True))
            )
        )
        serializer = ApplianceSerializer(appliances, many=True, context={"request": request})
        return {"count": len(serializer.data), "results": serializer.data}

    data = get_or_set_public("calc_appliances", _build, host_key, timeout=300)
    res = Response(data)
    res["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    return res


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_categories_list(request):
    """
    Public list of active appliance categories with display order.
    """
    from apps.core.cache_utils import get_or_set_public

    host_key = request.build_absolute_uri("/")

    def _build():
        categories = ApplianceCategory.objects.filter(is_active=True).order_by("display_order", "name")
        serializer = ApplianceCategorySerializer(categories, many=True, context={"request": request})
        return {"count": len(serializer.data), "results": serializer.data}

    data = get_or_set_public("calc_categories", _build, host_key, timeout=300)
    res = Response(data)
    res["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    return res


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_provinces_list(request):
    """
    Public list of 31 Iranian provinces for location dropdowns.
    """
    from apps.core.cache_utils import get_or_set_public

    def _build():
        provinces = Province.objects.filter(is_active=True).order_by("name")
        serializer = ProvinceSerializer(provinces, many=True)
        return {"count": len(serializer.data), "results": serializer.data}

    data = get_or_set_public("calc_provinces", _build, timeout=600)
    res = Response(data)
    res["Cache-Control"] = "public, max-age=120, stale-while-revalidate=600"
    return res


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_cities_list(request):
    """
    Public list of active Iranian cities with PSH and radiation zone info.
    Filterable by province ID or province slug.
    """
    from apps.core.cache_utils import get_or_set_public

    province_id = request.query_params.get("province_id") or ""
    province_name = request.query_params.get("province") or ""
    zone_id = request.query_params.get("zone_id") or ""
    zone_code = request.query_params.get("zone_code") or ""
    search = (request.query_params.get("search") or "").strip()

    def _build():
        qs = City.objects.filter(is_active=True).select_related("province", "zone")
        if province_id:
            qs = qs.filter(province_id=province_id)
        elif province_name:
            qs = qs.filter(province__name=province_name)
        if zone_id:
            qs = qs.filter(zone_id=zone_id)
        elif zone_code:
            qs = qs.filter(zone__code=zone_code)
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(name_en__icontains=search) | Q(province__name__icontains=search))
        qs = qs.order_by("province__name", "name", "id")
        serializer = CitySerializer(qs, many=True)
        return {"count": len(serializer.data), "results": serializer.data}

    data = get_or_set_public(
        "calc_cities",
        _build,
        province_id,
        province_name,
        zone_id,
        zone_code,
        search,
        timeout=600,
    )
    res = Response(data)
    res["Cache-Control"] = "public, max-age=120, stale-while-revalidate=600"
    return res


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_zones_list(request):
    """
    Public list of solar radiation zones with colors and PSH values.
    """
    from apps.core.cache_utils import get_or_set_public

    def _build():
        zones = SolarZone.objects.filter(is_active=True).order_by("display_order", "code")
        serializer = SolarZoneSerializer(zones, many=True)
        return {"count": len(serializer.data), "results": serializer.data}

    data = get_or_set_public("calc_zones", _build, timeout=600)
    res = Response(data)
    res["Cache-Control"] = "public, max-age=120, stale-while-revalidate=600"
    return res


# ==============================================================================
# Solar Panels Management Views (Phase 16)
# ==============================================================================

class AdminSolarPanelListCreateView(generics.ListCreateAPIView):
    queryset = SolarPanel.objects.select_related("product").all()
    serializer_class = SolarPanelSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["is_active", "is_default"]
    search_fields = ["name", "name_en", "name_ar", "model_name", "brand", "description"]
    ordering_fields = ["display_order", "rated_power_w", "created_at", "name"]
    ordering = ["display_order", "-rated_power_w", "name", "id"]


class AdminSolarPanelDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SolarPanel.objects.select_related("product").all()
    serializer_class = SolarPanelSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]

    def destroy(self, request, *args, **kwargs):
        with transaction.atomic():
            instance = self.get_object()
            q = Q(calculation_details__icontains=str(instance.id))
            if instance.model_name:
                q = q | Q(calculation_details__icontains=instance.model_name)
            if CalculationHistory.objects.filter(q).exists():
                return Response(
                    {"detail": "این پنل خورشیدی در تاریخچه محاسبات استفاده شده است و امکان حذف فیزیکی آن وجود ندارد. می‌توانید آن را غیرفعال کنید."},
                    status=status.HTTP_409_CONFLICT,
                )
            return super().destroy(request, *args, **kwargs)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorCatalogAdmin])
def toggle_panel_active(request, pk):
    try:
        panel = SolarPanel.objects.get(pk=pk)
    except SolarPanel.DoesNotExist:
        return Response({"detail": "پنل خورشیدی مورد نظر یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    panel.is_active = not panel.is_active
    panel.save(update_fields=["is_active", "updated_at"])
    return Response({
        "id": str(panel.id),
        "is_active": panel.is_active,
        "message": f"وضعیت پنل '{panel.name}' با موفقیت تغییر یافت.",
    })


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated, IsCalculatorCatalogAdmin])
def set_panel_default(request, pk):
    try:
        panel = SolarPanel.objects.get(pk=pk)
    except SolarPanel.DoesNotExist:
        return Response({"detail": "پنل خورشیدی مورد نظر یافت نشد."}, status=status.HTTP_404_NOT_FOUND)

    panel.is_default = True
    panel.is_active = True
    panel.save()
    return Response({
        "id": str(panel.id),
        "is_default": panel.is_default,
        "is_active": panel.is_active,
        "message": f"پنل '{panel.name}' ({panel.rated_power_w}W) به عنوان پنل پیش‌فرض محاسبه‌گر تعیین شد.",
    })


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def public_panels_list(request):
    """
    Public list of active solar panels for solar calculator recommendations.
    """
    from apps.core.cache_utils import get_or_set_public

    host_key = request.build_absolute_uri("/")

    def _build():
        panels = SolarPanel.objects.filter(is_active=True).order_by("display_order", "-rated_power_w", "name")
        serializer = SolarPanelSerializer(panels, many=True, context={"request": request})
        return {"count": len(serializer.data), "results": serializer.data}

    data = get_or_set_public("calc_panels", _build, host_key, timeout=300)
    res = Response(data)
    res["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    return res
