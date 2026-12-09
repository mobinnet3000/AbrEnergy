from decimal import Decimal
from django.db import transaction
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response

from apps.calculator.api.v1.serializers.energy_card import (
    AchievementAdminSerializer,
    EnergyCardCreateSerializer,
    EnergyCardDownloadSerializer,
    EnergyCardOwnerSerializer,
    EnergyCardPublishSerializer,
    EnvironmentalFactorAdminSerializer,
    PublicEnergyCardSerializer,
)
from apps.calculator.api.v1.views.catalog import IsCalculatorAdmin, IsCalculatorCatalogAdmin
from apps.calculator.card_image import render_energy_card_png
from apps.calculator.gamification import (
    ensure_default_achievements,
    evaluate_card_created_achievements,
    evaluate_card_shared_achievements,
    get_progress_summary,
    get_unlocked_achievement_codes,
)
from apps.calculator.models import (
    Achievement,
    CalculationHistory,
    EnergyCard,
    EnergyCardShareToken,
    EnvironmentalFactor,
    generate_share_token,
    hash_share_token,
)
from apps.calculator.session import (
    check_card_ownership as _check_card_ownership,
    check_history_ownership as _check_history_ownership,
    get_valid_session_id as _get_session_id,
)
from apps.core.services import log_activity
from apps.core.throttles import (
    CardActionAnonRateThrottle,
    CardActionUserRateThrottle,
    CardPublicAnonRateThrottle,
    CardPublicUserRateThrottle,
    CardReadAnonRateThrottle,
    CardReadUserRateThrottle,
)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardActionAnonRateThrottle, CardActionUserRateThrottle])
def create_energy_card(request):
    """
    Create an EnergyCard from a server-persisted CalculationHistory record.
    Enforces ownership and evaluates card-creation achievement server-side.
    """
    serializer = EnergyCardCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    vdata = serializer.validated_data

    hist = CalculationHistory.objects.filter(id=vdata["history_id"]).first()
    if not hist:
        return Response({"error": "Calculation history record not found."}, status=status.HTTP_404_NOT_FOUND)

    if not _check_history_ownership(request, hist):
        return Response({"error": "You do not have permission to create a card for this calculation."}, status=status.HTTP_403_FORBIDDEN)

    details = hist.calculation_details or {}
    solar = details.get("solar", {})
    battery = details.get("battery", {})
    energy = details.get("energy", {})

    auth_user = request.user if request.user.is_authenticated else None
    sid = None if auth_user else (_get_session_id(request) or None)
    default_name = auth_user.full_name if auth_user and auth_user.full_name else ""
    display_name = (vdata.get("display_name") or "").strip() or default_name

    # Idempotently reuse card for the same calculation if already created by this owner
    existing = EnergyCard.objects.filter(calculation=hist).first()
    if existing and _check_card_ownership(request, existing):
        if display_name and existing.display_name != display_name:
            existing.display_name = display_name
            existing.save(update_fields=["display_name", "updated_at"])
        progress = get_progress_summary(user=auth_user, session_id=sid)
        return Response(
            {
                "card": EnergyCardOwnerSerializer(existing).data,
                "newly_unlocked": [],
                "gamification": progress,
            },
            status=status.HTTP_200_OK,
        )

    unlocked_codes = get_unlocked_achievement_codes(user=auth_user, session_id=sid)

    card = EnergyCard.objects.create(
        calculation=hist,
        user=auth_user,
        session_id=None if auth_user else sid,
        display_name=display_name,
        city=hist.city or "",
        province=vdata.get("province", ""),
        panel_count=solar.get("panel_count", hist.panel_count or 0),
        panel_model_name=solar.get("panel_model_name", "AE-620M"),
        panel_rated_power_w=Decimal(str(solar.get("panel_rated_power_w", "620.00"))),
        actual_array_capacity_w=Decimal(str(solar.get("actual_array_capacity_w", "0.00"))),
        actual_array_capacity_kw=Decimal(str(solar.get("actual_array_capacity_kw", hist.panel_capacity or "0.00"))),
        battery_type=hist.battery_type or "lithium",
        battery_capacity_ah=Decimal(str(battery.get("battery_capacity_ah", hist.battery_capacity or "0.00"))),
        battery_energy_kwh=Decimal(str(battery.get("battery_energy_kwh", "0.00"))),
        daily_consumption_wh=Decimal(str(energy.get("total_energy_wh", "0.00"))),
        daily_consumption_kwh=Decimal(str(energy.get("total_energy_kwh", hist.daily_consumption or "0.00"))),
        psh=hist.irradiation,
        autonomy_days=hist.autonomy_days or Decimal("1.00"),
        calculated_at=hist.created_at,
        unlocked_achievement_codes=unlocked_codes,
    )

    newly_unlocked = evaluate_card_created_achievements(user=auth_user, session_id=sid)
    if newly_unlocked:
        card.unlocked_achievement_codes = get_unlocked_achievement_codes(user=auth_user, session_id=sid)
        card.save(update_fields=["unlocked_achievement_codes", "updated_at"])

    progress = get_progress_summary(user=auth_user, session_id=sid)
    return Response(
        {
            "card": EnergyCardOwnerSerializer(card).data,
            "newly_unlocked": newly_unlocked,
            "gamification": progress,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET", "DELETE"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardReadAnonRateThrottle, CardReadUserRateThrottle])
def get_energy_card(request, pk):
    card = EnergyCard.objects.filter(id=pk).first()
    if not card:
        return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
    if not _check_card_ownership(request, card):
        return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
    if request.method == "DELETE":
        now = timezone.now()
        with transaction.atomic():
            card.share_tokens.filter(is_active=True).update(is_active=False, revoked_at=now)
            card.delete()
        return Response({"detail": "Energy card deleted."}, status=status.HTTP_200_OK)
    return Response(EnergyCardOwnerSerializer(card).data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardActionAnonRateThrottle, CardActionUserRateThrottle])
def publish_energy_card(request, pk):
    """
    Publish an EnergyCard for public sharing.
    Requires a valid phone number (stored unverified unless OTP exists), explicit phone consent,
    and explicit sharing consent. Generates/activates an unguessable share token.
    """
    card = EnergyCard.objects.filter(id=pk).first()
    if not card:
        return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
    if not _check_card_ownership(request, card):
        return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

    serializer = EnergyCardPublishSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    vdata = serializer.validated_data

    now = timezone.now()
    with transaction.atomic():
        card = EnergyCard.objects.select_for_update().filter(id=pk).first()
        if not card:
            return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
        if not _check_card_ownership(request, card):
            return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        card.phone_number = vdata["phone_number"]
        card.phone_verified = False  # No SMS/OTP provider configured
        card.phone_consent = True
        card.phone_consent_at = now
        card.sharing_consent = True
        card.sharing_consent_at = now
        card.consent_version = vdata.get("consent_version") or "v1.0"
        card.revoked_consent_at = None
        card.is_public = True
        if "display_name" in vdata and vdata["display_name"].strip():
            card.display_name = vdata["display_name"].strip()

        auth_user = request.user if request.user.is_authenticated else None
        sid = None if auth_user else (_get_session_id(request) or None)
        newly_unlocked = evaluate_card_shared_achievements(user=auth_user, session_id=sid)
        card.unlocked_achievement_codes = get_unlocked_achievement_codes(user=auth_user, session_id=sid)
        card.save()

        card.share_tokens.filter(is_active=True).update(is_active=False, revoked_at=now)
        raw_token = generate_share_token()
        EnergyCardShareToken.objects.create(
            card=card,
            token_hash=hash_share_token(raw_token),
            is_active=True,
        )

        if auth_user:
            log_activity(
                user=auth_user,
                action="publish",
                model_name="EnergyCard",
                object_id=str(card.id),
                object_repr=str(card),
                changes={"is_public": True, "sharing_consent": True, "phone_verified": False},
                ip_address=request.META.get("REMOTE_ADDR"),
                user_agent=request.META.get("HTTP_USER_AGENT", "")[:255],
            )

    progress = get_progress_summary(user=auth_user, session_id=sid)
    return Response(
        {
            "card": EnergyCardOwnerSerializer(card).data,
            "share_token": raw_token,
            "newly_unlocked": newly_unlocked,
            "gamification": progress,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardActionAnonRateThrottle, CardActionUserRateThrottle])
def revoke_energy_card(request, pk):
    """Disable public sharing and revoke all active share tokens for this card."""
    card = EnergyCard.objects.filter(id=pk).first()
    if not card:
        return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
    if not _check_card_ownership(request, card):
        return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

    now = timezone.now()
    with transaction.atomic():
        card = EnergyCard.objects.select_for_update().filter(id=pk).first()
        if not card:
            return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
        if not _check_card_ownership(request, card):
            return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        card.share_tokens.filter(is_active=True).update(is_active=False, revoked_at=now)
        card.is_public = False
        card.sharing_consent = False
        card.revoked_consent_at = now
        card.save(update_fields=["is_public", "sharing_consent", "revoked_consent_at", "updated_at"])

        if request.user and request.user.is_authenticated:
            log_activity(
                user=request.user,
                action="revoke",
                model_name="EnergyCard",
                object_id=str(card.id),
                object_repr=str(card),
                changes={"is_public": False},
                ip_address=request.META.get("REMOTE_ADDR"),
                user_agent=request.META.get("HTTP_USER_AGENT", "")[:255],
            )

    return Response({"card": EnergyCardOwnerSerializer(card).data}, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardActionAnonRateThrottle, CardActionUserRateThrottle])
def regenerate_energy_card_token(request, pk):
    """Revoke existing share tokens and issue a fresh unguessable token."""
    card = EnergyCard.objects.filter(id=pk).first()
    if not card:
        return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
    if not _check_card_ownership(request, card):
        return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
    if not (card.phone_consent and card.sharing_consent):
        return Response(
            {"error": "Explicit phone and sharing consent are required before generating a share token."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    now = timezone.now()
    with transaction.atomic():
        card = EnergyCard.objects.select_for_update().filter(id=pk).first()
        if not card:
            return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
        if not _check_card_ownership(request, card):
            return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        card.share_tokens.filter(is_active=True).update(is_active=False, revoked_at=now)
        card.is_public = True
        card.save(update_fields=["is_public", "updated_at"])
        raw_token = generate_share_token()
        EnergyCardShareToken.objects.create(
            card=card,
            token_hash=hash_share_token(raw_token),
            is_active=True,
        )

        if request.user and request.user.is_authenticated:
            log_activity(
                user=request.user,
                action="regenerate_token",
                model_name="EnergyCard",
                object_id=str(card.id),
                object_repr=str(card),
                changes={"regenerated": True},
                ip_address=request.META.get("REMOTE_ADDR"),
                user_agent=request.META.get("HTTP_USER_AGENT", "")[:255],
            )

    return Response(
        {
            "card": EnergyCardOwnerSerializer(card).data,
            "share_token": raw_token,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardActionAnonRateThrottle, CardActionUserRateThrottle])
def download_energy_card_png(request, pk):
    """
    Download high-resolution PNG of an EnergyCard.
    Private PNG download does NOT require a phone number or phone consent (Phase 18.3).
    """
    card = EnergyCard.objects.filter(id=pk).first()
    if not card:
        return Response({"error": "Energy card not found."}, status=status.HTTP_404_NOT_FOUND)
    if not _check_card_ownership(request, card):
        return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

    serializer = EnergyCardDownloadSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    vdata = serializer.validated_data

    raw_share_token = (vdata.get("share_token") or "").strip()
    public_url = None
    if card.is_public and raw_share_token:
        if card.share_tokens.filter(token_hash=hash_share_token(raw_share_token), is_active=True).exists():
            public_url = f"/energy-card/{raw_share_token}"

    png_bytes = render_energy_card_png(card, lang=vdata.get("lang", "fa"), public_url=public_url)
    response = HttpResponse(png_bytes, content_type="image/png")
    response["Content-Disposition"] = 'attachment; filename="AbarEnergy_Card.png"'
    return response


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardPublicAnonRateThrottle, CardPublicUserRateThrottle])
def public_energy_card_detail(request, token):
    """
    Public read-only Energy Card endpoint.
    Rejects unpublished, unconsented, or revoked tokens with 404.
    Exposes ONLY approved public fields.
    """
    token_hash = hash_share_token(token)
    token_obj = (
        EnergyCardShareToken.objects.select_related("card")
        .filter(
            token_hash=token_hash,
            is_active=True,
            card__is_public=True,
            card__sharing_consent=True,
        )
        .first()
    )
    if not token_obj:
        return Response({"error": "Energy card not found or sharing has been disabled."}, status=status.HTTP_404_NOT_FOUND)

    token_obj.last_accessed_at = timezone.now()
    token_obj.save(update_fields=["last_accessed_at"])

    return Response(PublicEnergyCardSerializer(token_obj.card).data, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
@throttle_classes([CardReadAnonRateThrottle, CardReadUserRateThrottle])
def gamification_progress(request):
    """Return current user or anonymous session gamification progress and achievement collection."""
    auth_user = request.user if request.user.is_authenticated else None
    sid = None if auth_user else (_get_session_id(request) or None)
    summary = get_progress_summary(user=auth_user, session_id=sid)
    return Response(summary, status=status.HTTP_200_OK)


class AdminAchievementListCreateView(generics.ListCreateAPIView):
    serializer_class = AchievementAdminSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]

    def get_queryset(self):
        ensure_default_achievements()
        return Achievement.objects.all().order_by("display_order", "code")


class AdminAchievementDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AchievementAdminSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorCatalogAdmin]
    queryset = Achievement.objects.all()


class AdminEnvironmentalFactorListCreateView(generics.ListCreateAPIView):
    serializer_class = EnvironmentalFactorAdminSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]
    queryset = EnvironmentalFactor.objects.all()

    def perform_create(self, serializer):
        is_verified = bool(serializer.validated_data.get("is_verified")) and serializer.validated_data.get("status") == "VERIFIED"
        serializer.save(approved_by=self.request.user if is_verified else None)


class AdminEnvironmentalFactorDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EnvironmentalFactorAdminSerializer
    permission_classes = [permissions.IsAuthenticated, IsCalculatorAdmin]
    queryset = EnvironmentalFactor.objects.all()

    def perform_update(self, serializer):
        is_verified = bool(serializer.validated_data.get("is_verified", serializer.instance.is_verified)) and (
            serializer.validated_data.get("status", serializer.instance.status) == "VERIFIED"
        )
        serializer.save(approved_by=self.request.user if is_verified else None)
