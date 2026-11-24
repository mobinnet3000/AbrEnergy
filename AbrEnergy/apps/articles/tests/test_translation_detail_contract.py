import pytest
from django.test import TestCase
from rest_framework.test import APIClient

from apps.articles.models import Article
from apps.articles.translation_models import ArticleTranslation
from apps.projects.models import Project
from apps.projects.translation_models import ProjectTranslation
from apps.services.models import Service, ServiceCategory
from apps.services.translation_models import ServiceTranslation
from apps.users.models import User


@pytest.mark.django_db
class ContentTranslationDetailContractTest(TestCase):
    def setUp(self):
        self.anonymous = APIClient()
        self.admin = APIClient()
        self.admin.force_authenticate(
            user=User.objects.create_user(
                email="content-admin@example.com", password="p", role="super_admin"
            )
        )

    def test_article_detail_exposes_translations_only_to_authenticated_admin(self):
        article = Article.objects.create(status="published")
        ArticleTranslation.objects.create(
            article=article,
            language="fa",
            title="مقاله",
            slug="article-fa",
            short_description="خلاصه",
            content="<p>متن</p>",
        )
        ArticleTranslation.objects.create(
            article=article,
            language="en",
            title="Article",
            slug="article-en",
            short_description="Summary",
            content="<p>Body</p>",
        )

        public_res = self.anonymous.get("/api/v1/articles/article-fa/")
        assert public_res.status_code == 200
        assert public_res.data["translations"] == {}

        admin_res = self.admin.get(f"/api/v1/admin/articles/{article.pk}/")
        assert admin_res.status_code == 200
        translations = admin_res.data["translations"]
        assert set(translations) == {"fa", "en"}
        assert translations["fa"]["title"] == "مقاله"
        assert translations["en"]["slug"] == "article-en"
        assert translations["fa"]["content"] == "<p>متن</p>"

    def test_service_detail_exposes_translations_only_to_authenticated_admin(self):
        category = ServiceCategory.objects.create(title="Cat", slug="cat")
        service = Service.objects.create(category=category)
        ServiceTranslation.objects.create(
            service=service,
            language="fa",
            title="خدمت",
            slug="service-fa",
            short_description="خلاصه",
            description="توضیح",
        )

        public_res = self.anonymous.get("/api/v1/services/service-fa/")
        assert public_res.status_code == 200
        assert public_res.data["translations"] == {}

        admin_res = self.admin.get(f"/api/v1/admin/services/{service.pk}/")
        assert admin_res.status_code == 200
        assert admin_res.data["translations"]["fa"]["title"] == "خدمت"
        assert admin_res.data["translations"]["fa"]["description"] == "توضیح"

    def test_project_detail_exposes_translations_only_to_authenticated_admin(self):
        project = Project.objects.create(project_type="on_grid")
        ProjectTranslation.objects.create(
            project=project,
            language="fa",
            title="پروژه",
            slug="project-fa",
            description="توضیح",
        )

        public_res = self.anonymous.get("/api/v1/projects/project-fa/")
        assert public_res.status_code == 200
        assert public_res.data["translations"] == {}

        admin_res = self.admin.get(f"/api/v1/admin/projects/{project.pk}/")
        assert admin_res.status_code == 200
        assert admin_res.data["translations"]["fa"]["title"] == "پروژه"
        assert admin_res.data["translations"]["fa"]["description"] == "توضیح"

    def test_product_detail_exposes_translations_only_to_authenticated_admin(self):
        from apps.products.models import Product
        from apps.products.translation_models import ProductTranslation
        product = Product.objects.create(sku="PROD-TEST-TR-1", status="published")
        ProductTranslation.objects.create(
            product=product,
            language="fa",
            title="محصول فارسی",
            slug="product-fa",
            short_description="توضیح کوتاه فارسی",
        )
        ProductTranslation.objects.create(
            product=product,
            language="en",
            title="English Product",
            slug="product-en",
            short_description="English Short Description",
        )

        public_res = self.anonymous.get("/api/v1/products/product-fa/")
        assert public_res.status_code == 200
        assert public_res.data.get("translations") is None or public_res.data.get("translations") == {}
        assert public_res.data["title"] == "محصول فارسی"
        assert public_res.data["translation_language"] == "fa"
        assert public_res.data["is_fallback"] is False

        # Request in English
        en_res = self.anonymous.get("/api/v1/products/product-en/?lang=en")
        assert en_res.status_code == 200
        assert en_res.data["title"] == "English Product"
        assert en_res.data["translation_language"] == "en"
        assert en_res.data["is_fallback"] is False

        # Request in Arabic (missing, should fallback to fa with is_fallback=True)
        ar_res = self.anonymous.get("/api/v1/products/product-fa/?lang=ar")
        assert ar_res.status_code == 200
        assert ar_res.data["title"] == "محصول فارسی"
        assert ar_res.data["translation_language"] == "fa"
        assert ar_res.data["is_fallback"] is True

        # Admin receives translations dict with all locales
        admin_res = self.admin.get(f"/api/v1/admin/products/{product.pk}/")
        assert admin_res.status_code == 200
        translations = admin_res.data["translations"]
        assert "fa" in translations and "en" in translations
        assert translations["fa"]["title"] == "محصول فارسی"
        assert translations["en"]["title"] == "English Product"

    def test_product_category_exposes_translations_and_fallbacks(self):
        from apps.products.models import ProductCategory
        from apps.products.translation_models import ProductCategoryTranslation
        cat = ProductCategory.objects.create(slug="test-cat-tr")
        ProductCategoryTranslation.objects.create(
            category=cat, language="fa", title="دسته فارسی", slug="cat-fa", description="توضیح دسته",
        )

        # Public fa
        res_fa = self.anonymous.get(f"/api/v1/product-categories/{cat.slug}/?lang=fa")
        assert res_fa.status_code == 200
        assert res_fa.data["title"] == "دسته فارسی"
        assert res_fa.data["is_fallback"] is False

        # Public en fallback
        res_en = self.anonymous.get(f"/api/v1/product-categories/{cat.slug}/?lang=en")
        assert res_en.status_code == 200
        assert res_en.data["title"] == "دسته فارسی"
        assert res_en.data["translation_language"] == "fa"
        assert res_en.data["is_fallback"] is True

        # Admin gets translations dict
        admin_res = self.admin.get(f"/api/v1/admin/product-categories/{cat.pk}/")
        assert admin_res.status_code == 200
        assert "fa" in admin_res.data["translations"]
        assert admin_res.data["translations"]["fa"]["title"] == "دسته فارسی"

    def test_article_category_crud_and_translations(self):
        from apps.articles.models import Category
        # Admin creates new category with multi-lingual translations
        payload = {
            "translations": {
                "fa": {"title": "دسته مقاله فارسی", "slug": "art-cat-fa", "description": "توضیح فارسی"},
                "en": {"title": "English Article Category", "slug": "art-cat-en", "description": "English Desc"},
            },
            "is_active": True,
        }
        create_res = self.admin.post("/api/v1/categories/", payload, format="json")
        assert create_res.status_code == 201
        created_id = create_res.data["id"]

        # Detail authenticated
        detail_res = self.admin.get(f"/api/v1/categories/{created_id}/")
        assert detail_res.status_code == 200
        assert "fa" in detail_res.data["translations"]
        assert "en" in detail_res.data["translations"]
        assert detail_res.data["translations"]["fa"]["title"] == "دسته مقاله فارسی"
        assert detail_res.data["translations"]["en"]["title"] == "English Article Category"

    def test_service_category_crud_and_translations(self):
        # Admin creates service category with translations
        payload = {
            "translations": {
                "fa": {"title": "دسته خدمات فارسی", "slug": "srv-cat-fa", "description": "توضیح فارسی"},
                "en": {"title": "English Service Category", "slug": "srv-cat-en", "description": "English Desc"},
            },
            "is_active": True,
        }
        create_res = self.admin.post("/api/v1/service-categories/", payload, format="json")
        assert create_res.status_code == 201
        created_id = create_res.data["id"]

        detail_res = self.admin.get(f"/api/v1/service-categories/{created_id}/")
        assert detail_res.status_code == 200
        assert "fa" in detail_res.data["translations"]
        assert "en" in detail_res.data["translations"]
        assert detail_res.data["translations"]["fa"]["title"] == "دسته خدمات فارسی"
        assert detail_res.data["translations"]["en"]["title"] == "English Service Category"
