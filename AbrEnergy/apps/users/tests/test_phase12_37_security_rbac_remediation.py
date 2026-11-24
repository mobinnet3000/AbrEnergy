"""Phase 12.37 regression tests: Security & RBAC Remediation.

Covers:
1. Unpublished content protection across Articles, Services, and Projects
   (anonymous, authenticated customer, non-content-manager staff vs.
   IsContentManager roles) across list, search, filter, and detail endpoints.
2. Direct API enforcement for frontend/backend RBAC consistency fixes
   (seo_manager denied Homepage Studio; product_manager denied content writes).
"""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.articles.models import Article, ArticleTranslation
from apps.projects.models import Project
from apps.projects.translation_models import ProjectTranslation
from apps.services.models import Service
from apps.services.translation_models import ServiceTranslation
from apps.users.choices import UserRole

User = get_user_model()


def _make_user(role, email=None):
    if not email:
        email = f"p1237_{role}_{User.objects.count()}@example.com"
    return User.objects.create_user(
        email=email,
        password="StrongPassword123!",
        full_name=f"Test {role}",
        role=role,
    )


def _client_for(role=None):
    client = APIClient()
    if role is not None:
        client.force_authenticate(user=_make_user(role))
    return client


@pytest.mark.django_db
class TestPhase1237ArticleVisibility:
    def setup_method(self):
        self.pub = Article.objects.create(status="published")
        ArticleTranslation.objects.create(
            article=self.pub, language="fa", title="مقاله منتشرشده", slug="art-pub-1237"
        )
        self.draft = Article.objects.create(status="draft")
        ArticleTranslation.objects.create(
            article=self.draft, language="fa", title="مقاله پیش‌نویس مخفی", slug="art-draft-1237"
        )
        self.scheduled = Article.objects.create(status="scheduled")
        ArticleTranslation.objects.create(
            article=self.scheduled, language="fa", title="مقاله زمان‌بندی مخفی", slug="art-sched-1237"
        )

    @pytest.mark.parametrize(
        "role",
        [
            None,
            UserRole.CUSTOMER,
            UserRole.ENGINEER,
            UserRole.PRODUCT_MANAGER,
            UserRole.SUPPORT_MANAGER,
            UserRole.SEO_MANAGER,
            UserRole.ANALYST,
        ],
    )
    def test_non_content_managers_cannot_access_unpublished_articles(self, role):
        client = _client_for(role)

        # Public & admin list endpoints
        for endpoint in ("/api/v1/articles/", "/api/v1/admin/articles/"):
            res = client.get(endpoint)
            assert res.status_code == 200
            slugs = [item["slug"] for item in res.data["results"]]
            assert "art-pub-1237" in slugs
            assert "art-draft-1237" not in slugs
            assert "art-sched-1237" not in slugs

            # Filter bypass attempt (?status=draft)
            res_filter = client.get(f"{endpoint}?status=draft")
            assert res_filter.status_code == 200
            assert res_filter.data["results"] == []

            # Search bypass attempt
            res_search = client.get(f"{endpoint}?search=پیش‌نویس")
            assert res_search.status_code == 200
            assert res_search.data["results"] == []

        # Detail by slug and UUID
        assert client.get("/api/v1/articles/art-pub-1237/").status_code == 200
        assert client.get("/api/v1/articles/art-draft-1237/").status_code == 404
        assert client.get("/api/v1/articles/art-sched-1237/").status_code == 404
        assert client.get(f"/api/v1/admin/articles/{self.draft.id}/").status_code == 404

    @pytest.mark.parametrize(
        "role",
        [UserRole.CONTENT_MANAGER, UserRole.WEBSITE_ADMIN, UserRole.SUPER_ADMIN],
    )
    def test_content_managers_retain_access_to_unpublished_articles(self, role):
        client = _client_for(role)

        res = client.get("/api/v1/admin/articles/")
        assert res.status_code == 200
        slugs = [item["slug"] for item in res.data["results"]]
        assert {"art-pub-1237", "art-draft-1237", "art-sched-1237"}.issubset(set(slugs))

        res_filter = client.get("/api/v1/admin/articles/?status=draft")
        assert res_filter.status_code == 200
        assert [item["slug"] for item in res_filter.data["results"]] == ["art-draft-1237"]

        assert client.get("/api/v1/articles/art-draft-1237/").status_code == 200
        assert client.get(f"/api/v1/admin/articles/{self.draft.id}/").status_code == 200


@pytest.mark.django_db
class TestPhase1237ServiceVisibility:
    def setup_method(self):
        self.active = Service.objects.create(status="active")
        ServiceTranslation.objects.create(
            service=self.active, language="fa", title="خدمت فعال", slug="svc-active-1237"
        )
        self.inactive = Service.objects.create(status="inactive")
        ServiceTranslation.objects.create(
            service=self.inactive, language="fa", title="خدمت غیرفعال مخفی", slug="svc-inactive-1237"
        )

    @pytest.mark.parametrize(
        "role",
        [
            None,
            UserRole.CUSTOMER,
            UserRole.ENGINEER,
            UserRole.PRODUCT_MANAGER,
            UserRole.SUPPORT_MANAGER,
            UserRole.SEO_MANAGER,
            UserRole.ANALYST,
        ],
    )
    def test_non_content_managers_cannot_access_inactive_services(self, role):
        client = _client_for(role)

        for endpoint in ("/api/v1/services/", "/api/v1/admin/services/"):
            res = client.get(endpoint)
            assert res.status_code == 200
            slugs = [item["slug"] for item in res.data["results"]]
            assert "svc-active-1237" in slugs
            assert "svc-inactive-1237" not in slugs

            res_filter = client.get(f"{endpoint}?status=inactive")
            assert res_filter.status_code == 200
            assert res_filter.data["results"] == []

            res_search = client.get(f"{endpoint}?search=غیرفعال")
            assert res_search.status_code == 200
            assert res_search.data["results"] == []

        assert client.get("/api/v1/services/svc-active-1237/").status_code == 200
        assert client.get("/api/v1/services/svc-inactive-1237/").status_code == 404
        assert client.get(f"/api/v1/admin/services/{self.inactive.id}/").status_code == 404

    @pytest.mark.parametrize(
        "role",
        [UserRole.CONTENT_MANAGER, UserRole.WEBSITE_ADMIN, UserRole.SUPER_ADMIN],
    )
    def test_content_managers_retain_access_to_inactive_services(self, role):
        client = _client_for(role)

        res = client.get("/api/v1/admin/services/")
        assert res.status_code == 200
        slugs = [item["slug"] for item in res.data["results"]]
        assert {"svc-active-1237", "svc-inactive-1237"}.issubset(set(slugs))

        assert client.get("/api/v1/services/svc-inactive-1237/").status_code == 200
        assert client.get(f"/api/v1/admin/services/{self.inactive.id}/").status_code == 200


@pytest.mark.django_db
class TestPhase1237ProjectVisibility:
    def setup_method(self):
        self.completed = Project.objects.create(
            project_type="on_grid", status="completed", is_featured=True, location="تهران"
        )
        ProjectTranslation.objects.create(
            project=self.completed, language="fa", title="پروژه تکمیل‌شده", slug="prj-completed-1237"
        )
        self.cancelled = Project.objects.create(
            project_type="on_grid", status="cancelled", is_featured=True, location="شیراز"
        )
        ProjectTranslation.objects.create(
            project=self.cancelled, language="fa", title="پروژه لغوشده مخفی", slug="prj-cancelled-1237"
        )

    @pytest.mark.parametrize(
        "role",
        [
            None,
            UserRole.CUSTOMER,
            UserRole.ENGINEER,
            UserRole.PRODUCT_MANAGER,
            UserRole.SUPPORT_MANAGER,
            UserRole.SEO_MANAGER,
            UserRole.ANALYST,
        ],
    )
    def test_non_content_managers_cannot_access_cancelled_projects(self, role):
        client = _client_for(role)

        for endpoint in (
            "/api/v1/projects/",
            "/api/v1/admin/projects/",
            "/api/v1/projects/featured/",
            "/api/v1/projects/by-type/on_grid/",
        ):
            res = client.get(endpoint)
            assert res.status_code == 200
            slugs = [item["slug"] for item in res.data["results"]]
            assert "prj-completed-1237" in slugs
            assert "prj-cancelled-1237" not in slugs

        res_filter = client.get("/api/v1/projects/?status=cancelled")
        assert res_filter.status_code == 200
        assert res_filter.data["results"] == []

        res_search = client.get("/api/v1/projects/?search=لغوشده")
        assert res_search.status_code == 200
        assert res_search.data["results"] == []

        assert client.get("/api/v1/projects/prj-completed-1237/").status_code == 200
        assert client.get("/api/v1/projects/prj-cancelled-1237/").status_code == 404
        assert client.get(f"/api/v1/admin/projects/{self.cancelled.id}/").status_code == 404

    @pytest.mark.parametrize(
        "role",
        [UserRole.CONTENT_MANAGER, UserRole.WEBSITE_ADMIN, UserRole.SUPER_ADMIN],
    )
    def test_content_managers_retain_access_to_cancelled_projects(self, role):
        client = _client_for(role)

        res = client.get("/api/v1/admin/projects/")
        assert res.status_code == 200
        slugs = [item["slug"] for item in res.data["results"]]
        assert {"prj-completed-1237", "prj-cancelled-1237"}.issubset(set(slugs))

        assert client.get("/api/v1/projects/prj-cancelled-1237/").status_code == 200
        assert client.get(f"/api/v1/admin/projects/{self.cancelled.id}/").status_code == 200


@pytest.mark.django_db
class TestPhase1237RoleConsistencyBackend:
    def test_seo_manager_denied_homepage_studio_and_preview_tokens(self):
        client = _client_for(UserRole.SEO_MANAGER)
        assert client.get("/api/v1/admin/homepage/").status_code == 403
        assert client.patch("/api/v1/admin/homepage/", {}, format="json").status_code == 403
        assert (
            client.post(
                "/api/v1/admin/homepage/preview-tokens/",
                {"resource_type": "homepage", "locale": "fa"},
                format="json",
            ).status_code
            == 403
        )

    def test_product_manager_denied_content_writes(self):
        client = _client_for(UserRole.PRODUCT_MANAGER)
        assert client.post("/api/v1/admin/articles/", {}, format="json").status_code == 403
        assert client.post("/api/v1/admin/services/", {}, format="json").status_code == 403
        assert client.post("/api/v1/admin/projects/", {}, format="json").status_code == 403
        assert client.post("/api/v1/media/upload/", {}, format="multipart").status_code == 403
