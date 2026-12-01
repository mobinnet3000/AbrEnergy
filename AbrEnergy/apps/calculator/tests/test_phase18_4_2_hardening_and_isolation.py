"""
Phase 18.4.2 — Authentication Response Hardening (AUD-05),
Account Deletion Contact/Inquiry PII Preservation (AUD-01),
and Full Principal Ownership Isolation Matrix (AUD-02).
"""

import logging
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import EnergyCard
from apps.calculator.session import ANON_SESSION_COOKIE_NAME
from apps.contacts.models import ContactRequest, ProjectInquiry
from apps.core.models import ActivityLog
from apps.users.authentication import ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME
from apps.users.choices import UserRole
from apps.users.models import User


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


def _create_principal_assets(client: APIClient, phone: str = "09121112233"):
    calc_res = client.post(reverse("calculator:solar-calculate"), _calc_payload(), format="json")
    assert calc_res.status_code == status.HTTP_200_OK
    history_id = calc_res.data["history_id"]

    card_res = client.post(
        reverse("calculator:energy-card-create"),
        {"history_id": history_id, "display_name": "Principal Owner"},
        format="json",
    )
    assert card_res.status_code == status.HTTP_201_CREATED
    card_id = card_res.data["card"]["id"]

    pub_res = client.post(
        reverse("calculator:energy-card-publish", args=[card_id]),
        {
            "phone_number": phone,
            "phone_consent": True,
            "sharing_consent": True,
            "consent_version": "v1.0",
        },
        format="json",
    )
    assert pub_res.status_code == status.HTTP_200_OK
    share_token = pub_res.data["share_token"]

    return {"history_id": history_id, "card_id": card_id, "share_token": share_token}


@pytest.mark.django_db
class TestPhase1842AuthResponseHardening:
    def test_browser_register_and_login_omit_raw_jwts_and_issue_httponly_cookies(self):
        client = APIClient()

        # 1. Browser Register
        reg_res = client.post(
            reverse("users-auth:register"),
            {
                "email": "browser1842@abarenergy.test",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "full_name": "Browser User 1842",
            },
            format="json",
        )
        assert reg_res.status_code == status.HTTP_201_CREATED
        assert "access" not in reg_res.data
        assert "refresh" not in reg_res.data
        assert "tokens" not in reg_res.data
        assert reg_res.data["user"]["email"] == "browser1842@abarenergy.test"
        assert ACCESS_COOKIE_NAME in reg_res.cookies
        assert REFRESH_COOKIE_NAME in reg_res.cookies
        assert reg_res.cookies[ACCESS_COOKIE_NAME]["httponly"] is True
        assert reg_res.cookies[ACCESS_COOKIE_NAME]["secure"] is True
        assert reg_res.cookies[ACCESS_COOKIE_NAME]["samesite"] == "Lax"
        assert reg_res.cookies[REFRESH_COOKIE_NAME]["httponly"] is True
        assert reg_res.cookies[REFRESH_COOKIE_NAME]["secure"] is True

        # 2. Browser Login (fresh client with CSRF checks enabled)
        login_client = APIClient(enforce_csrf_checks=True)
        csrf_res = login_client.get(reverse("users-auth:csrf"))
        assert csrf_res.status_code == status.HTTP_200_OK
        csrf_token = csrf_res.data["csrfToken"]

        login_res = login_client.post(
            reverse("users-auth:login"),
            {"email": "browser1842@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        assert login_res.status_code == status.HTTP_200_OK
        assert "access" not in login_res.data
        assert "refresh" not in login_res.data
        assert "tokens" not in login_res.data
        assert login_res.data["user"]["email"] == "browser1842@abarenergy.test"
        assert ACCESS_COOKIE_NAME in login_res.cookies
        assert REFRESH_COOKIE_NAME in login_res.cookies
        old_refresh_cookie = login_res.cookies[REFRESH_COOKIE_NAME].value
        csrf_token = login_client.get(reverse("users-auth:csrf")).data["csrfToken"]

        # 3. CSRF enforcement on cookie refresh & logout
        assert login_client.post(reverse("users-auth:refresh"), {}, format="json").status_code == status.HTTP_403_FORBIDDEN
        assert login_client.post(reverse("users-auth:logout"), {}, format="json").status_code == status.HTTP_403_FORBIDDEN

        # 4. Cookie refresh with CSRF rotates cookies and omits raw JWTs from JSON
        ref_res = login_client.post(
            reverse("users-auth:refresh"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        assert ref_res.status_code == status.HTTP_200_OK
        assert "access" not in ref_res.data
        assert "refresh" not in ref_res.data
        assert ACCESS_COOKIE_NAME in ref_res.cookies
        assert REFRESH_COOKIE_NAME in ref_res.cookies

        # 5. Reusing old refresh cookie fails (401)
        replay_client = APIClient()
        replay_csrf = replay_client.get(reverse("users-auth:csrf")).data["csrfToken"]
        replay_client.cookies[REFRESH_COOKIE_NAME] = old_refresh_cookie
        assert (
            replay_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=replay_csrf).status_code
            == status.HTTP_401_UNAUTHORIZED
        )

        # 6. Logout with CSRF clears cookies and blacklists refresh
        logout_res = login_client.post(
            reverse("users-auth:logout"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        assert logout_res.status_code == status.HTTP_200_OK
        assert logout_res.cookies[ACCESS_COOKIE_NAME].value == ""
        assert logout_res.cookies[REFRESH_COOKIE_NAME].value == ""

    def test_removed_bearer_endpoints_and_header_rejected(self, db):
        User.objects.create_user(
            email="bearer1842@abarenergy.test",
            password="StrongPassword123!",
            full_name="Bearer Client",
            role=UserRole.CUSTOMER,
        )
        client = APIClient()
        tok_res = client.post(
            "/api/v1/auth/token/",
            {"email": "bearer1842@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
        )
        assert tok_res.status_code == status.HTTP_404_NOT_FOUND

        ref_tok_res = client.post("/api/v1/auth/token/refresh/", {"refresh": "dummy"}, format="json")
        assert ref_tok_res.status_code == status.HTTP_404_NOT_FOUND

        body_ref_res = client.post(reverse("users-auth:refresh"), {"refresh": "dummy"}, format="json")
        assert body_ref_res.status_code == status.HTTP_400_BAD_REQUEST

        me_res = client.get("/api/v1/users/me/", HTTP_AUTHORIZATION="Bearer dummy-token")
        assert me_res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_raw_tokens_do_not_appear_in_application_logs(self, caplog, db):
        User.objects.create_user(
            email="logcheck1842@abarenergy.test",
            password="StrongPassword123!",
            full_name="Log Check",
            role=UserRole.CUSTOMER,
        )
        caplog.set_level(logging.DEBUG)

        browser_client = APIClient()
        csrf_token = browser_client.get(reverse("users-auth:csrf")).data["csrfToken"]
        login_res = browser_client.post(
            reverse("users-auth:login"),
            {"email": "logcheck1842@abarenergy.test", "password": "StrongPassword123!"},
            format="json",
        )
        cookie_access = login_res.cookies[ACCESS_COOKIE_NAME].value
        cookie_refresh = login_res.cookies[REFRESH_COOKIE_NAME].value

        browser_client.post(reverse("users-auth:refresh"), {}, format="json", HTTP_X_CSRFTOKEN=csrf_token)
        browser_client.post(reverse("users-auth:logout"), {}, format="json", HTTP_X_CSRFTOKEN=csrf_token)

        for raw_token in (cookie_access, cookie_refresh):
            assert raw_token not in caplog.text


@pytest.mark.django_db
class TestPhase1842AccountDeletionPIIReview:
    def test_account_deletion_preserves_contact_and_inquiry_records_while_anonymizing_user_logs(self):
        user = User.objects.create_user(
            email="pii1842@abarenergy.test",
            password="StrongPassword123!",
            full_name="PII User 1842",
            phone_number="09120001842",
            role=UserRole.CUSTOMER,
        )
        client = APIClient()
        client.force_authenticate(user=user)

        # User submits a ContactRequest while authenticated (logs ActivityLog with user=user)
        contact_res = client.post(
            reverse("contacts:contact-create"),
            {
                "full_name": "PII User 1842",
                "email": "pii1842@abarenergy.test",
                "phone": "09120001842",
                "subject": "Solar Quote",
                "message": "Please contact me about a 5kW solar quote.",
                "request_type": "consultation",
            },
            format="json",
        )
        assert contact_res.status_code == status.HTTP_201_CREATED
        contact_id = contact_res.data["id"]

        inquiry = ProjectInquiry.objects.create(
            name="PII User 1842",
            phone="09120001842",
            email="pii1842@abarenergy.test",
            city="Tehran",
            project_type="off_grid",
            message="Off-grid cabin inquiry.",
        )

        del_res = client.delete(
            "/api/v1/users/me/",
            {"password": "StrongPassword123!"},
            format="json",
        )
        assert del_res.status_code == status.HTTP_200_OK
        assert not User.objects.filter(id=user.id).exists()

        # Ambiguous email/phone business records are preserved (AUD-01)
        assert ContactRequest.objects.filter(id=contact_id).exists()
        assert ProjectInquiry.objects.filter(id=inquiry.id).exists()

        # ActivityLog entries tied to the deleted user are anonymized
        log = ActivityLog.objects.get(model_name="ContactRequest", object_id=str(contact_id))
        assert log.user is None
        assert log.object_repr == "[deleted-user]"
        assert log.changes.get("email") == "[redacted]"


@pytest.mark.django_db
class TestPhase1842OwnershipIsolationMatrix:
    @pytest.mark.parametrize(
        "attacker_kind,victim_kind",
        [
            ("anon", "anon"),
            ("anon", "user"),
            ("user", "anon"),
            ("user", "user"),
        ],
    )
    def test_full_ownership_isolation_matrix(self, attacker_kind, victim_kind):
        # Set up victim client & assets
        if victim_kind == "user":
            victim_user = User.objects.create_user(
                email=f"victim_{attacker_kind}_{victim_kind}@abarenergy.test",
                password="StrongPassword123!",
                full_name="Victim User",
                role=UserRole.CUSTOMER,
            )
            victim_client = APIClient()
            victim_client.force_authenticate(user=victim_user)
        else:
            victim_client = APIClient()

        assets = _create_principal_assets(victim_client)
        hid = assets["history_id"]
        cid = assets["card_id"]
        share_token = assets["share_token"]

        # Set up distinct attacker client (with valid anon session cookie if anon)
        attacker_client = APIClient()
        if attacker_kind == "user":
            attacker_user = User.objects.create_user(
                email=f"attacker_{attacker_kind}_{victim_kind}@abarenergy.test",
                password="StrongPassword123!",
                full_name="Attacker User",
                role=UserRole.CUSTOMER,
            )
            attacker_client.force_authenticate(user=attacker_user)
        else:
            # Issue attacker its own valid HttpOnly anonymous session cookie
            init_res = attacker_client.post(
                reverse("calculator:solar-calculate"),
                {
                    "appliances": [
                        {"is_custom": True, "name": "Lamp", "power_w": 10, "quantity": 1, "usage_hours": 1}
                    ],
                    "psh": 5.0,
                    "autonomy_days": 1.0,
                    "battery_type": "lithium",
                    "save_history": False,
                },
                format="json",
            )
            assert init_res.status_code == status.HTTP_200_OK
            assert ANON_SESSION_COOKIE_NAME in attacker_client.cookies

        # 1. Calculation History list isolation (401 for anonymous, filtered list for authenticated)
        hist_res = attacker_client.get(reverse("calculator:calculation-history"))
        if attacker_kind == "anon":
            assert hist_res.status_code == status.HTTP_401_UNAUTHORIZED
        else:
            assert hist_res.status_code == status.HTTP_200_OK
            results = hist_res.data.get("results", hist_res.data)
            assert all(str(item["id"]) != str(hid) for item in results)

        # 2. PDF export by victim's history_id -> 404
        pdf_res = attacker_client.post(reverse("calculator:solar-pdf"), {"history_id": hid}, format="json")
        assert pdf_res.status_code == status.HTTP_404_NOT_FOUND

        # 3. Card creation from victim's history_id -> 403
        create_card_res = attacker_client.post(
            reverse("calculator:energy-card-create"), {"history_id": hid}, format="json"
        )
        assert create_card_res.status_code == status.HTTP_403_FORBIDDEN

        # 4. Energy Card Detail GET & DELETE -> 403
        assert attacker_client.get(reverse("calculator:energy-card-detail", args=[cid])).status_code == status.HTTP_403_FORBIDDEN
        assert attacker_client.delete(reverse("calculator:energy-card-detail", args=[cid])).status_code == status.HTTP_403_FORBIDDEN
        assert EnergyCard.objects.filter(id=cid).exists()

        # 5. Private PNG Download -> 403
        assert (
            attacker_client.post(
                reverse("calculator:energy-card-download", args=[cid]), {"lang": "en"}, format="json"
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )

        # 6. Publish / Revoke / Regenerate -> 403
        assert (
            attacker_client.post(
                reverse("calculator:energy-card-publish", args=[cid]),
                {"phone_number": "09129998877", "phone_consent": True, "sharing_consent": True},
                format="json",
            ).status_code
            == status.HTTP_403_FORBIDDEN
        )
        assert (
            attacker_client.post(reverse("calculator:energy-card-revoke", args=[cid]), {}, format="json").status_code
            == status.HTTP_403_FORBIDDEN
        )
        assert (
            attacker_client.post(reverse("calculator:energy-card-regenerate", args=[cid]), {}, format="json").status_code
            == status.HTTP_403_FORBIDDEN
        )

        # 7. Gamification progress isolation: victim unlocked card_created & card_shared; attacker did not
        prog_res = attacker_client.get(reverse("calculator:gamification-progress"))
        assert prog_res.status_code == status.HTTP_200_OK
        ach_by_code = {a["code"]: a["unlocked"] for a in prog_res.data["achievements"]}
        assert ach_by_code.get("energy_card_created") is False
        assert ach_by_code.get("energy_card_shared") is False
        if attacker_kind == "user":
            assert prog_res.data["total_points"] == 0
            assert prog_res.data["unlocked_count"] == 0

        # 8. Public Energy Card remains accessible with valid token & exposes no private data
        pub_get = attacker_client.get(reverse("calculator:energy-card-public", args=[share_token]))
        assert pub_get.status_code == status.HTTP_200_OK
        for private_key in ("phone_number", "user", "session_id", "phone_consent", "sharing_consent"):
            assert private_key not in pub_get.data

    def test_admin_achievement_endpoints_enforce_auth_and_role(self, db):
        anon = APIClient()
        assert anon.get(reverse("calculator:admin-achievements-list-create")).status_code == status.HTTP_401_UNAUTHORIZED

        customer = User.objects.create_user(
            email="cust_ach1842@abarenergy.test",
            password="StrongPassword123!",
            full_name="Customer",
            role=UserRole.CUSTOMER,
        )
        cust_client = APIClient()
        cust_client.force_authenticate(user=customer)
        assert (
            cust_client.get(reverse("calculator:admin-achievements-list-create")).status_code
            == status.HTTP_403_FORBIDDEN
        )
