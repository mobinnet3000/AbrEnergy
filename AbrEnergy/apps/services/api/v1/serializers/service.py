from rest_framework import serializers
from apps.services.models import Service, ServiceCategory, ServiceTranslation
from apps.services.translation_models import ServiceCategoryTranslation


def _service_lang(context):
    return (context or {}).get("language", "fa")


class ServiceCategorySerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()
    translations = serializers.SerializerMethodField()

    class Meta:
        model = ServiceCategory
        fields = [
            "id", "title", "slug", "description", "icon", "order", "is_active",
            "meta_title", "meta_description", "translation_language", "is_fallback", "translations",
        ]

    def _t(self, obj):
        lang = _service_lang(self.context)
        return obj.get_translation(lang) or obj.get_translation("fa")

    def get_title(self, obj):
        t = self._t(obj)
        return t.title if t else obj.title

    def get_slug(self, obj):
        t = self._t(obj)
        return t.slug if t and t.slug else obj.slug

    def get_description(self, obj):
        t = self._t(obj)
        return t.description if t else obj.description

    def get_meta_title(self, obj):
        t = self._t(obj)
        return (t.meta_title if t and t.meta_title else getattr(obj, "meta_title", "")) or ""

    def get_meta_description(self, obj):
        t = self._t(obj)
        return (t.meta_description if t and t.meta_description else getattr(obj, "meta_description", "")) or ""

    def get_translation_language(self, obj):
        lang = _service_lang(self.context)
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = _service_lang(self.context)
        return obj.get_translation(lang) is None

    def get_translations(self, obj):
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


class ServiceCategoryWriteSerializer(serializers.ModelSerializer):
    translations = serializers.DictField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = ServiceCategory
        fields = [
            "id", "translations", "title", "slug", "description", "icon",
            "order", "is_active", "meta_title", "meta_description",
        ]
        extra_kwargs = {
            "title": {"required": False, "allow_blank": True},
            "slug": {"required": False, "allow_blank": True},
        }

    def create(self, validated_data):
        translations = validated_data.pop("translations", {})
        fa_trans = translations.get("fa", {})
        if not validated_data.get("title") and fa_trans.get("title"):
            validated_data["title"] = fa_trans["title"]
        if not validated_data.get("slug") and fa_trans.get("slug"):
            validated_data["slug"] = fa_trans["slug"]
        if not validated_data.get("description") and fa_trans.get("description"):
            validated_data["description"] = fa_trans["description"]
        cat = ServiceCategory.objects.create(**validated_data)
        for lang_code, fields in translations.items():
            ServiceCategoryTranslation.objects.create(category=cat, language=lang_code, **fields)
        return cat

    def update(self, instance, validated_data):
        translations = validated_data.pop("translations", {})
        fa_trans = translations.get("fa", {})
        if fa_trans.get("title") and not validated_data.get("title"):
            validated_data["title"] = fa_trans["title"]
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        for lang_code, fields in translations.items():
            ServiceCategoryTranslation.objects.update_or_create(category=instance, language=lang_code, defaults=fields)
        return instance


class ServiceListSerializer(serializers.ModelSerializer):
    category_title = serializers.CharField(source="category.title", read_only=True, default="")
    image_url = serializers.SerializerMethodField()
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()

    class Meta:
        model = Service
        fields = [
            "id", "title", "slug", "short_description", "image_url",
            "icon", "category", "category_title", "features",
            "order", "is_featured", "status",
            "translation_language", "is_fallback",
            "created_at",
        ]

    def _t(self, obj):
        lang = _service_lang(self.context)
        return obj.get_translation(lang) or obj.get_translation("fa")

    def get_image_url(self, obj):
        if obj.image:
            try:
                return obj.image.file.url
            except Exception:
                pass
        return ""

    def get_title(self, obj):
        t = self._t(obj)
        return t.title if t else ""

    def get_slug(self, obj):
        t = self._t(obj)
        return t.slug if t and t.slug else ""

    def get_short_description(self, obj):
        t = self._t(obj)
        return t.short_description if t else ""

    def get_translation_language(self, obj):
        lang = _service_lang(self.context)
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = _service_lang(self.context)
        return obj.get_translation(lang) is None


class ServiceDetailSerializer(serializers.ModelSerializer):
    category = ServiceCategorySerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()
    translations = serializers.SerializerMethodField()

    class Meta:
        model = Service
        fields = [
            "id", "title", "slug", "short_description", "description",
            "translations", "image", "image_url", "icon", "category", "features",
            "order", "is_featured", "status",
            "meta_title", "meta_description",
            "translation_language", "is_fallback",
            "created_at", "updated_at",
        ]

    def _t(self, obj):
        lang = _service_lang(self.context)
        return obj.get_translation(lang) or obj.get_translation("fa")

    def get_image_url(self, obj):
        if obj.image:
            try:
                return obj.image.file.url
            except Exception:
                pass
        return ""

    def get_title(self, obj):
        t = self._t(obj)
        return t.title if t else ""

    def get_slug(self, obj):
        t = self._t(obj)
        return t.slug if t and t.slug else ""

    def get_short_description(self, obj):
        t = self._t(obj)
        return t.short_description if t else ""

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
        lang = _service_lang(self.context)
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = _service_lang(self.context)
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
                "short_description": t.short_description,
                "description": t.description,
                "meta_title": t.meta_title,
                "meta_description": t.meta_description,
            }
            for t in obj.translations.all()
        }


class ServiceWriteSerializer(serializers.ModelSerializer):
    translations = serializers.DictField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = Service
        fields = [
            "id", "translations", "image", "icon", "category", "features",
            "order", "is_featured", "status",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        translations_data = validated_data.pop("translations", {})
        service = Service.objects.create(**validated_data)
        for lang_code, fields in translations_data.items():
            ServiceTranslation.objects.create(service=service, language=lang_code, **fields)
        return service

    def update(self, instance, validated_data):
        translations_data = validated_data.pop("translations", {})
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        for lang_code, fields in translations_data.items():
            ServiceTranslation.objects.update_or_create(
                service=instance, language=lang_code, defaults=fields,
            )
        return instance
