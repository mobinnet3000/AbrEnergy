import pytest
from django.test import TestCase
from rest_framework.test import APIClient

from apps.users.models import User


@pytest.mark.django_db
class TypographySettingsAPITest(TestCase):
    def setUp(self):
        self.anonymous = APIClient()
        self.super_admin = APIClient()
        self.super_admin.force_authenticate(
            user=User.objects.create_user(
                email="typo-superadmin@example.com", password="p", role="super_admin"
            )
        )
        self.content_manager = APIClient()
        self.content_manager.force_authenticate(
            user=User.objects.create_user(
                email="typo-editor@example.com", password="p", role="content_manager"
            )
        )

    def test_default_typography_settings_returned(self):
        res = self.super_admin.get("/api/v1/admin/site-config/")
        assert res.status_code == 200
        typo = res.data["typography_settings"]
        assert typo["global"]["heading_font"] == "estedad"
        assert typo["global"]["body_font"] == "vazirmatn"
        assert typo["global"]["latin_font"] == "inter"
        assert typo["global"]["arabic_font"] == "noto-sans-arabic"

    def test_non_superadmin_cannot_modify_typography_settings(self):
        payload = {
            "typography_settings": {
                "global": {"heading_font": "vazirmatn"},
                "sections": {},
            }
        }
        anon_res = self.anonymous.patch("/api/v1/admin/site-config/", payload, format="json")
        assert anon_res.status_code in (401, 403)

        cm_res = self.content_manager.patch("/api/v1/admin/site-config/", payload, format="json")
        assert cm_res.status_code == 403

    def test_superadmin_can_update_typography_and_public_reflects_it(self):
        payload = {
            "typography_settings": {
                "global": {
                    "heading_font": "estedad",
                    "body_font": "vazirmatn",
                    "latin_font": "inter",
                    "arabic_font": "noto-sans-arabic",
                    "heading_weight": "800",
                    "body_weight": "400",
                    "base_size_px": 17,
                    "line_height": 1.8,
                },
                "sections": {
                    "hero": {
                        "inherit": False,
                        "font_family": "estedad",
                        "weight": "800",
                        "size_scale": 1.15,
                        "line_height": 1.4,
                    },
                    "articles": {
                        "inherit": False,
                        "font_family": "vazirmatn",
                        "line_height": 1.9,
                    },
                },
            }
        }
        res = self.super_admin.patch("/api/v1/admin/site-config/", payload, format="json")
        assert res.status_code == 200
        assert res.data["typography_settings"]["global"]["base_size_px"] == 17
        assert res.data["typography_settings"]["sections"]["hero"]["weight"] == "800"

        pub = self.anonymous.get("/api/v1/site-config/")
        assert pub.status_code == 200
        assert pub.data["typography_settings"]["global"]["heading_weight"] == "800"
        assert pub.data["typography_settings"]["sections"]["articles"]["line_height"] == 1.9

    def test_invalid_typography_payload_rejected(self):
        bad_font = {
            "typography_settings": {
                "global": {"heading_font": "comic-sans-injected; } body { display:none"},
                "sections": {},
            }
        }
        res = self.super_admin.patch("/api/v1/admin/site-config/", bad_font, format="json")
        assert res.status_code == 400

        bad_section = {
            "typography_settings": {
                "global": {"heading_font": "estedad"},
                "sections": {"unknown_section": {"inherit": False}},
            }
        }
        res2 = self.super_admin.patch("/api/v1/admin/site-config/", bad_section, format="json")
        assert res2.status_code == 400
