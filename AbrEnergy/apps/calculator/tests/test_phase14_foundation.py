import uuid
from decimal import Decimal
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.models import (
    ApplianceCategory,
    Appliance,
    ApplianceVariant,
    SolarZone,
    Province,
    City,
)
from apps.calculator.city_import_service import import_iran_cities
from apps.users.choices import UserRole
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def super_admin_user(db):
    user = User.objects.create_superuser(
        email="superadmin@abarenergy.com",
        password="SecurePassword123!",
        full_name="Super Admin",
    )
    user.role = UserRole.SUPER_ADMIN
    user.save()
    return user


@pytest.fixture
def engineer_user(db):
    user = User.objects.create_user(
        email="engineer@abarenergy.com",
        password="SecurePassword123!",
        full_name="Solar Engineer",
    )
    user.role = UserRole.ENGINEER
    user.save()
    return user


@pytest.fixture
def analyst_user(db):
    user = User.objects.create_user(
        email="analyst@abarenergy.com",
        password="SecurePassword123!",
        full_name="Data Analyst",
    )
    user.role = UserRole.ANALYST
    user.save()
    return user


@pytest.fixture
def normal_user(db):
    user = User.objects.create_user(
        email="customer@abarenergy.com",
        password="SecurePassword123!",
        full_name="Regular Customer",
    )
    user.role = UserRole.CUSTOMER
    user.save()
    return user


@pytest.fixture
def sample_category(db):
    return ApplianceCategory.objects.create(
        name="روشنایی",
        name_en="Lighting",
        slug="lighting-test",
        display_order=1,
    )


@pytest.fixture
def sample_zone(db):
    return SolarZone.objects.create(
        code="test_zone_1",
        name="زون آزمایشی ۱",
        display_name="زون آزمایشی ۱ - تابش بالا",
        psh_value=Decimal("6.50"),
        color="#10B981",
        min_psh=Decimal("6.00"),
        max_psh=Decimal("7.00"),
    )


@pytest.fixture
def sample_province(db):
    return Province.objects.create(
        name="تهران",
        name_en="Tehran",
        slug="tehran-test",
    )


# ==============================================================================
# Appliance CRUD & Variant Tests
# ==============================================================================

@pytest.mark.django_db
class TestApplianceCatalog:
    def test_create_appliance_with_super_admin(self, api_client, super_admin_user, sample_category):
        api_client.force_authenticate(user=super_admin_user)
        url = reverse("calculator:admin-appliances-list-create")
        payload = {
            "category": str(sample_category.id),
            "name": "لامپ ال‌ای‌دی هوشمند",
            "name_en": "Smart LED Bulb",
            "subcategory": "لامپ",
            "default_power_w": "12.50",
            "default_daily_hours": "5.00",
            "min_daily_hours": "1.00",
            "max_daily_hours": "12.00",
            "model_or_variant": "12W E27",
            "display_order": 1,
            "is_active": True,
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["name"] == "لامپ ال‌ای‌دی هوشمند"
        assert res.data["is_complete"] is True
        assert res.data["effective_category"] == "روشنایی"

    def test_incomplete_appliance_marked_properly(self, api_client, super_admin_user, sample_category):
        api_client.force_authenticate(user=super_admin_user)
        url = reverse("calculator:admin-appliances-list-create")
        payload = {
            "category": str(sample_category.id),
            "name": "دستگاه بدون مقادیر پیش‌فرض",
            "is_active": True,
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["is_complete"] is False

    def test_appliance_variant_creation_and_aggregation(self, api_client, engineer_user, sample_category):
        api_client.force_authenticate(user=engineer_user)
        app = Appliance.objects.create(
            category=sample_category,
            name="کولر گازی اسپلیت",
            default_power_w=Decimal("1200.00"),
            default_daily_hours=Decimal("6.00"),
        )
        url = reverse("calculator:admin-appliance-add-variant", kwargs={"pk": app.id})
        variant_payload = {
            "name": "اسپلیت ۱۲۰۰۰ اینورتر",
            "name_en": "Split 12,000 Inverter",
            "model_identifier": "12,000 BTU",
            "power_w": "1150.00",
            "default_daily_hours": "6.00",
            "is_active": True,
        }
        res = api_client.post(url, variant_payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["power_w"] == "1150.00"

        # Check detail serialization includes variant
        detail_url = reverse("calculator:admin-appliance-detail", kwargs={"pk": app.id})
        detail_res = api_client.get(detail_url)
        assert len(detail_res.data["variants"]) == 1
        assert detail_res.data["variants"][0]["name"] == "اسپلیت ۱۲۰۰۰ اینورتر"

    def test_invalid_hours_validation(self, api_client, super_admin_user, sample_category):
        api_client.force_authenticate(user=super_admin_user)
        url = reverse("calculator:admin-appliances-list-create")
        # Exceeding 24 hours
        payload = {
            "category": str(sample_category.id),
            "name": "تست ساعت نامعتبر",
            "default_daily_hours": "25.00",
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        errors = res.data.get("errors", res.data)
        assert "default_daily_hours" in errors

        # min > max hours
        payload_min_max = {
            "category": str(sample_category.id),
            "name": "تست ساعت مین مکس",
            "min_daily_hours": "10.00",
            "max_daily_hours": "5.00",
        }
        res2 = api_client.post(url, payload_min_max, format="json")
        assert res2.status_code == status.HTTP_400_BAD_REQUEST
        errors2 = res2.data.get("errors", res2.data)
        assert "min_daily_hours" in errors2

    def test_negative_power_validation(self, api_client, super_admin_user, sample_category):
        api_client.force_authenticate(user=super_admin_user)
        url = reverse("calculator:admin-appliances-list-create")
        payload = {
            "category": str(sample_category.id),
            "name": "تست توان منفی",
            "default_power_w": "-50.00",
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_toggle_active_status(self, api_client, super_admin_user, sample_category):
        api_client.force_authenticate(user=super_admin_user)
        app = Appliance.objects.create(
            category=sample_category,
            name="تست وضعیت فعال",
            is_active=True,
        )
        url = reverse("calculator:admin-appliance-toggle-active", kwargs={"pk": app.id})
        res = api_client.post(url)
        assert res.status_code == status.HTTP_200_OK
        assert res.data["is_active"] is False

        res2 = api_client.post(url)
        assert res2.data["is_active"] is True


# ==============================================================================
# Solar Radiation Zones & Cities Tests
# ==============================================================================

@pytest.mark.django_db
class TestSolarZonesAndCities:
    def test_zone_crud_and_validation(self, api_client, engineer_user):
        api_client.force_authenticate(user=engineer_user)
        url = reverse("calculator:admin-zones-list-create")

        # Create Zone
        payload = {
            "code": "zone_desert",
            "name": "زون کویر",
            "display_name": "زون کویری با تابش فوق‌العاده",
            "psh_value": "6.80",
            "color": "#10B981",
            "min_psh": "6.50",
            "max_psh": "7.00",
            "is_active": True,
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        zone_id = res.data["id"]

        # Invalid PSH > 12
        res_invalid = api_client.post(url, {**payload, "code": "zone_invalid", "psh_value": "15.00"}, format="json")
        assert res_invalid.status_code == status.HTTP_400_BAD_REQUEST

        # Invalid Color
        res_invalid_color = api_client.post(url, {**payload, "code": "zone_col", "color": "blue"}, format="json")
        assert res_invalid_color.status_code == status.HTTP_400_BAD_REQUEST

    def test_city_creation_and_zone_assignment(self, api_client, engineer_user, sample_province, sample_zone):
        api_client.force_authenticate(user=engineer_user)
        url = reverse("calculator:admin-cities-list-create")
        payload = {
            "province": str(sample_province.id),
            "name": "دماوند",
            "name_en": "Damavand",
            "psh": "5.95",
            "zone": str(sample_zone.id),
            "is_active": True,
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["province_name"] == "تهران"
        assert res.data["zone_name"] == sample_zone.name

    def test_bulk_assign_zone(self, api_client, super_admin_user, sample_province, sample_zone):
        api_client.force_authenticate(user=super_admin_user)
        c1 = City.objects.create(province=sample_province, name="ری", psh=Decimal("5.80"))
        c2 = City.objects.create(province=sample_province, name="شمیرانات", psh=Decimal("5.70"))

        url = reverse("calculator:admin-cities-bulk-assign-zone")
        res = api_client.post(url, {
            "city_ids": [str(c1.id), str(c2.id)],
            "zone_id": str(sample_zone.id),
        }, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.data["updated_count"] == 2

        c1.refresh_from_db()
        c2.refresh_from_db()
        assert c1.zone == sample_zone
        assert c2.zone == sample_zone


# ==============================================================================
# RBAC Permissions Tests
# ==============================================================================

@pytest.mark.django_db
class TestCalculatorRBAC:
    def test_unauthenticated_user_denied_admin_endpoints(self, api_client):
        url = reverse("calculator:admin-appliances-list-create")
        res = api_client.get(url)
        assert res.status_code in [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN]

    def test_customer_user_forbidden(self, api_client, normal_user):
        api_client.force_authenticate(user=normal_user)
        url = reverse("calculator:admin-appliances-list-create")
        res = api_client.get(url)
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_analyst_user_read_only(self, api_client, analyst_user, sample_category):
        api_client.force_authenticate(user=analyst_user)
        url = reverse("calculator:admin-appliances-list-create")
        # GET should succeed
        res_get = api_client.get(url)
        assert res_get.status_code == status.HTTP_200_OK

        # POST should be forbidden
        res_post = api_client.post(url, {"name": "تست تحلیلگر", "category": str(sample_category.id)})
        assert res_post.status_code == status.HTTP_403_FORBIDDEN


# ==============================================================================
# Public API & Backward Compatibility Tests
# ==============================================================================

@pytest.mark.django_db
class TestPublicAPIAndCompatibility:
    def test_public_catalog_endpoints_accessible_without_auth(self, api_client, sample_category, sample_province, sample_zone):
        app = Appliance.objects.create(
            category=sample_category,
            name="لامپ کم‌مصرف",
            default_power_w=Decimal("20.00"),
            default_daily_hours=Decimal("6.00"),
            is_active=True,
        )
        City.objects.create(
            province=sample_province,
            name="تهران بزرگ",
            psh=Decimal("5.80"),
            zone=sample_zone,
            is_active=True,
        )

        # Public appliances
        res_app = api_client.get(reverse("calculator:public-appliances-catalog"))
        assert res_app.status_code == status.HTTP_200_OK
        assert res_app.data["count"] >= 1

        # Public cities
        res_cities = api_client.get(reverse("calculator:public-cities-list"))
        assert res_cities.status_code == status.HTTP_200_OK
        assert res_cities.data["count"] >= 1

        # Public zones
        res_zones = api_client.get(reverse("calculator:public-zones-list"))
        assert res_zones.status_code == status.HTTP_200_OK
        assert res_zones.data["count"] >= 1

    def test_legacy_solar_calculate_endpoint_backward_compatibility(self, api_client):
        url = reverse("calculator:solar-calculate")
        payload = {
            "appliances": [
                {"is_custom": True, "name": "یخچال", "power_w": "150.00", "quantity": 1, "usage_hours": "24.00"},
                {"is_custom": True, "name": "روشنایی", "power_w": "15.00", "quantity": 8, "usage_hours": "6.00"},
            ],
            "psh": "5.50",
            "autonomy_days": "1.00",
            "battery_type": "lithium",
            "city": "اصفهان",
        }
        res = api_client.post(url, payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.data["success"] is True
        assert "energy" in res.data
        assert "solar" in res.data
        assert "battery" in res.data
        # Verify Lithium 48V exact owner rule preserved
        assert res.data["battery"]["nominal_voltage_v"] == 48
