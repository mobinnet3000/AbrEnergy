"""
Phase 18 Backend Tests: Energy Card, Public Sharing Privacy, Consent,
PNG Export, Gamification Idempotency, Admin RBAC, and Throttling.
"""

import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import (
    Achievement,
    CalculationHistory,
    EnergyCard,
    EnergyCardShareToken,
    UserAchievement,
    UserProgress,
    hash_share_token,
)
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def customer_user(db):
    return User.objects.create_user(
        email="customer18@abarenergy.test",
        password="StrongPassword123!",
        full_name="Ali Rezaei",
        role=UserRole.CUSTOMER,
    )


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        email="other18@abarenergy.test",
        password="StrongPassword123!",
        full_name="Sara Mohammadi",
        role=UserRole.CUSTOMER,
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin18@abarenergy.test",
        password="StrongPassword123!",
        full_name="Admin User",
        role=UserRole.WEBSITE_ADMIN,
        is_staff=True,
    )


def _perform_calc(client, session_id="sess-phase18-default-1", battery_type="lithium", psh=5.0):
    url = reverse("calculator:solar-calculate")
    payload = {
        "appliances": [
            {"is_custom": True, "name": "LED Light", "power_w": 20, "quantity": 5, "usage_hours": 6},
            {"is_custom": True, "name": "Fridge", "power_w": 150, "quantity": 1, "usage_hours": 24},
        ],
        "psh": psh,
        "autonomy_days": 1.0,
        "battery_type": battery_type,
        "city": "Tehran",
        "save_history": True,
    }
    headers = {"HTTP_X_SESSION_ID": session_id} if session_id else {}
    return client.post(url, payload, format="json", **headers)


@pytest.mark.django_db
class TestEnergyCardAndPrivacy:
    def test_create_card_from_valid_calculation_and_ownership(self, api_client, customer_user, other_user):
        api_client.force_authenticate(user=customer_user)
        calc_res = _perform_calc(api_client, session_id="")
        assert calc_res.status_code == status.HTTP_200_OK
        history_id = calc_res.data["history_id"]
        assert history_id is not None

        create_url = reverse("calculator:energy-card-create")
        card_res = api_client.post(create_url, {"history_id": history_id, "province": "Tehran"}, format="json")
        assert card_res.status_code == status.HTTP_201_CREATED
        card_id = card_res.data["card"]["id"]
        assert card_res.data["card"]["display_name"] == "Ali Rezaei"
        assert card_res.data["card"]["environmental_metrics"]["available"] is False

        # Other user cannot access or publish this card
        api_client.force_authenticate(user=other_user)
        detail_url = reverse("calculator:energy-card-detail", args=[card_id])
        assert api_client.get(detail_url).status_code == status.HTTP_403_FORBIDDEN

        pub_url = reverse("calculator:energy-card-publish", args=[card_id])
        assert api_client.post(pub_url, {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True}, format="json").status_code == status.HTTP_403_FORBIDDEN

    def test_anonymous_session_ownership_and_isolation(self, api_client):
        client_a = APIClient()
        client_b = APIClient()
        calc_res = _perform_calc(client_a, session_id="")
        assert calc_res.status_code == status.HTTP_200_OK
        history_id = calc_res.data["history_id"]

        # Different anonymous session cannot create card for session-A calculation
        create_url = reverse("calculator:energy-card-create")
        forbidden_res = client_b.post(create_url, {"history_id": history_id}, format="json", HTTP_X_SESSION_ID="anon-session-B-123456")
        assert forbidden_res.status_code == status.HTTP_403_FORBIDDEN

        # Same anonymous session (with signed HttpOnly cookie) succeeds
        ok_res = client_a.post(create_url, {"history_id": history_id}, format="json")
        assert ok_res.status_code == status.HTTP_201_CREATED

    def test_publish_requires_valid_phone_and_consents(self, api_client):
        calc_res = _perform_calc(api_client, session_id="")
        card_res = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc_res.data["history_id"]},
            format="json",
        )
        card_id = card_res.data["card"]["id"]
        pub_url = reverse("calculator:energy-card-publish", args=[card_id])

        # Missing consent -> 400
        r1 = api_client.post(
            pub_url,
            {"phone_number": "09123456789", "phone_consent": False, "sharing_consent": True},
            format="json",
        )
        assert r1.status_code == status.HTTP_400_BAD_REQUEST

        # Invalid phone -> 400
        r2 = api_client.post(
            pub_url,
            {"phone_number": "12345", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        assert r2.status_code == status.HTTP_400_BAD_REQUEST

        # Valid publish
        r3 = api_client.post(
            pub_url,
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True, "display_name": "Solar Villa"},
            format="json",
        )
        assert r3.status_code == status.HTTP_200_OK
        token = r3.data["share_token"]
        assert len(token) >= 32
        assert r3.data["card"]["phone_verified"] is False
        assert r3.data["card"]["phone_consent"] is True
        assert r3.data["card"]["sharing_consent"] is True

        # Public endpoint returns ONLY approved fields and NO private fields
        pub_detail_url = reverse("calculator:energy-card-public", args=[token])
        pub_res = api_client.get(pub_detail_url)
        assert pub_res.status_code == status.HTTP_200_OK
        assert pub_res.data["display_name"] == "Solar Villa"
        for forbidden_key in ["id", "user", "session_id", "phone_number", "email", "appliances", "calculation"]:
            assert forbidden_key not in pub_res.data

    def test_revoke_and_regenerate_share_token(self, api_client):
        calc_res = _perform_calc(api_client, session_id="")
        card_res = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc_res.data["history_id"]},
            format="json",
        )
        card_id = card_res.data["card"]["id"]

        pub_res = api_client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09120001122", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        token1 = pub_res.data["share_token"]
        assert api_client.get(reverse("calculator:energy-card-public", args=[token1])).status_code == 200

        # Regenerate -> token1 revoked, token2 works
        regen_res = api_client.post(
            reverse("calculator:energy-card-regenerate", args=[card_id]),
            {},
            format="json",
        )
        assert regen_res.status_code == 200
        token2 = regen_res.data["share_token"]
        assert token2 != token1
        assert api_client.get(reverse("calculator:energy-card-public", args=[token1])).status_code == 404
        assert api_client.get(reverse("calculator:energy-card-public", args=[token2])).status_code == 200

        # Revoke -> token2 returns 404
        rev_res = api_client.post(
            reverse("calculator:energy-card-revoke", args=[card_id]),
            {},
            format="json",
        )
        assert rev_res.status_code == 200
        assert rev_res.data["card"]["is_public"] is False
        assert api_client.get(reverse("calculator:energy-card-public", args=[token2])).status_code == 404

    def test_download_png_succeeds_without_phone_or_consent(self, api_client):
        calc_res = _perform_calc(api_client, session_id="")
        card_res = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc_res.data["history_id"]},
            format="json",
        )
        card_id = card_res.data["card"]["id"]
        dl_url = reverse("calculator:energy-card-download", args=[card_id])

        ok = api_client.post(dl_url, {"lang": "fa"}, format="json")
        assert ok.status_code == status.HTTP_200_OK
        assert ok["Content-Type"] == "image/png"
        assert ok.content[:8] == b"\x89PNG\r\n\x1a\n"


@pytest.mark.django_db
class TestGamificationAndAdmin:
    def test_achievement_idempotency_and_anti_farming(self, api_client, customer_user):
        api_client.force_authenticate(user=customer_user)
        r1 = _perform_calc(api_client, session_id="")
        assert r1.status_code == 200
        unlocked_1 = [a["code"] for a in r1.data["gamification"]["newly_unlocked"]]
        assert "first_calculation" in unlocked_1
        assert "first_appliance_config" in unlocked_1
        assert "solar_panel_matched" in unlocked_1
        pts_after_1 = r1.data["gamification"]["total_points"]

        # Repeating identical calculation must NOT award duplicate points or config_comparator
        r2 = _perform_calc(api_client, session_id="")
        assert r2.status_code == 200
        assert r2.data["gamification"]["newly_unlocked"] == []
        assert r2.data["gamification"]["total_points"] == pts_after_1

        # Changing configuration unlocks config_comparator
        r3 = _perform_calc(api_client, session_id="", battery_type="lead_acid", psh=4.5)
        assert r3.status_code == 200
        unlocked_3 = [a["code"] for a in r3.data["gamification"]["newly_unlocked"]]
        assert "config_comparator" in unlocked_3
        assert UserAchievement.objects.filter(user=customer_user, achievement__code="first_calculation").count() == 1

    def test_admin_achievements_rbac(self, api_client, customer_user, admin_user):
        url = reverse("calculator:admin-achievements-list-create")

        # Anonymous -> 401
        assert api_client.get(url).status_code == status.HTTP_401_UNAUTHORIZED

        # Customer -> 403
        api_client.force_authenticate(user=customer_user)
        assert api_client.get(url).status_code == status.HTTP_403_FORBIDDEN

        # Admin -> 200 and can create/update achievement
        api_client.force_authenticate(user=admin_user)
        res = api_client.get(url)
        assert res.status_code == status.HTTP_200_OK

        create_res = api_client.post(
            url,
            {
                "code": "custom_milestone",
                "title_fa": "دستاورد ویژه",
                "title_en": "Custom Milestone",
                "title_ar": "إنجاز مخصص",
                "points": 15,
                "display_order": 99,
                "is_active": True,
            },
            format="json",
        )
        assert create_res.status_code == status.HTTP_201_CREATED
        assert Achievement.objects.filter(code="custom_milestone").exists()


@pytest.mark.django_db
class TestPhase181SecurityHardening:
    def test_token_is_hashed_at_rest_and_not_exposed_on_owner_get(self, api_client, customer_user):
        api_client.force_authenticate(user=customer_user)
        calc_res = _perform_calc(api_client, session_id="")
        card_res = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc_res.data["history_id"]},
            format="json",
        )
        card_id = card_res.data["card"]["id"]
        pub_res = api_client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        assert pub_res.status_code == status.HTTP_200_OK
        raw_token = pub_res.data["share_token"]

        token_row = EnergyCardShareToken.objects.get(card_id=card_id, is_active=True)
        assert token_row.token_hash == hash_share_token(raw_token)
        assert token_row.token_hash != raw_token

        detail_res = api_client.get(reverse("calculator:energy-card-detail", args=[card_id]))
        assert detail_res.status_code == status.HTTP_200_OK
        assert detail_res.data["has_active_share_token"] is True
        assert "active_share_token" not in detail_res.data

    def test_weak_session_id_is_rejected_for_ownership(self, api_client):
        calc_res = _perform_calc(api_client, session_id="weak")
        assert calc_res.status_code == status.HTTP_200_OK
        history_id = calc_res.data["history_id"]

        # Unrelated client with weak X-Session-ID cannot claim ownership of the created calculation
        attacker = APIClient()
        res = attacker.post(
            reverse("calculator:energy-card-create"),
            {"history_id": history_id},
            format="json",
            HTTP_X_SESSION_ID="weak",
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_cross_user_cannot_revoke_regenerate_or_download(self, api_client, customer_user, other_user):
        api_client.force_authenticate(user=customer_user)
        calc_res = _perform_calc(api_client, session_id="")
        card_id = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc_res.data["history_id"]},
            format="json",
        ).data["card"]["id"]

        api_client.force_authenticate(user=other_user)
        assert api_client.post(reverse("calculator:energy-card-revoke", args=[card_id]), {}, format="json").status_code == status.HTTP_403_FORBIDDEN
        assert api_client.post(reverse("calculator:energy-card-regenerate", args=[card_id]), {}, format="json").status_code == status.HTTP_403_FORBIDDEN
        assert api_client.post(
            reverse("calculator:energy-card-download", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True},
            format="json",
        ).status_code == status.HTTP_403_FORBIDDEN

    def test_public_endpoint_rate_limiting_enforced(self, api_client, monkeypatch):
        from django.core.cache import cache
        from apps.core.throttles import CardPublicAnonRateThrottle

        cache.clear()
        monkeypatch.setitem(CardPublicAnonRateThrottle.THROTTLE_RATES, "card_public_anon", "60/minute")
        url = reverse("calculator:energy-card-public", args=["nonexistent-token-rate-test-123456"])
        statuses = [api_client.get(url).status_code for _ in range(62)]
        assert statuses[:60] == [404] * 60
        assert 429 in statuses[60:]
        cache.clear()

    def test_public_publisher_achievement_semantics_and_no_duplicates(self, api_client):
        calc_res = _perform_calc(api_client, session_id="")
        card_id = api_client.post(
            reverse("calculator:energy-card-create"),
            {"history_id": calc_res.data["history_id"]},
            format="json",
        ).data["card"]["id"]

        pub1 = api_client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        assert pub1.status_code == status.HTTP_200_OK
        codes = [a["code"] for a in pub1.data["newly_unlocked"]]
        assert "energy_card_shared" in codes
        ach_obj = Achievement.objects.get(code="energy_card_shared")
        assert ach_obj.title_fa == "انتشار کارت عمومی"

        # Re-publishing must not duplicate achievement or points
        pts = pub1.data["gamification"]["total_points"]
        pub2 = api_client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        assert pub2.status_code == status.HTTP_200_OK
        assert pub2.data["newly_unlocked"] == []
        assert pub2.data["gamification"]["total_points"] == pts

    def test_english_energy_card_shapes_persian_fallback_text(self):
        """Phase 21 regression: English PNG cards with Persian display_name/city must shape RTL runs."""
        from types import SimpleNamespace
        from decimal import Decimal
        from django.utils import timezone
        from apps.calculator.card_image import _rtl, render_energy_card_png

        shaped = _rtl("تهران", base_dir="L")
        assert shaped != "تهران"  # Must be reshaped/reordered rather than raw unshaped glyphs

        mock_card = SimpleNamespace(
            card_number="ABR-TEST-EN",
            display_name="تست سیستم خورشیدی",
            city="تهران",
            province="تهران",
            psh=Decimal("5.00"),
            panel_count=2,
            panel_model_name="AE-620M",
            panel_rated_power_w=Decimal("620"),
            actual_array_capacity_kw=Decimal("1.24"),
            actual_array_capacity_w=Decimal("1240"),
            battery_capacity_ah=Decimal("112.50"),
            battery_type="lithium",
            battery_energy_kwh=Decimal("5.40"),
            daily_consumption_kwh=Decimal("4.32"),
            daily_consumption_wh=Decimal("4320"),
            calculated_at=timezone.now(),
            created_at=timezone.now(),
            unlocked_achievement_codes=[],
        )
        png_bytes = render_energy_card_png(mock_card, lang="en")
        assert png_bytes[:8] == b"\x89PNG\r\n\x1a\n"

