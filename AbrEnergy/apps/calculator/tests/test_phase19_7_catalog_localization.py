import pytest
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.catalog_i18n import (
    normalize_locale,
    resolve_localized_name,
    resolve_request_locale,
)
from apps.calculator.models import (
    Appliance,
    ApplianceCategory,
    ApplianceVariant,
    SolarPanel,
)
from apps.users.models import User


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="catalog_admin_19_7@abarenergy.ir",
        password="StrongPassword123!",
        role="website_admin",
        is_staff=True,
        is_active=True,
    )


class TestCatalogI18nHelpers:
    def test_normalize_locale_handles_variants_and_weights(self):
        assert normalize_locale("fa") == "fa"
        assert normalize_locale("fa-IR") == "fa"
        assert normalize_locale("en-US,en;q=0.9,fa;q=0.8") == "en"
        assert normalize_locale("ar-SA,en;q=0.8") == "ar"
        assert normalize_locale("fr-FR,de;q=0.9") == "fa"
        assert normalize_locale(None) == "fa"
        assert normalize_locale("") == "fa"

    def test_resolve_request_locale_precedence(self, rf):
        req_query = rf.get("/api/v1/calculator/catalog/panels/?lang=ar", HTTP_ACCEPT_LANGUAGE="en-US")
        assert resolve_request_locale(req_query) == "ar"

        req_locale_param = rf.get("/api/v1/calculator/catalog/panels/?locale=en", HTTP_ACCEPT_LANGUAGE="ar")
        assert resolve_request_locale(req_locale_param) == "en"

        req_header = rf.get("/api/v1/calculator/catalog/panels/", HTTP_ACCEPT_LANGUAGE="ar-AE")
        assert resolve_request_locale(req_header) == "ar"

        req_default = rf.get("/api/v1/calculator/catalog/panels/")
        assert resolve_request_locale(req_default) == "fa"

    def test_resolve_localized_name_deterministic_fallbacks(self):
        full_item = {
            "name": "روشنایی",
            "name_en": "Lighting",
            "name_ar": "الإضاءة",
        }
        assert resolve_localized_name(full_item, "fa") == "روشنایی"
        assert resolve_localized_name(full_item, "en") == "Lighting"
        assert resolve_localized_name(full_item, "ar") == "الإضاءة"

        # Missing Arabic -> falls back to English, then Persian
        missing_ar = {"name": "پمپ آب", "name_en": "Water Pump", "name_ar": ""}
        assert resolve_localized_name(missing_ar, "ar") == "Water Pump"

        missing_ar_and_en = {"name": "پمپ آب", "name_en": "   ", "name_ar": None}
        assert resolve_localized_name(missing_ar_and_en, "ar") == "پمپ آب"
        assert resolve_localized_name(missing_ar_and_en, "en") == "پمپ آب"

        # Missing Persian -> falls back to English, then Arabic
        missing_fa = {"name": "", "name_en": "Solar Panel", "name_ar": "لوح شمسي"}
        assert resolve_localized_name(missing_fa, "fa") == "Solar Panel"

        only_ar = {"name": "", "name_en": None, "name_ar": "لوح شمسي"}
        assert resolve_localized_name(only_ar, "fa") == "لوح شمسي"
        assert resolve_localized_name(only_ar, "en") == "لوح شمسي"
        assert resolve_localized_name(only_ar, "ar") == "لوح شمسي"


@pytest.mark.django_db
class TestPublicCatalogLocalizationAPI:
    @pytest.fixture(autouse=True)
    def seed_catalog(self):
        self.cat = ApplianceCategory.objects.create(
            name="روشنایی",
            name_en="Lighting",
            name_ar="الإضاءة",
            slug="lighting-19-7",
            is_active=True,
        )
        self.cat_missing_ar = ApplianceCategory.objects.create(
            name="سایر",
            name_en="Other",
            name_ar="",
            slug="other-19-7",
            is_active=True,
        )
        self.appliance = Appliance.objects.create(
            category=self.cat,
            name="لامپ روشنایی",
            name_en="Lighting Bulb",
            name_ar="مصباح إضاءة",
            default_power_w=Decimal("15.00"),
            default_daily_hours=Decimal("6.00"),
            is_active=True,
        )
        self.variant = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ ال‌ای‌دی ۱۰ وات",
            name_en="LED Bulb 10W",
            name_ar="مصباح LED 10 واط",
            model_identifier="10W LED",
            power_w=Decimal("10.00"),
            default_daily_hours=Decimal("6.00"),
            is_active=True,
        )
        self.variant_missing_ar = ApplianceVariant.objects.create(
            appliance=self.appliance,
            name="لامپ ۲۰ وات",
            name_en="",
            name_ar="",
            model_identifier="20W LED",
            power_w=Decimal("20.00"),
            default_daily_hours=Decimal("6.00"),
            is_active=True,
        )
        self.panel_full = SolarPanel.objects.create(
            name="پنل مونوکریستال ۶۲۰ وات",
            name_en="Monocrystalline 620W Panel",
            name_ar="لوح شمسي أحادي البلورة 620 واط",
            model_name="AE-620M",
            brand="AbarEnergy",
            rated_power_w=Decimal("620.00"),
            is_active=True,
            is_default=True,
        )
        self.panel_no_ar = SolarPanel.objects.create(
            name="پنل مونوکریستال ۵۵۰ وات",
            name_en="Monocrystalline 550W Panel",
            name_ar="",
            model_name="AE-550M",
            brand="AbarEnergy",
            rated_power_w=Decimal("550.00"),
            is_active=True,
        )

    @pytest.mark.parametrize(
        "locale,expected_cat,expected_app,expected_var,expected_panel",
        [
            ("fa", "روشنایی", "لامپ روشنایی", "لامپ ال‌ای‌دی ۱۰ وات", "پنل مونوکریستال ۶۲۰ وات"),
            ("en", "Lighting", "Lighting Bulb", "LED Bulb 10W", "Monocrystalline 620W Panel"),
            ("ar", "الإضاءة", "مصباح إضاءة", "مصباح LED 10 واط", "لوح شمسي أحادي البلورة 620 واط"),
        ],
    )
    def test_public_endpoints_resolve_all_three_locales(
        self, api_client, locale, expected_cat, expected_app, expected_var, expected_panel
    ):
        cat_resp = api_client.get(
            reverse("calculator:public-categories-list"),
            HTTP_ACCEPT_LANGUAGE=locale,
        )
        assert cat_resp.status_code == status.HTTP_200_OK
        cats = {c["slug"]: c for c in cat_resp.data["results"]}
        assert cats["lighting-19-7"]["localized_name"] == expected_cat
        # Original fields preserved
        assert cats["lighting-19-7"]["name"] == "روشنایی"
        assert cats["lighting-19-7"]["name_en"] == "Lighting"
        assert cats["lighting-19-7"]["name_ar"] == "الإضاءة"

        app_resp = api_client.get(
            f"{reverse('calculator:public-appliances-catalog')}?lang={locale}"
        )
        assert app_resp.status_code == status.HTTP_200_OK
        app_data = next(a for a in app_resp.data["results"] if a["id"] == str(self.appliance.id))
        assert app_data["localized_name"] == expected_app
        assert app_data["localized_category_name"] == expected_cat
        var_data = next(v for v in app_data["variants"] if v["id"] == str(self.variant.id))
        assert var_data["localized_name"] == expected_var

        panel_resp = api_client.get(
            reverse("calculator:public-panels-list"),
            HTTP_ACCEPT_LANGUAGE=locale,
        )
        assert panel_resp.status_code == status.HTTP_200_OK
        panels = {p["model_name"]: p for p in panel_resp.data["results"]}
        assert panels["AE-620M"]["localized_name"] == expected_panel

    def test_missing_arabic_fallback_behavior_and_empty_preservation(self, api_client):
        cat_resp = api_client.get(
            reverse("calculator:public-categories-list"),
            HTTP_ACCEPT_LANGUAGE="ar",
        )
        cats = {c["slug"]: c for c in cat_resp.data["results"]}
        assert cats["other-19-7"]["name_ar"] == ""
        assert cats["other-19-7"]["localized_name"] == "Other"

        panel_resp = api_client.get(
            reverse("calculator:public-panels-list"),
            HTTP_ACCEPT_LANGUAGE="ar",
        )
        panels = {p["model_name"]: p for p in panel_resp.data["results"]}
        assert panels["AE-550M"]["name_ar"] == ""
        assert panels["AE-550M"]["localized_name"] == "Monocrystalline 550W Panel"


@pytest.mark.django_db
class TestAdminCatalogTranslationAPI:
    def test_admin_can_create_edit_and_clear_arabic_without_fabrication(self, api_client, admin_user):
        api_client.force_authenticate(user=admin_user)

        # Create category with Arabic name
        cat_url = reverse("calculator:admin-categories-list-create")
        cat_resp = api_client.post(
            cat_url,
            {
                "name": "تهویه",
                "name_en": "Ventilation",
                "name_ar": "التهوية",
                "slug": "ventilation-19-7",
            },
            format="json",
        )
        assert cat_resp.status_code == status.HTTP_201_CREATED
        assert cat_resp.data["name_ar"] == "التهوية"

        # Create panel with empty/null Arabic name -> saved as "", never fabricated
        panel_list_url = reverse("calculator:admin-panels-list-create")
        panel_resp = api_client.post(
            panel_list_url,
            {
                "name": "پنل تست ۶۰۰ وات",
                "name_en": "Test 600W Panel",
                "name_ar": None,
                "model_name": "AE-600M",
                "brand": "AbarEnergy",
                "rated_power_w": "600.00",
            },
            format="json",
        )
        assert panel_resp.status_code == status.HTTP_201_CREATED
        assert panel_resp.data["name_en"] == "Test 600W Panel"
        assert panel_resp.data["name_ar"] == ""

        # Update panel with Arabic name and then clear it
        panel_detail_url = reverse("calculator:admin-panel-detail", kwargs={"pk": panel_resp.data["id"]})
        patch_resp = api_client.patch(
            panel_detail_url,
            {"name_ar": "لوح اختبار 600 واط"},
            format="json",
        )
        assert patch_resp.status_code == status.HTTP_200_OK
        assert patch_resp.data["name_ar"] == "لوح اختبار 600 واط"

        clear_resp = api_client.patch(
            panel_detail_url,
            {"name_ar": "   "},
            format="json",
        )
        assert clear_resp.status_code == status.HTTP_200_OK
        assert clear_resp.data["name_ar"] == ""
