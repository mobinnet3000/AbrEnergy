"""
Phase 18.4 Comprehensive Security, Anonymous Session, Cookie Auth, Ownership,
Account Deletion Rollback, Rate Limit, and PostgreSQL Concurrency Tests.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
import uuid

import pytest
from django.conf import settings
from django.core.cache import cache
from django.db import close_old_connections
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.calculator.gamification import evaluate_calculation_achievements, unlock_achievement
from apps.calculator.models import (
    AnonymousSession,
    CalculationHistory,
    EnergyCard,
    EnergyCardShareToken,
    UserAchievement,
    UserProgress,
)
from apps.calculator.session import (
    ANON_SESSION_COOKIE_NAME,
    rotate_anonymous_session,
)
from apps.core.models import ActivityLog
from apps.users.authentication import ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.fixture
def user_a(db):
    return User.objects.create_user(
        email="usera184@abarenergy.test",
        password="StrongPassword123!",
        full_name="User A 184",
        role=UserRole.CUSTOMER,
    )


@pytest.fixture
def user_b(db):
    return User.objects.create_user(
        email="userb184@abarenergy.test",
        password="StrongPassword123!",
        full_name="User B 184",
        role=UserRole.CUSTOMER,
    )


@pytest.fixture
def super_admin(db):
    return User.objects.create_user(
        email="superadmin184@abarenergy.test",
        password="StrongPassword123!",
        full_name="Super Admin 184",
        role=UserRole.SUPER_ADMIN,
        is_staff=True,
        is_superuser=True,
    )


def _calc_payload():
    return {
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


@pytest.mark.django_db
class TestPhase184AnonymousSessionSecurity:
    def test_anonymous_calculate_issues_signed_httponly_cookie(self):
        client = APIClient()
        res = client.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        assert res.status_code == status.HTTP_200_OK
        assert ANON_SESSION_COOKIE_NAME in res.cookies

        cookie = res.cookies[ANON_SESSION_COOKIE_NAME]
        assert cookie["httponly"] is True
        assert cookie["samesite"] == "Lax"
        assert cookie["path"] == "/api/v1/"
        # settings.test has DEBUG=False -> Secure=True
        assert cookie["secure"] is True

        hist = CalculationHistory.objects.get(id=res.data["history_id"])
        anon_sess = AnonymousSession.objects.get(id=hist.session_id)
        # Raw secret is never stored in DB (only SHA-256 hex digest)
        assert len(anon_sess.token_hash) == 64
        assert anon_sess.token_hash not in cookie.value

    def test_forged_expired_revoked_and_rotated_session_cookies_rejected(self):
        client = APIClient()
        calc_res = client.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        hid = calc_res.data["history_id"]
        card_res = client.post(reverse("calculator:energy-card-create"), {"history_id": hid}, format="json")
        assert card_res.status_code == status.HTTP_201_CREATED
        card_id = card_res.data["card"]["id"]
        valid_cookie = client.cookies[ANON_SESSION_COOKIE_NAME].value
        hist = CalculationHistory.objects.get(id=hid)
        anon_sess = AnonymousSession.objects.get(id=hist.session_id)

        # 1. Forged cookie rejected
        forged_client = APIClient()
        forged_client.cookies[ANON_SESSION_COOKIE_NAME] = valid_cookie + "tampered"
        assert forged_client.get(reverse("calculator:energy-card-detail", args=[card_id])).status_code == 403
        assert forged_client.post(reverse("calculator:solar-pdf"), {"history_id": hid}, format="json").status_code == 404

        # 2. Legacy X-Session-ID header (even with exact UUID!) is NEVER trusted
        legacy_client = APIClient()
        assert legacy_client.get(
            reverse("calculator:energy-card-detail", args=[card_id]),
            HTTP_X_SESSION_ID=str(anon_sess.id),
        ).status_code == 403
        assert legacy_client.post(
            reverse("calculator:solar-pdf"),
            {"history_id": hid},
            format="json",
            HTTP_X_SESSION_ID=str(anon_sess.id),
        ).status_code == 404
        prog = legacy_client.get(
            reverse("calculator:gamification-progress"),
            HTTP_X_SESSION_ID=str(anon_sess.id),
        )
        assert prog.status_code == 200
        assert prog.data["total_points"] == 0

        # 3. Rotated session invalidates old cookie (replay prevention) while new cookie works
        new_cookie = rotate_anonymous_session(anon_sess)
        old_replay_client = APIClient()
        old_replay_client.cookies[ANON_SESSION_COOKIE_NAME] = valid_cookie
        assert old_replay_client.get(reverse("calculator:energy-card-detail", args=[card_id])).status_code == 403

        rotated_client = APIClient()
        rotated_client.cookies[ANON_SESSION_COOKIE_NAME] = new_cookie
        assert rotated_client.get(reverse("calculator:energy-card-detail", args=[card_id])).status_code == 200

        # 4. Expired session rejected
        anon_sess.expires_at = timezone.now() - timedelta(minutes=1)
        anon_sess.save(update_fields=["expires_at"])
        assert rotated_client.get(reverse("calculator:energy-card-detail", args=[card_id])).status_code == 403

        # 5. Revoked session rejected
        anon_sess.expires_at = timezone.now() + timedelta(days=1)
        anon_sess.is_revoked = True
        anon_sess.save(update_fields=["expires_at", "is_revoked"])
        assert rotated_client.get(reverse("calculator:energy-card-detail", args=[card_id])).status_code == 403


@pytest.mark.django_db
class TestPhase184OwnershipSeparation:
    def test_authenticated_user_cannot_access_other_user_or_anonymous_session(self, user_a, user_b):
        # Anonymous session creates history + card
        anon = APIClient()
        anon_calc = anon.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        anon_hid = anon_calc.data["history_id"]
        anon_card = anon.post(reverse("calculator:energy-card-create"), {"history_id": anon_hid}, format="json")
        anon_cid = anon_card.data["card"]["id"]
        anon_cookie = anon.cookies[ANON_SESSION_COOKIE_NAME].value

        # User A creates history + card
        client_a = APIClient()
        client_a.force_authenticate(user=user_a)
        a_calc = client_a.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        a_hid = a_calc.data["history_id"]
        a_card = client_a.post(reverse("calculator:energy-card-create"), {"history_id": a_hid}, format="json")
        a_cid = a_card.data["card"]["id"]

        # Authenticated User B cannot access User A's history/PDF/card
        client_b = APIClient()
        client_b.force_authenticate(user=user_b)
        assert client_b.post(reverse("calculator:solar-pdf"), {"history_id": a_hid}, format="json").status_code == 404
        assert client_b.post(reverse("calculator:energy-card-create"), {"history_id": a_hid}, format="json").status_code == 403
        assert client_b.get(reverse("calculator:energy-card-detail", args=[a_cid])).status_code == 403
        assert client_b.delete(reverse("calculator:energy-card-detail", args=[a_cid])).status_code == 403
        assert client_b.post(reverse("calculator:energy-card-download", args=[a_cid]), {"lang": "fa"}, format="json").status_code == 403
        assert client_b.post(
            reverse("calculator:energy-card-publish", args=[a_cid]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        ).status_code == 403
        assert client_b.post(reverse("calculator:energy-card-revoke", args=[a_cid]), {}, format="json").status_code == 403
        assert client_b.post(reverse("calculator:energy-card-regenerate", args=[a_cid]), {}, format="json").status_code == 403

        # Authenticated User B CANNOT access anonymous session's data even if sending anonymous cookie!
        client_b.cookies[ANON_SESSION_COOKIE_NAME] = anon_cookie
        assert client_b.get(reverse("calculator:energy-card-detail", args=[anon_cid])).status_code == 403
        assert client_b.post(reverse("calculator:solar-pdf"), {"history_id": anon_hid}, format="json").status_code == 404


@pytest.mark.django_db
class TestPhase184CookieAuthAndCsrfMatrix:
    def _csrf(self, client):
        res = client.get(reverse("users-auth:csrf"))
        assert res.status_code == 200
        return res.data["csrfToken"]

    def test_full_cookie_auth_csrf_bearer_and_conflict_matrix(self, user_a, user_b):
        client = APIClient(enforce_csrf_checks=True)
        me_url = reverse("users:profile")

        # 4. Request without cookie -> 401
        assert client.get(me_url).status_code == status.HTTP_401_UNAUTHORIZED

        # 2. Register with CSRF -> sets cookies
        csrf = self._csrf(client)
        reg_res = client.post(
            reverse("users-auth:register"),
            {
                "email": "newreg184@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "New Reg 184",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert reg_res.status_code == status.HTTP_201_CREATED
        assert ACCESS_COOKIE_NAME in reg_res.cookies
        assert REFRESH_COOKIE_NAME in reg_res.cookies

        # 1. Login as user_a -> sets Access & Refresh cookies
        csrf = self._csrf(client)
        login_res = client.post(
            reverse("users-auth:login"),
            {"email": user_a.email, "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert login_res.status_code == status.HTTP_200_OK
        csrf = self._csrf(client)
        access_val = login_res.cookies[ACCESS_COOKIE_NAME].value
        refresh_val = login_res.cookies[REFRESH_COOKIE_NAME].value

        # 3. Valid request with Access Cookie
        me_res = client.get(me_url)
        assert me_res.status_code == status.HTTP_200_OK
        assert me_res.data["email"] == user_a.email

        # 7-10. Unsafe methods (POST, PUT, PATCH, DELETE) without CSRF -> 403
        assert client.post(reverse("calculator:energy-card-create"), {"history_id": str(uuid.uuid4())}, format="json").status_code == 403
        assert client.put(me_url, {"full_name": "X"}, format="json").status_code == 403
        assert client.patch(me_url, {"full_name": "X"}, format="json").status_code == 403
        assert client.delete(me_url, {"password": "StrongPassword123!"}, format="json").status_code == 403

        # 11. Unsafe request WITH valid CSRF -> 200
        patch_res = client.patch(me_url, {"full_name": "User A Updated"}, format="json", HTTP_X_CSRFTOKEN=csrf)
        assert patch_res.status_code == status.HTTP_200_OK

        # 5. Expired Access Cookie -> 401
        expired_access = AccessToken.for_user(user_a)
        expired_access.set_exp(from_time=timezone.now() - timedelta(minutes=10), lifetime=timedelta(minutes=5))
        exp_client = APIClient(enforce_csrf_checks=True)
        exp_client.cookies[ACCESS_COOKIE_NAME] = str(expired_access)
        assert exp_client.get(me_url).status_code == status.HTTP_401_UNAUTHORIZED

        # 6. Tampered Access Cookie -> 401
        tampered_client = APIClient(enforce_csrf_checks=True)
        tampered_client.cookies[ACCESS_COOKIE_NAME] = access_val[:-4] + "XXXX"
        assert tampered_client.get(me_url).status_code == status.HTTP_401_UNAUTHORIZED

        # 12 & 13. Refresh succeeds & rotates; old refresh token rejected
        ref_res = client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=csrf)
        assert ref_res.status_code == status.HTTP_200_OK
        new_refresh_val = ref_res.cookies[REFRESH_COOKIE_NAME].value
        assert new_refresh_val != refresh_val

        reuse_client = APIClient(enforce_csrf_checks=True)
        reuse_csrf = self._csrf(reuse_client)
        reuse_client.cookies[REFRESH_COOKIE_NAME] = refresh_val
        assert reuse_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=reuse_csrf).status_code == 401

        # 14, 15, 16. Logout clears cookies & blacklists refresh token
        logout_res = client.post(reverse("users-auth:logout"), {}, format="json", HTTP_X_CSRFTOKEN=csrf)
        assert logout_res.status_code == status.HTTP_200_OK
        assert logout_res.cookies[ACCESS_COOKIE_NAME].value == ""
        assert logout_res.cookies[REFRESH_COOKIE_NAME].value == ""

        after_logout = APIClient(enforce_csrf_checks=True)
        al_csrf = self._csrf(after_logout)
        after_logout.cookies[REFRESH_COOKIE_NAME] = new_refresh_val
        assert after_logout.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=al_csrf).status_code == 401

        # 17, 18, 19. Bearer rejected (401), Bearer + Cookie conflict rejected (401)
        bearer_a = str(RefreshToken.for_user(user_a).access_token)
        bearer_b = str(RefreshToken.for_user(user_b).access_token)
        conflict_client = APIClient(enforce_csrf_checks=True)
        # Bearer B alone -> 401
        r_b = conflict_client.get(me_url, HTTP_AUTHORIZATION=f"Bearer {bearer_b}")
        assert r_b.status_code == 401

        # Cookie A + Bearer A -> 401
        conflict_client.cookies[ACCESS_COOKIE_NAME] = bearer_a
        r_same = conflict_client.get(me_url, HTTP_AUTHORIZATION=f"Bearer {bearer_a}")
        assert r_same.status_code == 401

        # Cookie A + Bearer B -> 401 (no identity switch)
        r_diff = conflict_client.get(me_url, HTTP_AUTHORIZATION=f"Bearer {bearer_b}")
        assert r_diff.status_code == 401

        # Invalid Bearer + Valid Cookie A -> 401 (no silent fallback)
        r_bad_bearer = conflict_client.get(me_url, HTTP_AUTHORIZATION="Bearer invalid.token.here")
        assert r_bad_bearer.status_code == 401


@pytest.mark.django_db
class TestPhase184AccountDeletionAndRollback:
    def test_account_deletion_post_checks_and_last_super_admin_guard(self, user_a, super_admin):
        client = APIClient()
        # Last super admin cannot delete self
        client.force_authenticate(user=super_admin)
        sa_del = client.delete(reverse("users:profile"), {"password": "StrongPassword123!"}, format="json")
        assert sa_del.status_code == status.HTTP_400_BAD_REQUEST
        assert User.objects.filter(id=super_admin.id).exists()

        # Login user_a with real HttpOnly cookies
        login_res = client.post(
            reverse("users-auth:login"),
            {"email": user_a.email, "password": "StrongPassword123!"},
            format="json",
        )
        assert login_res.status_code == status.HTTP_200_OK
        access_tok = login_res.cookies[ACCESS_COOKIE_NAME].value
        refresh_tok = login_res.cookies[REFRESH_COOKIE_NAME].value

        client.force_authenticate(user=user_a)
        calc = client.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        card = client.post(reverse("calculator:energy-card-create"), {"history_id": calc.data["history_id"]}, format="json")
        card_id = card.data["card"]["id"]
        pub = client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        )
        share_tok = pub.data["share_token"]

        # Wrong password rejected
        bad_del = client.delete(reverse("users:profile"), {"password": "WrongPassword!"}, format="json")
        assert bad_del.status_code == status.HTTP_400_BAD_REQUEST

        # Valid deletion
        ok_del = client.delete(reverse("users:profile"), {"password": "StrongPassword123!"}, format="json")
        assert ok_del.status_code == status.HTTP_200_OK
        assert ok_del.cookies[ACCESS_COOKIE_NAME].value == ""
        assert ok_del.cookies[REFRESH_COOKIE_NAME].value == ""
        assert ok_del.cookies[ANON_SESSION_COOKIE_NAME].value == ""

        # Post-deletion checks
        assert not User.objects.filter(id=user_a.id).exists()
        assert client.get(reverse("calculator:energy-card-public", args=[share_tok])).status_code == 404

        anon_check = APIClient()
        anon_check.cookies[REFRESH_COOKIE_NAME] = refresh_tok
        assert anon_check.post(reverse("users-auth:refresh"), {}, format="json").status_code == 401
        anon_check.cookies[ACCESS_COOKIE_NAME] = access_tok
        assert anon_check.get(reverse("users:profile")).status_code == 401

    def test_account_deletion_rolls_back_atomically_on_error(self, user_a, monkeypatch):
        client = APIClient()
        client.force_authenticate(user=user_a)
        calc = client.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        card = client.post(reverse("calculator:energy-card-create"), {"history_id": calc.data["history_id"]}, format="json")
        card_id = card.data["card"]["id"]
        client.post(
            reverse("calculator:energy-card-publish", args=[card_id]),
            {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
            format="json",
        )

        def boom(*args, **kwargs):
            raise RuntimeError("Simulated DB failure mid-deletion")

        monkeypatch.setattr(User, "delete", boom)
        with pytest.raises(RuntimeError, match="Simulated DB failure"):
            client.delete(reverse("users:profile"), {"password": "StrongPassword123!"}, format="json")

        # Everything rolled back intact
        assert User.objects.filter(id=user_a.id).exists()
        card_obj = EnergyCard.objects.get(id=card_id)
        assert card_obj.user_id == user_a.id
        assert card_obj.phone_number == "09123456789"
        assert card_obj.is_public is True
        assert EnergyCardShareToken.objects.filter(card=card_obj, is_active=True).exists()


@pytest.mark.django_db
class TestPhase184RateLimitingAudit:
    def test_rate_limit_cannot_be_bypassed_by_cookie_or_xff_spoof(self, monkeypatch):
        from rest_framework.throttling import SimpleRateThrottle
        cache.clear()
        rf_settings = dict(settings.REST_FRAMEWORK)
        rates = {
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
        rf_settings["DEFAULT_THROTTLE_CLASSES"] = []
        rf_settings["DEFAULT_THROTTLE_RATES"] = rates
        rf_settings["NUM_PROXIES"] = 1
        monkeypatch.setattr(SimpleRateThrottle, "THROTTLE_RATES", rates)

        with override_settings(REST_FRAMEWORK=rf_settings):
            client = APIClient()
            statuses = []
            for i in range(17):
                # Rotate cookie & spoof left-most X-Forwarded-For while proxy IP stays 203.0.113.10
                client.cookies[ANON_SESSION_COOKIE_NAME] = f"forged-{i}"
                res = client.post(
                    reverse("calculator:energy-card-create"),
                    {"history_id": str(uuid.uuid4())},
                    format="json",
                    HTTP_X_FORWARDED_FOR=f"198.51.100.{i + 1}, 203.0.113.10",
                )
                statuses.append(res.status_code)
            assert status.HTTP_429_TOO_MANY_REQUESTS in statuses
        cache.clear()


@pytest.mark.django_db(transaction=True)
class TestPhase184PostgresConcurrency:
    def test_concurrent_share_token_publish_and_gamification_unlock(self, user_a):
        client = APIClient()
        client.force_authenticate(user=user_a)
        calc = client.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
        card = client.post(reverse("calculator:energy-card-create"), {"history_id": calc.data["history_id"]}, format="json")
        card_id = card.data["card"]["id"]

        def publish_worker(_idx):
            close_old_connections()
            c = APIClient()
            c.force_authenticate(user=user_a)
            res = c.post(
                reverse("calculator:energy-card-publish", args=[card_id]),
                {"phone_number": "09123456789", "phone_consent": True, "sharing_consent": True},
                format="json",
            )
            close_old_connections()
            return res.status_code

        with ThreadPoolExecutor(max_workers=4) as pool:
            results = list(pool.map(publish_worker, range(6)))

        assert all(code == 200 for code in results)
        # UniqueConstraint + select_for_update guarantees exactly 1 active share token
        assert EnergyCardShareToken.objects.filter(card_id=card_id, is_active=True).count() == 1

        # Concurrent achievement unlock
        def unlock_worker(_idx):
            close_old_connections()
            res = unlock_achievement("first_calculation", user=user_a)
            close_old_connections()
            return res

        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(unlock_worker, range(6)))

        assert UserAchievement.objects.filter(user=user_a, achievement__code="first_calculation").count() == 1
