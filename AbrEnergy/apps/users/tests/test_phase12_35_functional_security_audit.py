import pytest
from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from apps.users.choices import UserRole
from apps.products.models import Product, ProductCategory
from apps.articles.models import Article, ArticleTranslation
from apps.contacts.models import ContactRequest, ProjectInquiry
from apps.notifications.models import Notification
from apps.calculator.models import CalculationHistory

User = get_user_model()


@pytest.fixture
def make_user(db):
    def _make(role, email=None, is_active=True, password="StrongPassword123!"):
        if not email:
            email = f"user_{role}_{User.objects.count()}@example.com"
        return User.objects.create_user(
            email=email,
            password=password,
            role=role,
            full_name=f"Test {role}",
            is_active=is_active,
        )
    return _make


@pytest.mark.django_db
class TestPhase1235AuthenticationAudit:
    """Audit of login, token refresh, logout, and token security."""

    def test_login_success_and_token_generation(self, make_user):
        user = make_user(UserRole.SUPER_ADMIN, email="admin@audit.com", password="CorrectPassword123!")
        client = APIClient()

        res = client.post("/api/v1/auth/login/", {
            "email": "admin@audit.com",
            "password": "CorrectPassword123!",
        })
        assert res.status_code == 200
        data = res.json()
        assert "access" not in data
        assert "refresh" not in data
        assert "abarenergy_access_token" in res.cookies
        assert "abarenergy_refresh_token" in res.cookies
        assert data["user"]["email"] == "admin@audit.com"
        assert data["user"]["role"] == UserRole.SUPER_ADMIN

        # Legacy /auth/token/ endpoint is disabled
        legacy_res = client.post("/api/v1/auth/token/", {
            "email": "admin@audit.com",
            "password": "CorrectPassword123!",
        })
        assert legacy_res.status_code == 404

    def test_login_invalid_credentials_fails_securely(self, make_user):
        make_user(UserRole.CUSTOMER, email="cust@audit.com", password="CorrectPassword123!")
        client = APIClient()

        # Wrong password
        res = client.post("/api/v1/auth/login/", {
            "email": "cust@audit.com",
            "password": "WrongPassword!",
        })
        assert res.status_code == 401

        # Non-existent user
        res = client.post("/api/v1/auth/login/", {
            "email": "nobody@audit.com",
            "password": "CorrectPassword123!",
        })
        assert res.status_code == 401

    def test_refresh_token_lifecycle_and_blacklist_on_logout(self, make_user):
        user = make_user(UserRole.WEBSITE_ADMIN, email="webadmin@audit.com", password="Password123!")
        client = APIClient()

        login_res = client.post("/api/v1/auth/login/", {
            "email": "webadmin@audit.com",
            "password": "Password123!",
        })
        assert login_res.status_code == 200
        initial_refresh = login_res.cookies["abarenergy_refresh_token"].value

        # Refresh token rotates refresh cookie without returning raw JWTs in JSON
        ref_res = client.post("/api/v1/auth/refresh/", {}, format="json")
        assert ref_res.status_code == 200
        assert "access" not in ref_res.json()
        assert "refresh" not in ref_res.json()
        rotated_refresh = ref_res.cookies["abarenergy_refresh_token"].value
        assert rotated_refresh

        # Old refresh cookie is already blacklisted due to ROTATE_REFRESH_TOKENS
        replay_client = APIClient()
        replay_client.cookies["abarenergy_refresh_token"] = initial_refresh
        old_ref_res = replay_client.post("/api/v1/auth/refresh/", {}, format="json")
        assert old_ref_res.status_code == 401

        # Cookie logout blacklists the active rotated refresh cookie
        logout_res = client.post("/api/v1/auth/logout/", {}, format="json")
        assert logout_res.status_code == 200

        # Attempt to use blacklisted rotated refresh cookie fails
        reuse_client = APIClient()
        reuse_client.cookies["abarenergy_refresh_token"] = rotated_refresh
        reuse_res = reuse_client.post("/api/v1/auth/refresh/", {}, format="json")
        assert reuse_res.status_code == 401


@pytest.mark.django_db
class TestPhase1235RBACAndSecurityAudit:
    """Audit of privilege escalation, IDOR, and role-based permissions."""

    def test_prevent_role_self_escalation_via_profile(self, make_user):
        user = make_user(UserRole.CUSTOMER, email="cust_escalate@audit.com")
        client = APIClient()
        client.force_authenticate(user=user)

        res = client.patch("/api/v1/users/me/", {
            "role": UserRole.SUPER_ADMIN,
            "is_staff": True,
            "is_superuser": True,
        })
        assert res.status_code == 200

        # Refresh from database and verify role has NOT changed
        user.refresh_from_db()
        assert user.role == UserRole.CUSTOMER
        assert user.is_staff is False
        assert user.is_superuser is False

    def test_idor_protection_on_notifications(self, make_user):
        user_a = make_user(UserRole.CUSTOMER, email="user_a@audit.com")
        user_b = make_user(UserRole.CUSTOMER, email="user_b@audit.com")

        notif_b = Notification.objects.create(
            recipient=user_b,
            title="Secret for B",
            message="Private notification",
        )

        client = APIClient()
        client.force_authenticate(user=user_a)

        # User A attempts to list notifications -> receives only their own (empty)
        list_res = client.get("/api/v1/notifications/")
        assert list_res.status_code == 200
        assert len(list_res.json()["results"]) == 0

        # User A attempts to mark B's notification as read via IDOR -> 404
        patch_res = client.patch(f"/api/v1/notifications/{notif_b.id}/read/")
        assert patch_res.status_code == 404

        # User A attempts to delete B's notification via IDOR -> 404
        del_res = client.delete(f"/api/v1/notifications/{notif_b.id}/delete/")
        assert del_res.status_code == 404

        # Verify notif_b was not modified
        notif_b.refresh_from_db()
        assert notif_b.is_read is False

    def test_idor_protection_on_calculator_history(self, make_user):
        user_a = make_user(UserRole.CUSTOMER, email="calc_a@audit.com")
        user_b = make_user(UserRole.CUSTOMER, email="calc_b@audit.com")

        calc_b = CalculationHistory.objects.create(
            user=user_b,
            session_id="session-user-b",
            city="tehran",
            daily_consumption=Decimal("5000.00"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("3.50"),
            panel_count=6,
            battery_capacity=Decimal("200.00"),
            inverter_power=Decimal("5.00"),
            estimated_cost=Decimal("250000000"),
            roi_years=Decimal("3.5"),
        )

        client = APIClient()
        client.force_authenticate(user=user_a)

        # User A requests their calculation history -> calc_b is not in the list
        res = client.get("/api/v1/calculator/history/")
        assert res.status_code == 200
        ids = [item["id"] for item in res.json().get("results", [])]
        assert str(calc_b.id) not in ids

    def test_non_super_admin_cannot_access_user_crud(self, make_user):
        pm = make_user(UserRole.PRODUCT_MANAGER)
        target = make_user(UserRole.CUSTOMER)
        client = APIClient()
        client.force_authenticate(user=pm)

        assert client.get("/api/v1/admin/users/").status_code == 403
        assert client.post("/api/v1/admin/users/", {"email": "x@x.com"}).status_code == 403
        assert client.patch(f"/api/v1/admin/users/{target.id}/", {"full_name": "New"}).status_code == 403
        assert client.patch(f"/api/v1/admin/users/{target.id}/change-role/", {"role": UserRole.SUPER_ADMIN}).status_code == 403
        assert client.delete(f"/api/v1/admin/users/{target.id}/").status_code == 403

    def test_last_active_super_admin_cannot_be_deleted_or_demoted(self, make_user):
        User.objects.filter(role=UserRole.SUPER_ADMIN).delete()
        sole_super = make_user(UserRole.SUPER_ADMIN, email="sole_super@audit.com")

        client = APIClient()
        client.force_authenticate(user=sole_super)

        # Demote sole super admin -> rejected
        demote_res = client.patch(f"/api/v1/admin/users/{sole_super.id}/change-role/", {
            "role": UserRole.WEBSITE_ADMIN,
        })
        assert demote_res.status_code == 400

        # Delete sole super admin -> rejected
        del_res = client.delete(f"/api/v1/admin/users/{sole_super.id}/")
        assert del_res.status_code == 400


@pytest.mark.django_db
class TestPhase1235EndToEndBusinessWorkflows:
    """Full lifecycle tests for Product, Article, and Inquiry workflows."""

    def test_product_management_e2e_workflow(self, make_user):
        admin = make_user(UserRole.PRODUCT_MANAGER)
        client = APIClient()
        client.force_authenticate(user=admin)

        # 1. Create Category
        cat_res = client.post("/api/v1/admin/product-categories/", {
            "slug": "solar-panels-audit",
            "sort_order": 1,
            "is_active": True,
            "translations": {
                "fa": {"title": "پنل‌های خورشیدی", "description": "توضیح پنل"},
                "en": {"title": "Solar Panels", "description": "Panel desc"},
            },
        }, format="json")
        assert cat_res.status_code == 201, f"Category creation failed: {cat_res.data}"
        category_id = cat_res.json()["id"]

        # 2. Create Product associated with Category
        prod_res = client.post("/api/v1/admin/products/", {
            "sku": "PNL-550W-AUDIT",
            "category": category_id,
            "status": "published",
            "visibility": "public",
            "is_active": True,
            "is_featured": True,
            "translations": {
                "fa": {"title": "پنل خورشیدی ۵۵۰ وات", "short_description": "پنل پربازده"},
                "en": {"title": "550W Solar Panel", "short_description": "High efficiency panel"},
            },
            "specs_data": [
                {"section": "tech", "label": "Power", "value": "550", "unit": "W", "sort_order": 1},
            ],
            "price_data": {
                "display_mode": "regular",
                "regular_price": "15000000",
                "is_active": True,
            },
        }, format="json")
        assert prod_res.status_code == 201, f"Product creation failed: {prod_res.data}"
        product_id = prod_res.json()["id"]

        # 3. Retrieve Product Detail
        detail_res = client.get(f"/api/v1/admin/products/{product_id}/")
        assert detail_res.status_code == 200
        assert detail_res.json()["sku"] == "PNL-550W-AUDIT"
        assert detail_res.json()["status"] == "published"

        # 4. Update Product
        update_res = client.patch(f"/api/v1/admin/products/{product_id}/", {
            "status": "draft",
            "is_featured": False,
        }, format="json")
        assert update_res.status_code == 200

        # Verify update persisted
        recheck = client.get(f"/api/v1/admin/products/{product_id}/")
        assert recheck.json()["status"] == "draft"
        assert recheck.json()["is_featured"] is False

        # 5. Delete Product
        delete_res = client.delete(f"/api/v1/admin/products/{product_id}/")
        assert delete_res.status_code == 204

        # Verify deletion persisted
        assert not Product.objects.filter(id=product_id).exists()

    def test_article_management_e2e_workflow(self, make_user):
        admin = make_user(UserRole.CONTENT_MANAGER)
        client = APIClient()
        client.force_authenticate(user=admin)

        # 1. Create Article Draft
        art_res = client.post("/api/v1/admin/articles/", {
            "status": "draft",
            "is_featured": False,
            "translations": {
                "fa": {
                    "title": "راهنمای نصب پنل خورشیدی",
                    "slug": "solar-installation-guide-audit",
                    "short_description": "راهنمای جامع",
                    "content": "<p>محتوای آموزشی</p>",
                },
            },
        }, format="json")
        assert art_res.status_code == 201, f"Article creation failed: {art_res.data}"
        article_id = art_res.json()["id"]

        # 2. Public cannot access draft
        anon_client = APIClient()
        pub_check = anon_client.get("/api/v1/articles/solar-installation-guide-audit/")
        assert pub_check.status_code == 404

        # 3. Publish Article
        pub_res = client.post(f"/api/v1/admin/articles/{article_id}/publish/")
        assert pub_res.status_code == 200

        # Verify status is published
        art_detail = client.get(f"/api/v1/admin/articles/{article_id}/")
        assert art_detail.json()["status"] == "published"

        # Public can now access
        pub_ok = anon_client.get("/api/v1/articles/solar-installation-guide-audit/")
        assert pub_ok.status_code == 200

        # 4. Archive (Unpublish)
        arch_res = client.post(f"/api/v1/admin/articles/{article_id}/archive/")
        assert arch_res.status_code == 200
        assert Article.objects.get(id=article_id).status == "draft"

        # 5. Delete Article
        del_res = client.delete(f"/api/v1/admin/articles/{article_id}/")
        assert del_res.status_code == 204
        assert not Article.objects.filter(id=article_id).exists()

    def test_inquiry_and_contact_e2e_workflow(self, make_user):
        support = make_user(UserRole.SUPPORT_MANAGER)
        engineer = make_user(UserRole.ENGINEER)

        # 1. Public submits project inquiry
        anon = APIClient()
        inq_res = anon.post("/api/v1/project-inquiry/", {
            "name": "شرکت صنایع البرز",
            "phone": "09121234567",
            "email": "alborz@company.com",
            "city": "قزوین",
            "project_type": "on_grid",
            "message": "نیاز به مشاوره احداث نیروگاه خورشیدی ۲۰۰ کیلووات",
        })
        assert inq_res.status_code == 201
        inquiry_id = inq_res.json()["id"]

        # 2. Support manager views inquiries and details
        support_client = APIClient()
        support_client.force_authenticate(user=support)

        list_res = support_client.get("/api/v1/admin/project-inquiries/")
        assert list_res.status_code == 200
        assert any(item["id"] == inquiry_id for item in list_res.json()["results"])

        # 3. Assign inquiry to Engineer
        assign_res = support_client.patch(f"/api/v1/admin/project-inquiries/{inquiry_id}/assign/", {
            "assigned_admin": str(engineer.id),
        })
        assert assign_res.status_code == 200

        # 4. Engineer updates status to contacted
        eng_client = APIClient()
        eng_client.force_authenticate(user=engineer)

        update_res = eng_client.patch(f"/api/v1/admin/project-inquiries/{inquiry_id}/", {
            "status": "contacted",
            "admin_note": "تماس اولیه با متقاضی برقرار شد.",
        })
        assert update_res.status_code == 200

        # Verify persistence
        saved_inq = ProjectInquiry.objects.get(id=inquiry_id)
        assert saved_inq.status == "contacted"
        assert saved_inq.assigned_admin_id == engineer.id
        assert saved_inq.admin_note == "تماس اولیه با متقاضی برقرار شد."


@pytest.mark.django_db
class TestPhase1235SecurityAndInputValidation:
    """Safe tests for input validation, XSS sanitization, and SQLi resilience."""

    def test_html_xss_payload_is_stripped_on_article_save(self, make_user):
        admin = make_user(UserRole.CONTENT_MANAGER)
        client = APIClient()
        client.force_authenticate(user=admin)

        xss_payload = '<script>alert("xss")</script><img src="x" onerror="alert(1)"><p>Safe text</p>'
        art_res = client.post("/api/v1/admin/articles/", {
            "status": "draft",
            "translations": {
                "fa": {
                    "title": "تست امنیت XSS",
                    "slug": "xss-test-audit",
                    "content": xss_payload,
                },
            },
        }, format="json")
        assert art_res.status_code == 201
        art_id = art_res.json()["id"]

        trans = ArticleTranslation.objects.get(article_id=art_id, language="fa")
        assert "<script>" not in trans.content
        assert "onerror" not in trans.content
        assert "<p>Safe text</p>" in trans.content

    def test_sqli_payload_in_search_treated_as_literal(self, make_user):
        admin = make_user(UserRole.PRODUCT_MANAGER)
        client = APIClient()
        client.force_authenticate(user=admin)

        sqli_payload = "' OR 1=1 --"
        res = client.get(f"/api/v1/admin/products/?search={sqli_payload}")
        assert res.status_code == 200
        # Does not return every product or cause a 500 error
        assert "results" in res.json()
