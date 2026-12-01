from django.urls import path
from apps.calculator.api.v1.views import analytics

app_name = "admin-analytics"

urlpatterns = [
    path("overview/", analytics.analytics_overview, name="analytics-overview"),
    path("trends/", analytics.analytics_trends, name="analytics-trends"),
    path("appliances/", analytics.analytics_appliances, name="analytics-appliances"),
    path("geography/", analytics.analytics_geography, name="analytics-geography"),
    path("capacity/", analytics.analytics_capacity, name="analytics-capacity"),
    path("calculations/", analytics.AdminAnalyticsCalculationsView.as_view(), name="analytics-calculations"),
    path("export/", analytics.analytics_export_excel, name="analytics-export"),
    path("filters/", analytics.analytics_filters, name="analytics-filters"),
]
