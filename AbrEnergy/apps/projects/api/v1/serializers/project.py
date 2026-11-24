from rest_framework import serializers
from apps.projects.models import Project, ProjectImage, ProjectTranslation


class ProjectImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProjectImage
        fields = ["id", "image_url", "is_cover", "alt_text", "order"]

    def get_image_url(self, obj):
        if obj.media_file:
            try:
                return obj.media_file.file.url
            except Exception:
                pass
        return ""


class ProjectListSerializer(serializers.ModelSerializer):
    cover_image = serializers.SerializerMethodField()
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "title", "slug", "location", "capacity",
            "project_type", "status", "is_featured",
            "completion_percentage", "cover_image",
            "translation_language", "is_fallback",
            "created_at",
        ]

    def _t(self, obj):
        lang = self.context.get("language", "fa")
        return obj.get_translation(lang) or obj.get_translation("fa")

    def get_cover_image(self, obj):
        images = list(obj.images.all())
        cover = next((i for i in images if i.is_cover and i.media_file_id), None)
        first = cover or next((i for i in images if i.media_file_id), None)
        if first is not None:
            try:
                return first.media_file.file.url
            except Exception:
                pass
        return ""

    def get_title(self, obj):
        t = self._t(obj)
        return t.title if t else str(obj.id)

    def get_slug(self, obj):
        t = self._t(obj)
        return t.slug if t and t.slug else ""

    def get_translation_language(self, obj):
        lang = self.context.get("language", "fa")
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = self.context.get("language", "fa")
        return obj.get_translation(lang) is None


class ProjectDetailSerializer(serializers.ModelSerializer):
    images = ProjectImageSerializer(many=True, read_only=True)
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()
    translations = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "title", "slug", "description", "translations", "location",
            "capacity", "project_type", "service_category",
            "start_date", "end_date", "status", "is_featured",
            "completion_percentage", "images",
            "meta_title", "meta_description",
            "translation_language", "is_fallback",
            "created_at", "updated_at",
        ]

    def _t(self, obj):
        lang = self.context.get("language", "fa")
        return obj.get_translation(lang) or obj.get_translation("fa")

    def get_title(self, obj):
        t = self._t(obj)
        return t.title if t else str(obj.id)

    def get_slug(self, obj):
        t = self._t(obj)
        return t.slug if t and t.slug else ""

    def get_description(self, obj):
        t = self._t(obj)
        return t.description if t else ""

    def get_meta_title(self, obj):
        t = self._t(obj)
        return t.meta_title if t else ""

    def get_meta_description(self, obj):
        t = self._t(obj)
        return t.meta_description if t else ""

    def get_translation_language(self, obj):
        lang = self.context.get("language", "fa")
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = self.context.get("language", "fa")
        return obj.get_translation(lang) is None

    def get_translations(self, obj):
        """Expose every stored locale only to authenticated requests."""
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if request is None or not getattr(user, "is_authenticated", False):
            return {}
        return {
            t.language: {
                "title": t.title,
                "slug": t.slug,
                "description": t.description,
                "meta_title": t.meta_title,
                "meta_description": t.meta_description,
            }
            for t in obj.translations.all()
        }


class ProjectWriteSerializer(serializers.ModelSerializer):
    translations = serializers.DictField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = Project
        fields = [
            "id", "translations", "location", "capacity",
            "project_type", "service_category",
            "start_date", "end_date", "status", "is_featured",
            "completion_percentage",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        translations_data = validated_data.pop("translations", {})
        project = Project.objects.create(**validated_data)
        for lang_code, fields in translations_data.items():
            ProjectTranslation.objects.create(project=project, language=lang_code, **fields)
        return project

    def update(self, instance, validated_data):
        translations_data = validated_data.pop("translations", {})
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        for lang_code, fields in translations_data.items():
            ProjectTranslation.objects.update_or_create(
                project=instance, language=lang_code, defaults=fields,
            )
        return instance
