import uuid
import pytest
from django.db import connection
from django.test import TestCase

from apps.core.models import SiteSettings


@pytest.mark.django_db
class Migration0005CompatibilityTest(TestCase):
    def test_old_backend_insert_update_select_succeed_with_db_default(self):
        """Simulate pre-0005 Backend SQL omitting typography_settings on migrated PostgreSQL schema."""
        SiteSettings.objects.all().delete()
        pk_uuid = str(uuid.UUID(int=1))
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO core_sitesettings (
                    id, company_name, company_name_en, company_name_ar,
                    phone_number, phone_number_2, email,
                    address, address_en, address_ar,
                    city, city_en, city_ar,
                    province, province_en, province_ar,
                    postal_code, map_url,
                    instagram, telegram, linkedin, whatsapp, youtube,
                    hero_title, hero_subtitle, about_us, about_us_en,
                    default_meta_title, default_meta_description, default_keywords,
                    site_url, footer_text, maintenance_mode, updated_at
                ) VALUES (
                    %s, 'ابر انرژی', 'AbarEnergy', 'أبر إنيرجي',
                    '', '', '',
                    '', '', '',
                    '', '', '',
                    '', '', '',
                    '', '',
                    '', '', '', '', '',
                    '', '', '', '',
                    '', '', '',
                    'https://abarenergy.com', '', FALSE, CURRENT_TIMESTAMP
                )
                """,
                [pk_uuid],
            )
            cursor.execute(
                "UPDATE core_sitesettings SET company_name = %s WHERE id = %s",
                ["ابر انرژی تست", pk_uuid],
            )
            cursor.execute("SELECT company_name FROM core_sitesettings WHERE id = %s", [pk_uuid])
            row = cursor.fetchone()
        assert row == ("ابر انرژی تست",)

        loaded = SiteSettings.load()
        assert loaded.typography_settings == {}

    def test_new_backend_singleton_load_and_update(self):
        obj = SiteSettings.load()
        assert str(obj.pk) == "00000000-0000-0000-0000-000000000001" or obj.pk == 1
        obj.typography_settings = {"global": {"heading_font": "estedad"}, "sections": {}}
        obj.save()
        refreshed = SiteSettings.load()
        assert refreshed.typography_settings["global"]["heading_font"] == "estedad"
