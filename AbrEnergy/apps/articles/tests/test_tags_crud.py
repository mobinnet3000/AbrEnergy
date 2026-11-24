import pytest
from django.test import TestCase
from rest_framework.test import APIClient
from apps.users.models import User, UserRole
from apps.articles.models import Article, Category, Tag
from apps.articles.translation_models import ArticleTranslation


@pytest.mark.django_db
class TagCrudAndLinkTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            email="admin@abarenergy.com",
            password="StrongPassword123!",
            role=UserRole.SUPER_ADMIN,
        )
        self.content_mgr = User.objects.create_user(
            email="writer@abarenergy.com",
            password="StrongPassword123!",
            role=UserRole.CONTENT_MANAGER,
        )
        self.customer = User.objects.create_user(
            email="user@abarenergy.com",
            password="StrongPassword123!",
            role=UserRole.CUSTOMER,
        )

    def test_anonymous_cannot_create_tag(self):
        res = self.client.post("/api/v1/tags/", {"title": "Solar Energy", "slug": "solar-energy"})
        assert res.status_code in [401, 403]

    def test_customer_cannot_create_tag(self):
        self.client.force_authenticate(user=self.customer)
        res = self.client.post("/api/v1/tags/", {"title": "Solar Energy", "slug": "solar-energy"})
        assert res.status_code == 403

    def test_content_manager_can_create_update_delete_tag(self):
        self.client.force_authenticate(user=self.content_mgr)
        
        # 1. Create
        res = self.client.post("/api/v1/tags/", {"title": "انرژی پاک", "slug": "clean-energy"})
        assert res.status_code == 201
        tag_id = res.data["id"]
        assert res.data["title"] == "انرژی پاک"
        assert res.data["slug"] == "clean-energy"
        assert res.data["articles_count"] == 0

        # 2. Update
        res_update = self.client.patch(f"/api/v1/tags/{tag_id}/", {"title": "انرژی‌های تجدیدپذیر"})
        assert res_update.status_code == 200
        assert res_update.data["title"] == "انرژی‌های تجدیدپذیر"

        # 3. Associate with an article
        cat = Category.objects.create(title="مقالات فنی")
        article = Article.objects.create(category=cat, status="published")
        ArticleTranslation.objects.create(
            article=article, language="fa", title="مقاله تست برچسب",
            slug="tag-test-fa", short_description="s", content="<p>c</p>",
        )
        tag = Tag.objects.get(pk=tag_id)
        article.tags.add(tag)

        # 4. List tags reflects articles_count
        res_list = self.client.get("/api/v1/tags/")
        assert res_list.status_code == 200
        items = res_list.data.get("results", res_list.data) if isinstance(res_list.data, dict) else res_list.data
        found = [t for t in items if str(t.get("id")) == str(tag_id)]
        assert len(found) == 1
        assert found[0]["articles_count"] == 1

        # 5. Filter articles by tag query param
        res_articles = self.client.get("/api/v1/articles/", {"tag": tag.slug})
        assert res_articles.status_code == 200
        results = res_articles.data["results"] if isinstance(res_articles.data, dict) and "results" in res_articles.data else res_articles.data
        assert len(results) == 1

        # 6. Tag articles endpoint
        res_tag_endpoint = self.client.get(f"/api/v1/tags/{tag.slug}/articles/")
        assert res_tag_endpoint.status_code == 200

        # 7. Delete tag
        res_del = self.client.delete(f"/api/v1/tags/{tag_id}/")
        assert res_del.status_code == 204
        assert not Tag.objects.filter(pk=tag_id).exists()
