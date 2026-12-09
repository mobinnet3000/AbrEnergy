from decimal import Decimal
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import (
    Achievement,
    Appliance,
    ApplianceCategory,
    ApplianceVariant,
    CalculationHistory,
    SolarPanel,
    SolarZone,
)
from apps.users.models import User


@pytest.mark.django_db
class TestPhase204CatalogRBAC:
    def _make_user(self, role: str, suffix: str = "") -> User:
        return User.objects.create_user(
            email=f"{role}{suffix}@abr.test",
            password="Password123!",
            role=role,
            is_active=True,
        )

    def test_product_manager_can_manage_catalog_but_not_zones(self):
        pm = self._make_user("product_manager")
        client = APIClient()
        client.force_authenticate(user=pm)

        cat = ApplianceCategory.objects.create(name="روشنایی", name_en="Lighting", slug="lighting-pm")

        # Can list & create appliances
        res_list = client.get("/api/v1/calculator/admin/appliances/")
        assert res_list.status_code == status.HTTP_200_OK

        res_create = client.post(
            "/api/v1/calculator/admin/appliances/",
            {
                "category": str(cat.id),
                "name": "لامپ تست",
                "name_en": "Test Lamp",
                "default_power_w": "15.00",
                "default_daily_hours": "6.00",
                "is_active": True,
            },
            format="json",
        )
        assert res_create.status_code == status.HTTP_201_CREATED
        app_id = res_create.data["id"]

        # Can toggle active & add variant
        res_toggle = client.post(f"/api/v1/calculator/admin/appliances/{app_id}/toggle-active/")
        assert res_toggle.status_code == status.HTTP_200_OK

        res_var = client.post(
            f"/api/v1/calculator/admin/appliances/{app_id}/variants/",
            {"name": "گونه ۱۲ وات", "power_w": "12.00", "default_daily_hours": "5.00"},
            format="json",
        )
        assert res_var.status_code == status.HTTP_201_CREATED

        # Can manage solar panels
        res_panel = client.post(
            "/api/v1/calculator/admin/panels/",
            {
                "name": "پنل تست ۵۵۰ وات",
                "model_name": "AE-550M-PM",
                "brand": "AbarEnergy",
                "rated_power_w": "550.00",
                "is_active": True,
            },
            format="json",
        )
        assert res_panel.status_code == status.HTTP_201_CREATED

        # Cannot manage solar zones or cities (zoning is super_admin / website_admin / engineer only)
        res_zones = client.get("/api/v1/calculator/admin/zones/")
        assert res_zones.status_code == status.HTTP_403_FORBIDDEN
        res_cities = client.get("/api/v1/calculator/admin/cities/")
        assert res_cities.status_code == status.HTTP_403_FORBIDDEN

    def test_analyst_is_read_only_and_content_manager_denied(self):
        analyst = self._make_user("analyst")
        cm = self._make_user("content_manager")

        client = APIClient()
        client.force_authenticate(user=analyst)
        assert client.get("/api/v1/calculator/admin/appliances/").status_code == status.HTTP_200_OK
        assert client.post("/api/v1/calculator/admin/appliances/", {"name": "X"}, format="json").status_code == status.HTTP_403_FORBIDDEN

        client.force_authenticate(user=cm)
        assert client.get("/api/v1/calculator/admin/appliances/").status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestPhase204CatalogDeleteProtectionAndPagination:
    def _admin_client(self) -> APIClient:
        admin = User.objects.create_user(
            email="eng204@abr.test", password="Password123!", role="engineer", is_active=True
        )
        client = APIClient()
        client.force_authenticate(user=admin)
        return client

    def test_cannot_physically_delete_catalog_records_used_in_history(self):
        client = self._admin_client()
        cat = ApplianceCategory.objects.create(name="برودتی", slug="cooling-204")
        app = Appliance.objects.create(
            category=cat,
            name="یخچال",
            default_power_w=Decimal("200.00"),
            default_daily_hours=Decimal("24.00"),
            is_active=True,
        )
        var = ApplianceVariant.objects.create(
            appliance=app,
            name="یخچال ۱۴ فوت",
            power_w=Decimal("180.00"),
            default_daily_hours=Decimal("24.00"),
            is_active=True,
        )
        panel = SolarPanel.objects.create(
            name="پنل ۶۲۰ وات",
            model_name="AE-620M-TEST",
            brand="AbarEnergy",
            rated_power_w=Decimal("620.00"),
            is_active=True,
        )

        CalculationHistory.objects.create(
            city="تهران",
            daily_consumption=Decimal("4.32"),
            irradiation=Decimal("5.20"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.24"),
            panel_count=2,
            battery_capacity=Decimal("112.50"),
            appliances=[
                {
                    "is_custom": False,
                    "appliance_id": str(app.id),
                    "variant_id": str(var.id),
                    "name": "یخچال (یخچال ۱۴ فوت)",
                    "power_w": 180.0,
                    "quantity": 1,
                    "usage_hours": 24.0,
                }
            ],
            calculation_details={
                "solar": {
                    "panel_model_name": "AE-620M-TEST",
                    "panel_rated_power_w": 620.0,
                    "panel_count": 2,
                }
            },
        )

        # Physical delete must be blocked with 409 Conflict
        assert client.delete(f"/api/v1/calculator/admin/variants/{var.id}/").status_code == status.HTTP_409_CONFLICT
        assert client.delete(f"/api/v1/calculator/admin/appliances/{app.id}/").status_code == status.HTTP_409_CONFLICT
        assert client.delete(f"/api/v1/calculator/admin/categories/{cat.id}/").status_code == status.HTTP_409_CONFLICT
        assert client.delete(f"/api/v1/calculator/admin/panels/{panel.id}/").status_code == status.HTTP_409_CONFLICT

        # Deactivation works and hides from public catalog
        res_toggle = client.post(f"/api/v1/calculator/admin/appliances/{app.id}/toggle-active/")
        assert res_toggle.status_code == status.HTTP_200_OK
        assert res_toggle.data["is_active"] is False

        pub_res = APIClient().get("/api/v1/calculator/catalog/appliances/")
        assert all(item["id"] != str(app.id) for item in pub_res.data["results"])

        # Unused record can be deleted
        unused_app = Appliance.objects.create(name="دستگاه بلااستفاده", default_power_w=Decimal("50.00"))
        assert client.delete(f"/api/v1/calculator/admin/appliances/{unused_app.id}/").status_code == status.HTTP_204_NO_CONTENT

    def test_admin_appliances_pagination_search_and_filter(self):
        client = self._admin_client()
        cat1 = ApplianceCategory.objects.create(name="دسته ۱", slug="cat-1-204")
        cat2 = ApplianceCategory.objects.create(name="دسته ۲", slug="cat-2-204")
        for i in range(5):
            Appliance.objects.create(
                category=cat1 if i < 3 else cat2,
                name=f"تجهیز {i}",
                name_en=f"Device {i}",
                default_power_w=Decimal("100.00"),
                default_daily_hours=Decimal("4.00"),
                is_active=(i % 2 == 0),
            )

        res_p1 = client.get("/api/v1/calculator/admin/appliances/?page=1&page_size=2")
        assert res_p1.status_code == status.HTTP_200_OK
        assert res_p1.data["count"] == 5
        assert len(res_p1.data["results"]) == 2

        res_filter = client.get(f"/api/v1/calculator/admin/appliances/?category={cat1.id}&is_active=true")
        assert res_filter.status_code == status.HTTP_200_OK
        assert res_filter.data["count"] == 2  # i=0, i=2

        res_search = client.get("/api/v1/calculator/admin/appliances/?search=Device 3")
        assert res_search.status_code == status.HTTP_200_OK
        assert res_search.data["count"] == 1


@pytest.mark.django_db
class TestPhase204CustomApplianceIsolation:
    def test_custom_appliance_validation_and_isolation_from_public_catalog(self):
        client = APIClient()
        initial_count = Appliance.objects.count()

        # Negative power_w rejected
        bad_res = client.post(
            "/api/v1/calculator/calculate/",
            {
                "appliances": [{"is_custom": True, "name": "پمپ سفارشی", "power_w": -100, "quantity": 1, "usage_hours": 2}],
                "psh": 5.5,
                "autonomy_days": 1,
                "battery_type": "lithium",
            },
            format="json",
        )
        assert bad_res.status_code == status.HTTP_400_BAD_REQUEST

        # Valid custom appliance succeeds and does NOT pollute public catalog
        good_res = client.post(
            "/api/v1/calculator/calculate/",
            {
                "appliances": [{"is_custom": True, "name": "پمپ سفارشی", "power_w": 500, "quantity": 1, "usage_hours": 2}],
                "psh": 5.5,
                "autonomy_days": 1,
                "battery_type": "lithium",
                "save_history": True,
            },
            format="json",
        )
        assert good_res.status_code == status.HTTP_200_OK
        assert Appliance.objects.count() == initial_count
        assert good_res.data["history_id"] is not None


@pytest.mark.django_db
class TestPhase208CatalogHardeningAndRBAC:
    def _make_user(self, role: str, suffix: str = "") -> User:
        return User.objects.create_user(
            email=f"{role}{suffix}@abr208.test",
            password="Password123!",
            role=role,
            is_active=True,
        )

    def test_appliance_delete_blocked_when_only_child_variant_in_history(self):
        admin = self._make_user("super_admin")
        client = APIClient()
        client.force_authenticate(user=admin)

        app = Appliance.objects.create(name="یخچال صنعتی", default_power_w=Decimal("300.00"))
        variant = ApplianceVariant.objects.create(
            appliance=app,
            name="مدل ۳۰۰ لیتری",
            power_w=Decimal("300.00"),
            default_daily_hours=Decimal("24.00"),
        )
        CalculationHistory.objects.create(
            system_type="off_grid",
            daily_consumption=Decimal("7.200"),
            irradiation=Decimal("5.50"),
            panel_capacity=Decimal("1.00"),
            battery_capacity=Decimal("100.00"),
            appliances=[{"variant_id": str(variant.id), "name": variant.name, "power_w": 300, "quantity": 1, "usage_hours": 24}],
        )

        res = client.delete(f"/api/v1/calculator/admin/appliances/{app.id}/")
        assert res.status_code == status.HTTP_409_CONFLICT
        assert Appliance.objects.filter(id=app.id).exists()

    def test_product_manager_can_manage_categories_and_achievements(self):
        pm = self._make_user("product_manager")
        client = APIClient()
        client.force_authenticate(user=pm)

        cat_res = client.post(
            "/api/v1/calculator/admin/categories/",
            {"name": "تجهیزات تست", "name_en": "Test Cat", "slug": "test-cat-208"},
            format="json",
        )
        assert cat_res.status_code == status.HTTP_201_CREATED

        ach_res = client.post(
            "/api/v1/calculator/admin/achievements/",
            {"code": "pm_test_ach_208", "title_fa": "نشان تست", "points": 10},
            format="json",
        )
        assert ach_res.status_code == status.HTTP_201_CREATED

    def test_analyst_cannot_put_patch_delete_catalog_or_achievements(self):
        analyst = self._make_user("analyst")
        client = APIClient()
        client.force_authenticate(user=analyst)

        cat = ApplianceCategory.objects.create(name="دسته آنالیست", slug="analyst-cat-208")
        app = Appliance.objects.create(category=cat, name="دستگاه آنالیست", default_power_w=Decimal("100.00"))
        panel = SolarPanel.objects.create(name="پنل آنالیست", model_name="AN-550", rated_power_w=Decimal("550.00"))
        ach = Achievement.objects.create(code="analyst_ach_208", title_fa="نشان آنالیست", points=15)

        for url in [
            f"/api/v1/calculator/admin/categories/{cat.id}/",
            f"/api/v1/calculator/admin/appliances/{app.id}/",
            f"/api/v1/calculator/admin/panels/{panel.id}/",
            f"/api/v1/calculator/admin/achievements/{ach.id}/",
        ]:
            assert client.get(url).status_code == status.HTTP_200_OK
            assert client.put(url, {}, format="json").status_code == status.HTTP_403_FORBIDDEN
            assert client.patch(url, {}, format="json").status_code == status.HTTP_403_FORBIDDEN
            assert client.delete(url).status_code == status.HTTP_403_FORBIDDEN
