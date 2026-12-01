"""
Phase 18.3 Comprehensive Backend Tests:
- Security Hardening (SEC-01..SEC-06): Auth & Anon Rate Limits, Central Session Validation,
  PDF Ownership, Share Token Concurrency, Gamification Idempotency.
- Authentication & HttpOnly Cookie + CSRF Protection.
- Privacy & Retention (PRIV-01..PRIV-05): Account Deletion, PII Anonymization in ActivityLog,
  Retention Cleanup Command, Private PNG Without Phone, Consent Separation & Versioning.
- Scientific Environmental Modeling: Verified vs Provisional vs Unavailable states,
  CO2 avoided & 15-year-old Zagros Oak equivalent, Admin RBAC, PSH Integrity.
"""

from datetime import date, timedelta
from decimal import Decimal
import pytest
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.environmental import get_environmental_metrics
from apps.calculator.gamification import evaluate_calculation_achievements, unlock_achievement
from apps.calculator.management.commands.cleanup_expired_data import run_retention_cleanup
from apps.calculator.models import (
    CalculationHistory,
    EnergyCard,
    EnergyCardShareToken,
    EnvironmentalFactor,
    UserAchievement,
    UserProgress,
    hash_share_token,
)
from apps.calculator.services import BATTERY_SAFETY_COEFFICIENT, SOLAR_PERFORMANCE_COEFFICIENT
from apps.core.models import ActivityLog
from apps.users.authentication import ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user_a(db):
    return User.objects.create_user(
        email="usera183@abarenergy.test",
        password="StrongPassword123!",
        full_name="User A",
        role=UserRole.CUSTOMER,
    )


@pytest.fixture
def user_b(db):
    return User.objects.create_user(
        email="userb183@abarenergy.test",
        password="StrongPassword123!",
        full_name="User B",
        role=UserRole.CUSTOMER,
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin183@abarenergy.test",
        password="StrongPassword123!",
        full_name="Admin 183",
        role=UserRole.WEBSITE_ADMIN,
        is_staff=True,
    )


def _create_calc(client, session_id="sess-phase183-valid-01"):
    url = reverse("calculator:solar-calculate")
    payload = {
        "appliances": [
            {"is_custom": True, "name": "LED Light", "power_w": 20, "quantity": 5, "usage_hours": 6},
            {"is_custom": True, "name": "Fridge", "power_w": 150, "quantity": 1, "usage_hours": 24},
        ],
        "psh": 5.0,
        "autonomy_days": 1.0,
        "battery_type": "lithium",
        "city": "Tehran",
        "save_history": True,
    }
    headers = {"HTTP_X_SESSION_ID": session_id} if session_id else {}
    return client.post(url, payload, format="json", **headers)


@pytest.mark.django_db
class TestPhase183SecurityHardening:
    def test_authenticated_and_anonymous_rate_limiting_enforced(self, api_client, user_a, monkeypatch):
        from rest_framework.throttling import SimpleRateThrottle
        cache.clear()
        throttle_rates = {
            "anon": "100/hour",
            "user": "1000/hour",
            "auth_anon": "10/minute",
            "auth_user": "30/minute",
            "inquiry_anon": "5/minute",
            "card_public_anon": "60/minute",
            "card_public_user": "60/minute",
            "card_action_anon": "15/minute",
            "card_action_user": "15/minute",
            "card_read_anon": "60/minute",
            "card_read_user": "60/minute",
        }
        monkeypatch.setattr(SimpleRateThrottle, "THROTTLE_RATES", throttle_rates)
        with override_settings(
            REST_FRAMEWORK={
                "DEFAULT_AUTHENTICATION_CLASSES": ("apps.users.authentication.CookieJWTAuthentication",),
                "DEFAULT_THROTTLE_CLASSES": [],
                "DEFAULT_THROTTLE_RATES": throttle_rates,
            }
        ):
            # 1. Authenticated user hits CardActionUserRateThrottle (15/minute)
            api_client.force_authenticate(user=user_a)
            calc = _create_calc(api_client, session_id="")
            hid = calc.data["history_id"]
            create_url = reverse("calculator:energy-card-create")

            statuses_auth = [
                api_client.post(create_url, {"history_id": hid}, format="json").status_code
                for _ in range(17)
            ]
            assert status.HTTP_429_TOO_MANY_REQUESTS in statuses_auth

            # 2. Anonymous user hits CardActionAnonRateThrottle (15/minute) even if changing X-Session-ID
            cache.clear()
            api_client.force_authenticate(user=None)
            statuses_anon = []
            for i in range(17):
                res = api_client.post(
                    create_url,
                    {"history_id": hid},
                    format="json",
                    HTTP_X_SESSION_ID=f"spoofed-session-id-{i:04d}",
                )
                statuses_anon.append(res.status_code)
            assert status.HTTP_429_TOO_MANY_REQUESTS in statuses_anon
        cache.clear()

    def test_central_session_id_validation_across_all_endpoints(self, api_client):
        weak_sid = "weak"
        # off_grid_calculate ignores weak session ID and does not bind history to it
        res = api_client.post(
            reverse("calculator:off-grid-calculate"),
            {"daily_consumption": "4.2", "irradiation": "5.0", "battery_type": "lithium", "system_type": "off_grid"},
            format="json",
            HTTP_X_SESSION_ID=weak_sid,
        )
        assert res.status_code == status.HTTP_200_OK
        hist = CalculationHistory.objects.get(id=res.data["history_id"])
        assert hist.session_id != weak_sid

        # CalculationHistoryView requires auth (401 for anon) and its get_queryset uses get_valid_session_id
        from django.test import RequestFactory
        from django.contrib.auth.models import AnonymousUser
        from apps.calculator.api.v1.views.calculator import CalculationHistoryView

        hist_res = api_client.get(reverse("calculator:calculation-history"), HTTP_X_SESSION_ID=weak_sid)
        assert hist_res.status_code == status.HTTP_401_UNAUTHORIZED

        rf = RequestFactory()
        req = rf.get("/api/v1/calculator/history/", HTTP_X_SESSION_ID=weak_sid)
        req.user = AnonymousUser()
        view = CalculationHistoryView()
        view.request = req
        assert view.get_queryset().count() == 0

    def test_pdf_ownership_blocks_other_users_and_sessions(self, api_client, user_a, user_b):
        # Authenticated user A creates calculation
        api_client.force_authenticate(user=user_a)
        calc_a = _create_calc(api_client, session_id="")
        hid_a = calc_a.data["history_id"]

        pdf_url = reverse("calculator:solar-pdf")
        # Owner A can download PDF
        ok_res = api_client.post(pdf_url, {"history_id": hid_a}, format="json")
        assert ok_res.status_code == status.HTTP_200_OK
        assert ok_res["Content-Type"] == "application/pdf"

        # User B cannot download User A's PDF (404 without information disclosure)
        api_client.force_authenticate(user=user_b)
        b_res = api_client.post(pdf_url, {"history_id": hid_a}, format="json")
        assert b_res.status_code == status.HTTP_404_NOT_FOUND

        # Anonymous session cannot download User A's PDF
        api_client.force_authenticate(user=None)
        anon_res = api_client.post(pdf_url, {"history_id": hid_a}, format="json", HTTP_X_SESSION_ID="anon-attacker-session-1")
        assert anon_res.status_code == status.HTTP_404_NOT_FOUND

        # Anonymous session A creates calculation -> Anonymous session B blocked, A allowed
        anon_a = APIClient()
        anon_b = APIClient()
        calc_anon = _create_calc(anon_a, session_id="")
        hid_anon = calc_anon.data["history_id"]
        assert anon_b.post(pdf_url, {"history_id": hid_anon}, format="json", HTTP_X_SESSION_ID="anon-other-session-1234").status_code == status.HTTP_404_NOT_FOUND
        assert anon_a.post(pdf_url, {"history_id": hid_anon}, format="json").status_code == status.HTTP_200_OK

    def test_share_token_unique_active_constraint_and_gamification_idempotency(self, api_client, user_a):
        api_client.force_authenticate(user=user_a)
        calc = _create_calc(api_client, session_id="")
        card_res = api_client.post(reverse("calculator:energy-card-create"), {"history_id": calc.data["history_id"]}, format="json")
        card = EnergyCard.objects.get(id=card_res.data["card"]["id"])

        EnergyCardShareToken.objects.create(card=card, token_hash=hash_share_token("tok1"), is_active=True)
        with pytest.raises(IntegrityError):
            with transaction.atomic():
                EnergyCardShareToken.objects.create(card=card, token_hash=hash_share_token("tok2"), is_active=True)

        # Gamification idempotency: repeated unlock does not double-count points
        prog_before = UserProgress.objects.get(user=user_a).total_points
        res_dup = unlock_achievement("first_calculation", user=user_a)
        assert res_dup is None
        prog_after = UserProgress.objects.get(user=user_a).total_points
        assert prog_after == prog_before
        assert UserAchievement.objects.filter(user=user_a, achievement__code="first_calculation").count() == 1


@pytest.mark.django_db
class TestPhase183CookieAuthAndCsrf:
    def test_cookie_login_csrf_refresh_rotation_and_logout(self, user_a):
        client = APIClient(enforce_csrf_checks=True)
        csrf_res = client.get(reverse("users-auth:csrf"))
        assert csrf_res.status_code == status.HTTP_200_OK
        csrf_token = csrf_res.data["csrfToken"]

        # Login sets HttpOnly cookies
        login_res = client.post(
            reverse("users-auth:login"),
            {"email": user_a.email, "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        assert login_res.status_code == status.HTTP_200_OK
        assert ACCESS_COOKIE_NAME in login_res.cookies
        assert REFRESH_COOKIE_NAME in login_res.cookies
        assert login_res.cookies[ACCESS_COOKIE_NAME]["httponly"] is True
        assert login_res.cookies[REFRESH_COOKIE_NAME]["httponly"] is True
        csrf_token = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        # Refresh via cookie WITHOUT CSRF token fails with 403
        bad_refresh = client.post(reverse("users-auth:refresh"), {}, format="json")
        assert bad_refresh.status_code == status.HTTP_403_FORBIDDEN

        # Refresh via cookie WITH valid CSRF token rotates refresh cookie
        old_refresh = login_res.cookies[REFRESH_COOKIE_NAME].value
        good_refresh = client.post(
            reverse("users-auth:refresh"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        assert good_refresh.status_code == status.HTTP_200_OK
        assert REFRESH_COOKIE_NAME in good_refresh.cookies
        assert good_refresh.cookies[REFRESH_COOKIE_NAME].value != old_refresh

        # Logout clears cookies and blacklists refresh token
        logout_res = client.post(
            reverse("users-auth:logout"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        assert logout_res.status_code == status.HTTP_200_OK
        assert logout_res.cookies[ACCESS_COOKIE_NAME].value == ""
        assert logout_res.cookies[REFRESH_COOKIE_NAME].value == ""


@pytest.mark.django_db
class TestPhase183PrivacyRetentionAndPrivatePng:
    def test_private_png_download_without_phone_and_consent_separation(self, api_client):
        calc = _create_calc(api_client, session_id="")
        card_res = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc.data["history_id"], "display_name": "Private Solar"},
            format="json",
        )
        card_id = card_res.data["card"]["id"]

        # Download PNG without phone_number or phone_consent
        dl_res = api_client.post(
            reverse("calculator:energy-card-download", args=[card_id]),
            {"lang": "fa"},
            format="json",
        )
        assert dl_res.status_code == status.HTTP_200_OK
        assert dl_res["Content-Type"] == "image/png"
        assert dl_res.content[:4] == b"\x89PNG"

        # Publish with explicit consents & version
        pub_res = api_client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {
                "phone_number": "09123456789",
                "phone_consent": True,
                "sharing_consent": True,
                "consent_version": "v1.0",
            },
            format="json",
        )
        assert pub_res.status_code == status.HTTP_200_OK
        assert pub_res.data["card"]["phone_verified"] is False
        assert pub_res.data["card"]["consent_version"] == "v1.0"

        # Revoke disables sharing_consent & sets revoked_consent_at, preserving phone_consent
        rev_res = api_client.post(
            reverse("calculator:energy-card-revoke", args=[card_id]),
            {},
            format="json",
        )
        assert rev_res.status_code == status.HTTP_200_OK
        assert rev_res.data["card"]["is_public"] is False
        assert rev_res.data["card"]["sharing_consent"] is False
        assert rev_res.data["card"]["phone_consent"] is True
        assert rev_res.data["card"]["revoked_consent_at"] is not None

    def test_account_deletion_revokes_tokens_and_anonymizes_pii(self, api_client, user_a):
        api_client.force_authenticate(user=user_a)
        calc = _create_calc(api_client, session_id="")
        card_res = api_client.post(reverse("calculator:energy-card-create"), {"history_id": calc.data["history_id"]}, format="json")
        card_id = card_res.data["card"]["id"]
        pub_res = api_client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        raw_token = pub_res.data["share_token"]
        uid = str(user_a.id)
        ActivityLog.objects.create(
            user=user_a,
            action="create",
            model_name="User",
            object_id=uid,
            object_repr=user_a.email,
            changes={"email": user_a.email, "role": "customer"},
        )

        # Wrong password rejected
        bad_del = api_client.delete(reverse("users:profile"), {"password": "WrongPassword!"}, format="json")
        assert bad_del.status_code == status.HTTP_400_BAD_REQUEST

        # Valid password deletes account and scrubs PII
        ok_del = api_client.delete(reverse("users:profile"), {"password": "StrongPassword123!"}, format="json")
        assert ok_del.status_code == status.HTTP_200_OK
        assert not User.objects.filter(id=uid).exists()

        card = EnergyCard.objects.get(id=card_id)
        assert card.user is None
        assert card.phone_number == ""
        assert card.is_public is False
        assert EnergyCardShareToken.objects.filter(card=card, is_active=True).count() == 0

        # Public card endpoint returns 404
        api_client.force_authenticate(user=None)
        assert api_client.get(reverse("calculator:energy-card-public", args=[raw_token])).status_code == status.HTTP_404_NOT_FOUND

        # ActivityLog PII anonymized
        log = ActivityLog.objects.get(model_name="User", object_id=uid)
        assert log.object_repr == "[deleted-user]"
        assert log.changes.get("email") == "[redacted]"

    def test_retention_cleanup_command_noop_by_default_and_cleans_when_explicit(self, db):
        old_dt = timezone.now() - timedelta(days=400)
        card = EnergyCard.objects.create(
            session_id="old-anon-session-1234",
            phone_number="09120000000",
            phone_verified=False,
        )
        EnergyCard.objects.filter(id=card.id).update(created_at=old_dt)

        # Default (no days configured) is a safe no-op
        noop = run_retention_cleanup(apply=True)
        assert noop["anon_cards_deleted"] == 0
        assert EnergyCard.objects.filter(id=card.id).exists()

        # Explicit dry-run counts without deleting
        dry = run_retention_cleanup(anon_session_days=365, apply=False)
        assert dry["anon_cards_deleted"] == 1
        assert EnergyCard.objects.filter(id=card.id).exists()

        # Explicit apply deletes expired anonymous record
        applied = run_retention_cleanup(anon_session_days=365, apply=True)
        assert applied["anon_cards_deleted"] == 1
        assert not EnergyCard.objects.filter(id=card.id).exists()


@pytest.mark.django_db
class TestPhase183EnvironmentalModelAndPsh:
    def test_unavailable_and_provisional_factors_never_expose_numbers(self):
        EnvironmentalFactor.objects.create(
            version="v1.0-prov",
            status="PROVISIONAL",
            is_verified=False,
            is_active=True,
            annual_biomass_increment_kg=Decimal("6.3400"),
            carbon_fraction=Decimal("0.4800"),
            co2_emission_factor_kg_per_kwh=Decimal("0.5710"),
        )
        metrics = get_environmental_metrics(daily_consumption_kwh=Decimal("5.0"))
        assert metrics["available"] is False
        assert metrics["status"] == "PROVISIONAL"
        assert metrics["annual_co2_avoided_kg"] is None
        assert metrics["tree_equivalent_annual"] is None

    def test_verified_factor_computes_co2_and_oak_equivalent(self, api_client, user_a, admin_user):
        # Non-admin cannot create environmental factors
        api_client.force_authenticate(user=user_a)
        env_url = reverse("calculator:admin-env-factors-list-create")
        assert api_client.get(env_url).status_code == status.HTTP_403_FORBIDDEN

        # Admin can create verified factor
        api_client.force_authenticate(user=admin_user)
        res = api_client.post(
            env_url,
            {
                "version": "v2.0-verified",
                "status": "VERIFIED",
                "is_verified": True,
                "is_active": True,
                "reference_tree_species": "Quercus brantii Lindl.",
                "reference_tree_age_years": 15,
                "annual_biomass_increment_kg": "5.0000",
                "carbon_fraction": "0.4800",
                "co2_emission_factor_kg_per_kwh": "0.5000",
                "source_title": "Test Verified Study",
                "doi": "10.1000/test",
                "valid_from": str(date.today()),
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED

        # 10 kWh/day * 365 = 3650 kWh/yr * 0.5 kg/kWh = 1825.00 kg CO2/yr
        # Tree CO2 = 5.0 * 0.48 * (44/12) = 8.80 kg CO2/yr -> 1825 / 8.8 = 207.39 trees
        metrics = get_environmental_metrics(daily_consumption_kwh=Decimal("10.0"))
        assert metrics["available"] is True
        assert metrics["status"] == "VERIFIED"
        assert metrics["annual_co2_avoided_kg"] == 1825.0
        assert metrics["annual_co2_absorption_kg"] == 8.8
        assert metrics["tree_equivalent_annual"] == 207.39

    def test_approved_solar_constants_preserved(self):
        assert SOLAR_PERFORMANCE_COEFFICIENT == Decimal("0.76")
        assert BATTERY_SAFETY_COEFFICIENT == Decimal("1.25")
