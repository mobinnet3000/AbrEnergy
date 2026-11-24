from rest_framework import generics, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from apps.core.mixins import TranslatedSlugDetailMixin
from apps.services.models import Service, ServiceCategory
from apps.services.api.v1.serializers.service import (
    ServiceListSerializer,
    ServiceDetailSerializer,
    ServiceWriteSerializer,
    ServiceCategorySerializer,
    ServiceCategoryWriteSerializer,
)
from apps.users.api.v1.permissions import IsAdminUser, IsContentManager


class ServiceListView(generics.ListCreateAPIView):
    def get_serializer_class(self):
        if self.request.method == "GET":
            return ServiceListSerializer
        return ServiceWriteSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = self.request.query_params.get("lang", self.request.META.get("HTTP_ACCEPT_LANGUAGE", "fa"))
        return context

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsContentManager()]

    def get_queryset(self):
        qs = Service.objects.select_related("category", "image").prefetch_related("translations").all()
        if self.request.method == "GET" and not IsContentManager().has_permission(self.request, self):
            qs = qs.filter(status="active")
        return qs

    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["category", "status", "is_featured"]
    search_fields = ["translations__title", "translations__short_description"]
    ordering_fields = ["order", "created_at"]

    def filter_queryset(self, queryset):
        qs = super().filter_queryset(queryset)
        return qs.distinct()


class ServiceDetailView(TranslatedSlugDetailMixin, generics.RetrieveUpdateDestroyAPIView):
    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return ServiceWriteSerializer
        return ServiceDetailSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = self.request.query_params.get("lang", self.request.META.get("HTTP_ACCEPT_LANGUAGE", "fa"))
        return context

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsContentManager()]

    lookup_field = "slug"

    def get_queryset(self):
        qs = Service.objects.select_related("category", "image").prefetch_related("translations").all()
        if self.request.method == "GET" and not IsContentManager().has_permission(self.request, self):
            qs = qs.filter(status="active")
        return qs


class ServiceCategoryListView(generics.ListCreateAPIView):
    def get_serializer_class(self):
        if self.request.method == "POST":
            return ServiceCategoryWriteSerializer
        return ServiceCategorySerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = self.request.query_params.get("lang", self.request.META.get("HTTP_ACCEPT_LANGUAGE", "fa"))
        return context

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsContentManager()]

    queryset = ServiceCategory.objects.all().prefetch_related("translations")


class ServiceCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return ServiceCategoryWriteSerializer
        return ServiceCategorySerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = self.request.query_params.get("lang", self.request.META.get("HTTP_ACCEPT_LANGUAGE", "fa"))
        return context

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsContentManager()]

    queryset = ServiceCategory.objects.all().prefetch_related("translations")
    lookup_field = "pk"
