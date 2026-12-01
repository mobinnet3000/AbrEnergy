"""
Phase 18.4.2.2 — Critical Authentication Security Remediation & Defense-in-Depth Tests.

Covers all 14 mandatory browser attack-surface negative tests (Section 2.4),
credential conflict & fallback prevention (Section 2.3),
production cookie/CSRF enforcement, refresh rotation/reuse detection,
account deletion revocation & cookie clearing, and contact/inquiry access control.
"""

import json
import pytest
from datetime import timedelta
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.calculator.models import AnonymousSession
from apps.calculator.session import ANON_SESSION_COOKIE_NAME
from apps.contacts.models import ContactRequest, ProjectInquiry
from apps.users.authentication import ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.mark.django_db
class TestPhase18422BrowserAttackSurface:
    def _create_user(self, email="sec18422@abarenergy.test", password="StrongPassword123!"):
        return User.objects.create_user(
            email=email,
            password=password,
            full_name="Security Test User",
            role=UserRole.CUSTOMER,
        )

    def test_01_browser_login_cannot_retrieve_raw_jwts(self):
        self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        res = client.post(
            reverse("users-auth:login"),
            {"email": "sec18422@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_200_OK
        raw_body = res.content.decode("utf-8")
        assert "eyJ" not in raw_body
        assert "access" not in res.data
        assert "refresh" not in res.data
        assert "tokens" not in res.data

    def test_02_browser_registration_cannot_retrieve_raw_jwts(self):
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        res = client.post(
            reverse("users-auth:register"),
            {
                "email": "reg18422@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "Reg User",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_201_CREATED
        raw_body = res.content.decode("utf-8")
        assert "eyJ" not in raw_body
        assert "access" not in res.data
        assert "refresh" not in res.data
        assert "tokens" not in res.data

    def test_03_cookie_refresh_rejects_raw_json_refresh_token(self):
        user = self._create_user()
        refresh_str = str(RefreshToken.for_user(user))
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        res = client.post(
            reverse("users-auth:refresh"),
            {"refresh": refresh_str},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert "eyJ" not in res.content.decode("utf-8")

    def test_04_and_05_removed_token_endpoints_and_no_alternate_issuance(self):
        user = self._create_user()
        refresh_str = str(RefreshToken.for_user(user))
        client = APIClient()

        for path, payload in [
            ("/api/v1/auth/token/", {"email": "sec18422@abarenergy.test", "password": "StrongPassword123!"}),
            ("/api/v1/auth/token/refresh/", {"refresh": refresh_str}),
            ("/api/v1/token/", {"email": "sec18422@abarenergy.test", "password": "StrongPassword123!"}),
        ]:
            res = client.post(path, payload, format="json")
            assert res.status_code == status.HTTP_404_NOT_FOUND
            assert "eyJ" not in res.content.decode("utf-8")

    @override_settings(DEBUG=False)
    def test_06_and_07_cookies_are_httponly_and_secure_in_production(self):
        self._create_user()
        client = APIClient()
        res = client.post(
            reverse("users-auth:login"),
            {"email": "sec18422@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
        )
        assert res.status_code == status.HTTP_200_OK
        for cookie_name in (ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME):
            cookie = res.cookies[cookie_name]
            assert cookie["httponly"] is True
            assert cookie["secure"] is True
            assert cookie["samesite"] == "Lax"
        assert res.cookies[ACCESS_COOKIE_NAME]["path"] == "/api/v1/"
        assert res.cookies[REFRESH_COOKIE_NAME]["path"] == "/api/v1/auth/"

    def test_08_09_10_csrf_enforcement_on_unsafe_cookie_requests(self):
        self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        login_res = client.post(
            reverse("users-auth:login"),
            {"email": "sec18422@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        assert login_res.status_code == status.HTTP_200_OK
        post_login_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        # 8. Missing CSRF fails (403)
        no_csrf = client.patch("/api/v1/users/me/", {"full_name": "No CSRF"}, format="json")
        assert no_csrf.status_code == status.HTTP_403_FORBIDDEN

        # 9. Invalid CSRF fails (403)
        bad_csrf = client.patch(
            "/api/v1/users/me/",
            {"full_name": "Bad CSRF"},
            format="json",
            HTTP_X_CSRFTOKEN="invalid-csrf-token-value",
        )
        assert bad_csrf.status_code == status.HTTP_403_FORBIDDEN

        # 10. Valid post-login CSRF succeeds (200)
        ok_csrf = client.patch(
            "/api/v1/users/me/",
            {"full_name": "Valid CSRF"},
            format="json",
            HTTP_X_CSRFTOKEN=post_login_csrf,
        )
        assert ok_csrf.status_code == status.HTTP_200_OK
        assert ok_csrf.data["full_name"] == "Valid CSRF"

    def test_11_12_14_logout_rotation_and_expired_or_revoked_reuse(self):
        user = self._create_user()
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        login_res = client.post(
            reverse("users-auth:login"),
            {"email": "sec18422@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        first_refresh = login_res.cookies[REFRESH_COOKIE_NAME].value
        post_login_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        # Refresh rotates token
        ref_res = client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=post_login_csrf)
        assert ref_res.status_code == status.HTTP_200_OK
        second_refresh = ref_res.cookies[REFRESH_COOKIE_NAME].value
        assert second_refresh != first_refresh

        # Replaying rotated-out first_refresh fails (401)
        replay_client = APIClient(enforce_csrf_checks=True)
        replay_csrf = replay_client.get(reverse("users-auth:csrf")).data["csrfToken"]
        replay_client.cookies[REFRESH_COOKIE_NAME] = first_refresh
        assert (
            replay_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=replay_csrf).status_code
            == status.HTTP_401_UNAUTHORIZED
        )

        # Logout revokes second_refresh and clears cookies
        logout_res = client.post(reverse("users-auth:logout"), {}, format="json", HTTP_X_CSRFTOKEN=post_login_csrf)
        assert logout_res.status_code == status.HTTP_200_OK
        assert logout_res.cookies[ACCESS_COOKIE_NAME].value == ""
        assert logout_res.cookies[REFRESH_COOKIE_NAME].value == ""

        # Replaying logged-out second_refresh fails (401)
        replay_client.cookies[REFRESH_COOKIE_NAME] = second_refresh
        assert (
            replay_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=replay_csrf).status_code
            == status.HTTP_401_UNAUTHORIZED
        )

        # Expired access token cannot be used
        expired_access = AccessToken.for_user(user)
        expired_access.set_exp(lifetime=timedelta(seconds=-10))
        exp_client = APIClient()
        exp_client.cookies[ACCESS_COOKIE_NAME] = str(expired_access)
        assert exp_client.get("/api/v1/users/me/").status_code == status.HTTP_401_UNAUTHORIZED

    def test_13_credential_conflicts_and_no_fallback(self):
        user_a = self._create_user(email="usera@abarenergy.test")
        user_b = self._create_user(email="userb@abarenergy.test")
        token_a = str(AccessToken.for_user(user_a))
        token_b = str(AccessToken.for_user(user_b))

        # Both Cookie (User A) and Authorization: Bearer (User B) supplied -> 401, no identity switch
        client = APIClient()
        client.cookies[ACCESS_COOKIE_NAME] = token_a
        conflict_res = client.get("/api/v1/users/me/", HTTP_AUTHORIZATION=f"Bearer {token_b}")
        assert conflict_res.status_code == status.HTTP_401_UNAUTHORIZED

        # Invalid Cookie + valid Bearer -> 401, no fallback
        client.cookies[ACCESS_COOKIE_NAME] = "invalid.jwt.cookie"
        assert client.get("/api/v1/users/me/", HTTP_AUTHORIZATION=f"Bearer {token_b}").status_code == status.HTTP_401_UNAUTHORIZED

        # Valid Bearer alone on AllowAny endpoint -> 401 (never silently treated as anonymous)
        assert client.get("/api/v1/calculator/catalog/appliances/", HTTP_AUTHORIZATION=f"Bearer {token_b}").status_code == status.HTTP_401_UNAUTHORIZED

        # Invalid Cookie on AllowAny endpoint -> 401 (never silently falls back to anonymous)
        client.cookies[ACCESS_COOKIE_NAME] = "invalid.jwt.cookie"
        assert client.get("/api/v1/calculator/catalog/appliances/").status_code == status.HTTP_401_UNAUTHORIZED

    def test_account_deletion_clears_cookies_and_blacklists_refresh(self):
        self._create_user(email="del18422@abarenergy.test")
        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]
        login_res = client.post(
            reverse("users-auth:login"),
            {"email": "del18422@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        refresh_val = login_res.cookies[REFRESH_COOKIE_NAME].value
        post_login_csrf = client.get(reverse("users-auth:csrf")).data["csrfToken"]

        del_res = client.delete(
            "/api/v1/users/me/",
            data=json.dumps({"password": "StrongPassword123!"}),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=post_login_csrf,
        )
        assert del_res.status_code == status.HTTP_200_OK
        assert del_res.cookies[ACCESS_COOKIE_NAME].value == ""
        assert del_res.cookies[REFRESH_COOKIE_NAME].value == ""
        assert del_res.cookies[ANON_SESSION_COOKIE_NAME].value == ""

        # Refresh cookie from deleted user cannot be reused
        replay_client = APIClient(enforce_csrf_checks=True)
        replay_csrf = replay_client.get(reverse("users-auth:csrf")).data["csrfToken"]
        replay_client.cookies[REFRESH_COOKIE_NAME] = refresh_val
        assert (
            replay_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=replay_csrf).status_code
            == status.HTTP_401_UNAUTHORIZED
        )

    def test_contact_and_inquiry_admin_endpoints_reject_anonymous_and_customer(self):
        contact = ContactRequest.objects.create(
            full_name="Private Contact", email="priv@example.com", phone="09120000001", message="Help"
        )
        inquiry = ProjectInquiry.objects.create(
            name="Private Inquiry", phone="09120000002", email="inq@example.com", city="Tehran", project_type="on_grid"
        )
        anon_client = APIClient()
        assert anon_client.get("/api/v1/admin/contact-requests/").status_code == status.HTTP_401_UNAUTHORIZED
        assert anon_client.get(f"/api/v1/admin/contact-requests/{contact.id}/").status_code == status.HTTP_401_UNAUTHORIZED
        assert anon_client.get("/api/v1/admin/project-inquiries/").status_code == status.HTTP_401_UNAUTHORIZED
        assert anon_client.get(f"/api/v1/admin/project-inquiries/{inquiry.id}/").status_code == status.HTTP_401_UNAUTHORIZED

        cust = self._create_user(email="cust18422@abarenergy.test")
        cust_client = APIClient()
        cust_client.force_authenticate(user=cust)
        assert cust_client.get("/api/v1/admin/contact-requests/").status_code == status.HTTP_403_FORBIDDEN
        assert cust_client.get(f"/api/v1/admin/contact-requests/{contact.id}/").status_code == status.HTTP_403_FORBIDDEN
        assert cust_client.get("/api/v1/admin/project-inquiries/").status_code == status.HTTP_403_FORBIDDEN
        assert cust_client.get(f"/api/v1/admin/project-inquiries/{inquiry.id}/").status_code == status.HTTP_403_FORBIDDEN
