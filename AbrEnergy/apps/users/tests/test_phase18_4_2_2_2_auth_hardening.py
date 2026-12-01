"""
Phase 18.4.2.2.2 — Authentication CSRF Hardening & Complete Session Revocation Tests.

Covers all mandatory HTTP-level security tests from Section 5:
- FIND-01: Explicit CSRF enforcement on Login and Registration (tests 1-10)
- Session fixation & anonymous-to-authenticated isolation (tests 11-15)
- FIND-02: Complete refresh & access token revocation on password change,
  concurrency safety, cookie clearing, and other-user isolation (tests 16-23)
- Password reset stub audit verification
"""

from concurrent.futures import ThreadPoolExecutor
import pytest
from django.db import close_old_connections
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from apps.calculator.models import AnonymousSession, CalculationHistory
from apps.calculator.session import ANON_SESSION_COOKIE_NAME, create_anonymous_session
from apps.users.authentication import ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.mark.django_db
class TestPhase184222LoginRegisterCSRF:
    """Section 5.1 — CSRF tests (1-10)."""

    def _create_user(self, email="csrf184222@abarenergy.test", password="StrongPassword123!"):
        return User.objects.create_user(
            email=email,
            password=password,
            full_name="CSRF Test User",
            role=UserRole.CUSTOMER,
        )

    def test_01_07_09_login_without_csrf_rejected_no_cookies_no_session(self):
        self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        res = client.post(
            reverse("users-auth:login"),
            {"email": "csrf184222@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert ACCESS_COOKIE_NAME not in res.cookies
        assert REFRESH_COOKIE_NAME not in res.cookies
        assert "eyJ" not in res.content.decode("utf-8")

    def test_02_07_09_login_with_invalid_or_mismatched_csrf_rejected(self):
        self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        client.get(reverse("users-auth:csrf"))

        res = client.post(
            reverse("users-auth:login"),
            {"email": "csrf184222@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN="invalid-or-mismatched-csrf-token",
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert ACCESS_COOKIE_NAME not in res.cookies
        assert REFRESH_COOKIE_NAME not in res.cookies

    def test_03_10_login_with_valid_csrf_succeeds_without_raw_jwts(self):
        self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        pre_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        pre_secret = client.cookies["csrftoken"].value

        res = client.post(
            reverse("users-auth:login"),
            {"email": "csrf184222@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=pre_csrf,
        )
        assert res.status_code == status.HTTP_200_OK
        assert ACCESS_COOKIE_NAME in res.cookies
        assert REFRESH_COOKIE_NAME in res.cookies
        assert res.cookies[ACCESS_COOKIE_NAME]["httponly"] is True
        assert res.cookies[REFRESH_COOKIE_NAME]["httponly"] is True
        body = res.content.decode("utf-8")
        assert "eyJ" not in body
        assert "access" not in res.data
        assert "refresh" not in res.data

        # Actual CSRF secret must rotate on login
        post_secret = client.cookies["csrftoken"].value
        assert post_secret != pre_secret

        # Old CSRF token must be rejected on subsequent unsafe requests
        old_csrf_logout = client.post(
            reverse("users-auth:logout"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=pre_csrf,
        )
        assert old_csrf_logout.status_code == status.HTTP_403_FORBIDDEN

        # New CSRF token succeeds on subsequent unsafe requests & can be fetched after logout
        new_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        new_csrf_logout = client.post(
            reverse("users-auth:logout"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=new_csrf,
        )
        assert new_csrf_logout.status_code == status.HTTP_200_OK
        assert client.get(reverse("users-auth:csrf")).status_code == status.HTTP_200_OK

    def test_failed_login_does_not_issue_cookies_or_rotate_csrf_secret(self):
        self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        pre_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        pre_secret = client.cookies["csrftoken"].value

        res = client.post(
            reverse("users-auth:login"),
            {"email": "csrf184222@abarenergy.test", "password": "WrongPassword!"},
            format="json",
            HTTP_X_CSRFTOKEN=pre_csrf,
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED
        assert ACCESS_COOKIE_NAME not in res.cookies
        assert REFRESH_COOKIE_NAME not in res.cookies
        assert client.cookies["csrftoken"].value == pre_secret

    def test_04_08_09_registration_without_csrf_rejected_no_user_created(self):
        client = APIClient(enforce_csrf_checks=True)
        res = client.post(
            reverse("users-auth:register"),
            {
                "email": "nocsrf_reg@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "No CSRF User",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert not User.objects.filter(email="nocsrf_reg@abarenergy.test").exists()
        assert ACCESS_COOKIE_NAME not in res.cookies
        assert REFRESH_COOKIE_NAME not in res.cookies

    def test_05_08_09_registration_with_invalid_csrf_rejected_no_user_created(self):
        client = APIClient(enforce_csrf_checks=True)
        client.get(reverse("users-auth:csrf"))
        res = client.post(
            reverse("users-auth:register"),
            {
                "email": "badcsrf_reg@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "Bad CSRF User",
            },
            format="json",
            HTTP_X_CSRFTOKEN="invalid-csrf-token",
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert not User.objects.filter(email="badcsrf_reg@abarenergy.test").exists()
        assert ACCESS_COOKIE_NAME not in res.cookies
        assert REFRESH_COOKIE_NAME not in res.cookies

    def test_06_10_registration_with_valid_csrf_succeeds_without_raw_jwts(self):
        client = APIClient(enforce_csrf_checks=True)
        pre_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        pre_secret = client.cookies["csrftoken"].value

        res = client.post(
            reverse("users-auth:register"),
            {
                "email": "okcsrf_reg@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "Valid CSRF User",
            },
            format="json",
            HTTP_X_CSRFTOKEN=pre_csrf,
        )
        assert res.status_code == status.HTTP_201_CREATED
        assert User.objects.filter(email="okcsrf_reg@abarenergy.test").exists()
        assert ACCESS_COOKIE_NAME in res.cookies
        assert REFRESH_COOKIE_NAME in res.cookies
        body = res.content.decode("utf-8")
        assert "eyJ" not in body
        assert "access" not in res.data
        assert "refresh" not in res.data

        # Actual CSRF secret must rotate on registration
        post_secret = client.cookies["csrftoken"].value
        assert post_secret != pre_secret

        # Old CSRF token rejected; new CSRF token succeeds
        assert (
            client.post(reverse("users-auth:logout"), {}, format="json", HTTP_X_CSRFTOKEN=pre_csrf).status_code
            == status.HTTP_403_FORBIDDEN
        )
        new_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        assert (
            client.post(reverse("users-auth:logout"), {}, format="json", HTTP_X_CSRFTOKEN=new_csrf).status_code
            == status.HTTP_200_OK
        )

    @pytest.mark.parametrize(
        "weak_password",
        [
            "short1!",      # too short (< 8)
            "password",     # CommonPasswordValidator
            "12345678",     # NumericPasswordValidator + CommonPasswordValidator
        ],
    )
    def test_register_enforces_django_password_validators(self, weak_password):
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        res = client.post(
            reverse("users-auth:register"),
            {
                "email": "weak_reg@abarenergy.test",
                "password": weak_password,
                "password_confirm": weak_password,
                "full_name": "Weak Password User",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert not User.objects.filter(email="weak_reg@abarenergy.test").exists()


@pytest.mark.django_db
class TestPhase184222SessionFixation:
    """Section 5.2 — Session fixation & ownership isolation tests (11-15)."""

    def test_11_12_13_15_login_revokes_anonymous_session_and_preserves_isolation(self):
        victim = User.objects.create_user(
            email="victim184222@abarenergy.test",
            password="StrongPassword123!",
            full_name="Victim User",
            role=UserRole.CUSTOMER,
        )
        victim_hist = CalculationHistory.objects.create(
            user=victim,
            daily_consumption=12,
            irradiation=5.0,
            battery_type="lithium",
            panel_capacity=3.0,
            battery_capacity=200,
            estimated_cost=100000000,
        )

        # Attacker/stale anonymous session with its own anonymous record
        anon_session, signed_anon = create_anonymous_session()
        anon_hist = CalculationHistory.objects.create(
            session_id=str(anon_session.id),
            daily_consumption=8,
            irradiation=5.0,
            battery_type="lithium",
            panel_capacity=2.0,
            battery_capacity=150,
            estimated_cost=60000000,
        )

        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        client.cookies[ANON_SESSION_COOKIE_NAME] = signed_anon

        login_res = client.post(
            reverse("users-auth:login"),
            {"email": "victim184222@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert login_res.status_code == status.HTTP_200_OK

        # Anonymous session is revoked server-side and cookie is cleared
        anon_session.refresh_from_db()
        assert anon_session.is_revoked is True
        assert login_res.cookies[ANON_SESSION_COOKIE_NAME].value == ""

        # Anonymous record is NOT silently merged into victim
        anon_hist.refresh_from_db()
        assert anon_hist.user is None
        assert client.get(f"/api/v1/calculator/history/{anon_hist.id}/").status_code in (403, 404)

        # Attacker holding old anonymous cookie cannot access victim's private record
        attacker_client = APIClient(enforce_csrf_checks=True)
        attacker_client.cookies[ANON_SESSION_COOKIE_NAME] = signed_anon
        assert attacker_client.get(f"/api/v1/calculator/history/{victim_hist.id}/").status_code in (401, 403, 404)

    def test_14_15_registration_revokes_anonymous_session_and_isolates_records(self):
        anon_session, signed_anon = create_anonymous_session()
        anon_hist = CalculationHistory.objects.create(
            session_id=str(anon_session.id),
            daily_consumption=10,
            irradiation=5.0,
            battery_type="lithium",
            panel_capacity=2.5,
            battery_capacity=180,
            estimated_cost=75000000,
        )

        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        client.cookies[ANON_SESSION_COOKIE_NAME] = signed_anon

        reg_res = client.post(
            reverse("users-auth:register"),
            {
                "email": "newreg184222@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "New Reg User",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert reg_res.status_code == status.HTTP_201_CREATED

        anon_session.refresh_from_db()
        assert anon_session.is_revoked is True
        assert reg_res.cookies[ANON_SESSION_COOKIE_NAME].value == ""
        anon_hist.refresh_from_db()
        assert anon_hist.user is None
        assert client.get(f"/api/v1/calculator/history/{anon_hist.id}/").status_code in (403, 404)


@pytest.mark.django_db
class TestPhase184222PasswordChangeRevocation:
    """Section 5.3 & 5.4 — Complete credential revocation after password change (tests 16-23)."""

    def _login_client(self, email, password="OldPassword123!"):
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        res = client.post(
            reverse("users-auth:login"),
            {"email": email, "password": password},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_200_OK
        return client, csrf, res

    def test_16_17_18_19_20_21_23_password_change_revokes_all_sessions_and_preserves_other_users(self):
        user_a = User.objects.create_user(
            email="pwchange_a@abarenergy.test",
            password="OldPassword123!",
            full_name="User A",
            role=UserRole.CUSTOMER,
        )
        user_b = User.objects.create_user(
            email="pwchange_b@abarenergy.test",
            password="OtherPassword123!",
            full_name="User B",
            role=UserRole.CUSTOMER,
        )

        # User A logs in on two devices; User B logs in on one device
        client_a1, csrf_a1, res_a1 = self._login_client("pwchange_a@abarenergy.test")
        client_a2, csrf_a2, res_a2 = self._login_client("pwchange_a@abarenergy.test")
        client_b, csrf_b, _ = self._login_client("pwchange_b@abarenergy.test", "OtherPassword123!")

        old_access_a1 = res_a1.cookies[ACCESS_COOKIE_NAME].value
        old_refresh_a1 = res_a1.cookies[REFRESH_COOKIE_NAME].value
        old_access_a2 = res_a2.cookies[ACCESS_COOKIE_NAME].value
        old_refresh_a2 = res_a2.cookies[REFRESH_COOKIE_NAME].value

        # Change password on device 1 (POST works just like frontend authApi.changePassword)
        # Note: use post-login CSRF token since login rotates CSRF secret
        csrf_a1_post = client_a1.get(reverse("users-auth:csrf")).data["csrfToken"]
        cp_res = client_a1.post(
            reverse("users-auth:password-change"),
            {"old_password": "OldPassword123!", "new_password": "NewStrongPassword456!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_a1_post,
        )
        assert cp_res.status_code == status.HTTP_200_OK
        # 23. Cookies cleared
        assert cp_res.cookies[ACCESS_COOKIE_NAME].value == ""
        assert cp_res.cookies[REFRESH_COOKIE_NAME].value == ""

        user_a.refresh_from_db()
        assert user_a.token_version == 2

        # 16. Every outstanding refresh token for User A is blacklisted
        outstanding_a = OutstandingToken.objects.filter(user=user_a)
        assert outstanding_a.count() >= 2
        for tok in outstanding_a:
            assert BlacklistedToken.objects.filter(token=tok).exists()

        # 17 & 20. Old access tokens from both devices fail with 401
        for old_access in (old_access_a1, old_access_a2):
            c = APIClient()
            c.cookies[ACCESS_COOKIE_NAME] = old_access
            assert c.get("/api/v1/users/me/").status_code == status.HTTP_401_UNAUTHORIZED

        # 19. Refresh with old refresh tokens from both devices fails with 401
        for old_refresh in (old_refresh_a1, old_refresh_a2):
            c = APIClient(enforce_csrf_checks=True)
            c_csrf = c.get(reverse("users-auth:csrf")).data["csrfToken"]
            c.cookies[REFRESH_COOKIE_NAME] = old_refresh
            assert (
                c.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=c_csrf).status_code
                == status.HTTP_401_UNAUTHORIZED
            )

        # 21. User B's tokens remain completely valid
        csrf_b_post = client_b.get(reverse("users-auth:csrf")).data["csrfToken"]
        assert client_b.get("/api/v1/users/me/").status_code == status.HTTP_200_OK
        assert (
            client_b.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=csrf_b_post).status_code
            == status.HTTP_200_OK
        )

        # 18. New login with new password succeeds and issues working credentials
        new_client, _, _ = self._login_client("pwchange_a@abarenergy.test", "NewStrongPassword456!")
        assert new_client.get("/api/v1/users/me/").status_code == status.HTTP_200_OK

    @pytest.mark.parametrize(
        "weak_password",
        [
            "short1!",      # too short (< 8)
            "password",     # CommonPasswordValidator
            "12345678",     # NumericPasswordValidator + CommonPasswordValidator
        ],
    )
    def test_change_password_enforces_validators_without_rotating_version(self, weak_password):
        user = User.objects.create_user(
            email="pwpolicy@abarenergy.test",
            password="ValidOldPassword123!",
            full_name="Policy User",
            role=UserRole.CUSTOMER,
        )
        client, _, _ = self._login_client("pwpolicy@abarenergy.test", "ValidOldPassword123!")
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        res = client.post(
            reverse("users-auth:password-change"),
            {"old_password": "ValidOldPassword123!", "new_password": weak_password},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        user.refresh_from_db()
        assert user.token_version == 1
        assert user.check_password("ValidOldPassword123!")

    def test_change_password_wrong_old_password_rejected_without_rotating_version(self):
        user = User.objects.create_user(
            email="wrongoldpw@abarenergy.test",
            password="ValidOldPassword123!",
            full_name="Wrong Old PW User",
            role=UserRole.CUSTOMER,
        )
        client, _, _ = self._login_client("wrongoldpw@abarenergy.test", "ValidOldPassword123!")
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        res = client.post(
            reverse("users-auth:password-change"),
            {"old_password": "IncorrectOldPassword!", "new_password": "StrongNewPassword456!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        user.refresh_from_db()
        assert user.token_version == 1
        assert user.check_password("ValidOldPassword123!")

    def test_password_reset_stub_returns_501_and_does_not_alter_password_or_version(self):
        user = User.objects.create_user(
            email="reset_stub@abarenergy.test",
            password="InitialPassword123!",
            full_name="Reset Stub User",
            role=UserRole.CUSTOMER,
        )
        client = APIClient()
        res = client.post(reverse("users-auth:password-reset"), {"email": user.email}, format="json")
        assert res.status_code == status.HTTP_501_NOT_IMPLEMENTED
        assert res.data.get("code") == "not_implemented"
        user.refresh_from_db()
        assert user.token_version == 1
        assert user.check_password("InitialPassword123!")


@pytest.mark.django_db(transaction=True)
class TestPhase184222ConcurrentRefreshAndPasswordChange:
    """Section 5.3 test 22 — Concurrent refresh/password-change cannot restore an old session."""

    def test_22_concurrent_refresh_and_password_change_cannot_survive(self):
        user = User.objects.create_user(
            email="concurrent184222@abarenergy.test",
            password="InitialPassword123!",
            full_name="Concurrent User",
            role=UserRole.CUSTOMER,
        )
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        login_res = client.post(
            reverse("users-auth:login"),
            {"email": "concurrent184222@abarenergy.test", "password": "InitialPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert login_res.status_code == status.HTTP_200_OK
        initial_access = login_res.cookies[ACCESS_COOKIE_NAME].value
        initial_refresh = login_res.cookies[REFRESH_COOKIE_NAME].value

        def do_password_change():
            close_old_connections()
            c = APIClient(enforce_csrf_checks=True)
            c_csrf = c.get(reverse("users-auth:csrf")).data["csrfToken"]
            c.cookies[ACCESS_COOKIE_NAME] = initial_access
            r = c.post(
                reverse("users-auth:password-change"),
                {"old_password": "InitialPassword123!", "new_password": "UpdatedPassword789!"},
                format="json",
                HTTP_X_CSRFTOKEN=c_csrf,
            )
            close_old_connections()
            return r

        def do_refresh():
            close_old_connections()
            c = APIClient(enforce_csrf_checks=True)
            c_csrf = c.get(reverse("users-auth:csrf")).data["csrfToken"]
            c.cookies[REFRESH_COOKIE_NAME] = initial_refresh
            r = c.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=c_csrf)
            close_old_connections()
            return r

        with ThreadPoolExecutor(max_workers=2) as pool:
            f_cp = pool.submit(do_password_change)
            f_ref = pool.submit(do_refresh)
            cp_res = f_cp.result()
            ref_res = f_ref.result()

        assert cp_res.status_code == status.HTTP_200_OK
        # Regardless of which thread acquired the row lock first, any token from
        # before or during the race MUST be unusable afterwards.
        if ref_res.status_code == status.HTTP_200_OK:
            raced_access = ref_res.cookies[ACCESS_COOKIE_NAME].value
            raced_refresh = ref_res.cookies[REFRESH_COOKIE_NAME].value
            check_client = APIClient(enforce_csrf_checks=True)
            check_csrf = check_client.get(reverse("users-auth:csrf")).data["csrfToken"]
            check_client.cookies[ACCESS_COOKIE_NAME] = raced_access
            assert check_client.get("/api/v1/users/me/").status_code == status.HTTP_401_UNAUTHORIZED
            check_client.cookies[REFRESH_COOKIE_NAME] = raced_refresh
            assert (
                check_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=check_csrf).status_code
                == status.HTTP_401_UNAUTHORIZED
            )
        else:
            assert ref_res.status_code == status.HTTP_401_UNAUTHORIZED
