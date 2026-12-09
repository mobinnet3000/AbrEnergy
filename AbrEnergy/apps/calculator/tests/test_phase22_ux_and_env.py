from decimal import Decimal
import uuid
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.calculator.environmental import (
    DOCUMENTED_GRID_FACTOR_CONFIG,
    DOCUMENTED_TREE_FACTOR_CONFIG,
    get_documented_environmental_impact,
)
from apps.calculator.gamification import handle_level_up_notification
from apps.calculator.models import CalculationHistory
from apps.notifications.models import Notification
from apps.users.models import User


@pytest.mark.django_db
class TestPhase22DocumentedEnvironmentalImpact:
    def test_documented_factors_and_calculation(self):
        assert DOCUMENTED_GRID_FACTOR_CONFIG["value_kg_co2e_per_kwh"] == Decimal("0.65953")
        assert DOCUMENTED_GRID_FACTOR_CONFIG["reference_year"] == 2025
        assert DOCUMENTED_TREE_FACTOR_CONFIG["value_metric_tons_per_tree_year"] == Decimal("0.060")

        # 10 kWh/day * 365 = 3650 kWh/yr
        # 3650 * 0.65953 = 2407.2845 -> 2407.28 kg CO2e/yr (2.407 tonnes)
        # 2407.28 / 60 = 40.12 -> 40.1 urban trees/yr
        impact = get_documented_environmental_impact(Decimal("10.0"))
        assert impact["available"] is True
        assert impact["annual_displaced_kwh"] == 3650.0
        assert impact["annual_co2_avoided_kg"] == 2407.28
        assert impact["annual_co2_avoided_tonnes"] == 2.407
        assert impact["urban_tree_equivalent_annual"] == 40.1
        assert impact["grid_factor"]["value"] == 0.65953
        assert impact["grid_factor"]["reference_year"] == 2025
        assert impact["tree_factor"]["value_metric_tons"] == 0.06

    def test_invalid_or_missing_consumption_returns_unavailable(self):
        assert get_documented_environmental_impact(None)["available"] is False
        assert get_documented_environmental_impact(Decimal("0"))["available"] is False
        assert get_documented_environmental_impact(Decimal("-5"))["available"] is False


@pytest.mark.django_db
class TestPhase22HistoryDetailAndLevelUpNotification:
    def test_history_detail_ownership_isolation(self):
        user_a = User.objects.create_user(email="p22_a@test.com", password="Password123!", full_name="User A")
        user_b = User.objects.create_user(email="p22_b@test.com", password="Password123!", full_name="User B")

        hist = CalculationHistory.objects.create(
            user=user_a,
            city="Tehran",
            daily_consumption=Decimal("5.00"),
            irradiation=Decimal("5.00"),
            battery_type="lithium",
            system_type="off_grid",
            panel_capacity=Decimal("1.32"),
            panel_count=3,
            battery_capacity=Decimal("130.21"),
            autonomy_days=Decimal("1.00"),
            calculation_details={"energy": {"total_energy_kwh": 5.0, "total_energy_wh": 5000}},
        )

        client = APIClient()
        url = reverse("calculator:calculation-history-detail", kwargs={"pk": hist.id})

        # Unauthenticated cannot access user_a's record
        assert client.get(url).status_code == status.HTTP_404_NOT_FOUND

        # User B cannot access user_a's record
        client.force_authenticate(user=user_b)
        assert client.get(url).status_code == status.HTTP_404_NOT_FOUND

        # User A can access their own record with environmental_impact
        client.force_authenticate(user=user_a)
        res = client.get(url)
        assert res.status_code == status.HTTP_200_OK
        assert res.data["id"] == str(hist.id)
        assert res.data["environmental_impact"]["available"] is True

        # Nonexistent UUID returns 404
        missing_url = reverse("calculator:calculation-history-detail", kwargs={"pk": uuid.uuid4()})
        assert client.get(missing_url).status_code == status.HTTP_404_NOT_FOUND

    def test_level_up_notification_is_deduplicated(self):
        user = User.objects.create_user(email="p22_lvl@test.com", password="Password123!", full_name="Lvl User")

        res1 = handle_level_up_notification(
            user=user,
            previous_level=1,
            progress_summary={"level": 2, "level_key": "energy_planner"},
        )
        assert res1["leveled_up"] is True
        assert res1["new_level"] == 2
        assert Notification.objects.filter(recipient=user, link="/dashboard?level=2").count() == 1

        # Calling again for same level must not create duplicate notification
        handle_level_up_notification(
            user=user,
            previous_level=1,
            progress_summary={"level": 2, "level_key": "energy_planner"},
        )
        assert Notification.objects.filter(recipient=user, link="/dashboard?level=2").count() == 1
