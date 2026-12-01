from decimal import Decimal
import pytest
from rest_framework.test import APIClient
from apps.calculator.models import ApplianceCategory, Appliance, ApplianceVariant
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def super_admin_user(db):
    user = User.objects.create_superuser(
        email="p15_admin@abarenergy.com",
        password="ValidPassword123!",
        full_name="Phase15 Super Admin",
    )
    user.role = UserRole.SUPER_ADMIN
    user.save()
    return user


@pytest.fixture
def sample_catalog_data(db):
    cat = ApplianceCategory.objects.create(
        name="روشنایی",
        name_en="Lighting",
        slug="lighting-p15",
        icon="Lightbulb",
        display_order=1,
    )
    app = Appliance.objects.create(
        category=cat,
        name="لامپ ال‌ای‌دی",
        name_en="LED Lamp",
        icon="lamp",
        default_power_w=Decimal("15.00"),
        default_daily_hours=Decimal("6.00"),
        default_quantity=4,
        display_order=1,
    )
    v1 = ApplianceVariant.objects.create(
        appliance=app,
        name="لامپ ۱۵ وات",
        name_en="15W Lamp",
        model_identifier="15W",
        power_w=Decimal("15.00"),
        default_daily_hours=Decimal("6.00"),
        default_quantity=4,
        display_order=1,
    )
    v2 = ApplianceVariant.objects.create(
        appliance=app,
        name="لامپ ۴۰ وات",
        name_en="40W Lamp",
        model_identifier="40W",
        power_w=Decimal("40.00"),
        default_daily_hours=Decimal("5.00"),
        default_quantity=2,
        display_order=2,
    )
    return {"category": cat, "appliance": app, "variants": [v1, v2]}


@pytest.mark.django_db
class TestPhase15BackendCatalogAndDefaults:
    def test_appliance_defaults_and_fields(self, sample_catalog_data):
        app = sample_catalog_data["appliance"]
        assert app.default_quantity == 4
        assert app.icon == "lamp"
        assert app.default_power_w == Decimal("15.00")
        assert app.default_daily_hours == Decimal("6.00")

    def test_appliance_variant_defaults(self, sample_catalog_data):
        v1 = sample_catalog_data["variants"][0]
        assert v1.default_quantity == 4
        assert v1.power_w == Decimal("15.00")
        assert v1.default_daily_hours == Decimal("6.00")
        assert v1.appliance.category.slug == "lighting-p15"

    def test_public_categories_list_api(self, api_client, sample_catalog_data):
        res = api_client.get("/api/v1/calculator/catalog/categories/")
        assert res.status_code == 200
        assert res.data["count"] >= 1
        found = any(c["slug"] == "lighting-p15" for c in res.data["results"])
        assert found

    def test_public_appliances_catalog_includes_phase15_fields(self, api_client, sample_catalog_data):
        res = api_client.get("/api/v1/calculator/catalog/appliances/")
        assert res.status_code == 200
        assert res.data["count"] >= 1
        app = next(a for a in res.data["results"] if a["id"] == str(sample_catalog_data["appliance"].id))
        assert app["default_quantity"] == 4
        assert app["icon"] == "lamp"
        assert len(app["variants"]) == 2
        var = app["variants"][0]
        assert var["default_quantity"] == 4
        assert var["category_name"] == "روشنایی"
        assert var["power_w"] == "15.00"

    def test_admin_create_appliance_with_default_quantity_and_icon(self, api_client, super_admin_user, sample_catalog_data):
        api_client.force_authenticate(user=super_admin_user)
        payload = {
            "category": str(sample_catalog_data["category"].id),
            "name": "پنکه سقفی",
            "name_en": "Ceiling Fan",
            "icon": "fan",
            "default_power_w": "75.00",
            "default_daily_hours": "8.00",
            "default_quantity": 2,
        }
        res = api_client.post("/api/v1/calculator/admin/appliances/", payload)
        assert res.status_code == 201
        assert res.data["name"] == "پنکه سقفی"
        assert res.data["default_quantity"] == 2
        assert res.data["icon"] == "fan"

    def test_admin_create_variant_with_default_quantity(self, api_client, super_admin_user, sample_catalog_data):
        api_client.force_authenticate(user=super_admin_user)
        app_id = sample_catalog_data["appliance"].id
        payload = {
            "name": "لامپ ال‌ای‌دی ۶۰ وات معادل",
            "model_identifier": "60W Eq",
            "power_w": "9.00",
            "default_daily_hours": "6.00",
            "default_quantity": 5,
        }
        res = api_client.post(f"/api/v1/calculator/admin/appliances/{app_id}/variants/", payload)
        assert res.status_code == 201
        assert res.data["default_quantity"] == 5
        assert res.data["power_w"] == "9.00"

    def test_validation_rejects_zero_or_negative_quantity(self, api_client, super_admin_user, sample_catalog_data):
        api_client.force_authenticate(user=super_admin_user)
        payload = {
            "category": str(sample_catalog_data["category"].id),
            "name": "تجهیز تستی با تعداد صفر",
            "default_power_w": "100.00",
            "default_daily_hours": "4.00",
            "default_quantity": 0,
        }
        res = api_client.post("/api/v1/calculator/admin/appliances/", payload)
        assert res.status_code == 400
        errors = res.data.get("errors", res.data)
        assert "default_quantity" in errors
