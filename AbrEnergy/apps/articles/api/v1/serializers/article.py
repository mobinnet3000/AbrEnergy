from rest_framework import serializers
from apps.articles.models import Article, Category, Tag, ArticleImage, ArticleTranslation
from apps.articles.translation_models import CategoryTranslation
from apps.media_manager.api.v1.serializers.media import MediaFileListSerializer


class TagSerializer(serializers.ModelSerializer):
    articles_count = serializers.SerializerMethodField()

    class Meta:
        model = Tag
        fields = ["id", "title", "slug", "articles_count"]
        extra_kwargs = {
            "slug": {"required": False, "allow_blank": True},
        }

    def get_articles_count(self, obj):
        if hasattr(obj, "_articles_count"):
            return obj._articles_count
        return obj.articles.count()


def _article_lang(context):
    return (context or {}).get("language", "fa")


class CategoryTreeSerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id", "title", "slug", "description", "image", "parent", "children",
            "is_active", "translation_language", "is_fallback",
        ]

    def _t(self, obj):
        lang = _article_lang(self.context)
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

    def get_translation_language(self, obj):
        lang = _article_lang(self.context)
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = _article_lang(self.context)
        return obj.get_translation(lang) is None

    def get_children(self, obj):
        children = obj.children.filter(is_active=True)
        return CategoryTreeSerializer(children, many=True, context=self.context).data if children else []


class CategorySerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()
    translations = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id", "title", "slug", "parent", "description", "image",
            "meta_title", "meta_description", "is_active", "created_at",
            "translation_language", "is_fallback", "translations",
        ]

    def _t(self, obj):
        lang = _article_lang(self.context)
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
        lang = _article_lang(self.context)
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = _article_lang(self.context)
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


class CategoryWriteSerializer(serializers.ModelSerializer):
    translations = serializers.DictField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = Category
        fields = [
            "id", "translations", "title", "slug", "parent", "description",
            "image", "meta_title", "meta_description", "is_active",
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
        cat = Category.objects.create(**validated_data)
        for lang_code, fields in translations.items():
            CategoryTranslation.objects.create(category=cat, language=lang_code, **fields)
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
            CategoryTranslation.objects.update_or_create(category=instance, language=lang_code, defaults=fields)
        return instance


class ArticleImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ArticleImage
        fields = ["id", "media_file", "alt_text", "order"]


class ArticleListSerializer(serializers.ModelSerializer):
    category_title = serializers.CharField(source="category.title", read_only=True, default="")
    author_name = serializers.CharField(source="author.full_name", read_only=True, default="")
    tags = TagSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = [
            "id", "title", "slug", "short_description", "cover_image_url",
            "category", "category_title", "author_name", "tags",
            "status", "publish_date", "view_count", "is_featured",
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

    def get_short_description(self, obj):
        t = self._t(obj)
        return t.short_description if t else ""

    def get_translation_language(self, obj):
        lang = self.context.get("language", "fa")
        t = obj.get_translation(lang)
        return t.language if t else "fa"

    def get_is_fallback(self, obj):
        lang = self.context.get("language", "fa")
        return obj.get_translation(lang) is None

    def get_cover_image_url(self, obj):
        if obj.cover_image:
            try:
                return obj.cover_image.file.url
            except Exception:
                pass
        return ""


class ArticleDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    author_name = serializers.CharField(source="author.full_name", read_only=True, default="")
    tags = TagSerializer(many=True, read_only=True)
    images = ArticleImageSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()
    title = serializers.SerializerMethodField()
    slug = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()
    content = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    translation_language = serializers.SerializerMethodField()
    is_fallback = serializers.SerializerMethodField()
    translations = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = [
            "id", "title", "slug", "short_description", "content",
            "translations", "cover_image", "cover_image_url", "category",
            "author_name", "tags", "images",
            "status", "publish_date", "view_count", "is_featured",
            "meta_title", "meta_description",
            "translation_language", "is_fallback",
            "created_at", "updated_at",
        ]

    def _t(self, obj):
        lang = self.context.get("language", "fa")
        return obj.get_translation(lang) or obj.get_translation("fa")

    def get_cover_image_url(self, obj):
        if obj.cover_image:
            try:
                return obj.cover_image.file.url
            except Exception:
                pass
        return ""

    def get_title(self, obj):
        t = self._t(obj)
        return t.title if t else str(obj.id)

    def get_slug(self, obj):
        t = self._t(obj)
        return t.slug if t and t.slug else ""

    def get_short_description(self, obj):
        t = self._t(obj)
        return t.short_description if t else ""

    def get_content(self, obj):
        t = self._t(obj)
        return t.content if t else ""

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
        """Expose every stored locale only to authenticated requests.

        Public detail responses keep their existing language-specific shape;
        the edit screens need all translations to avoid replacing non-active
        locales with blanks when they save.
        """
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if request is None or not getattr(user, "is_authenticated", False):
            return {}
        return {
            t.language: {
                "title": t.title,
                "slug": t.slug,
                "short_description": t.short_description,
                "content": t.content,
                "meta_title": t.meta_title,
                "meta_description": t.meta_description,
            }
            for t in obj.translations.all()
        }


class ArticleWriteSerializer(serializers.ModelSerializer):
    tags = serializers.ListField(child=serializers.CharField(), required=False, write_only=True)
    translations = serializers.DictField(child=serializers.DictField(), required=False, write_only=True)

    class Meta:
        model = Article
        fields = [
            "id", "translations", "cover_image", "category", "tags",
            "status", "publish_date", "is_featured",
        ]
        read_only_fields = ["id"]

    def create(self, validated_data):
        translations_data = validated_data.pop("translations", {})
        tag_names = validated_data.pop("tags", [])
        article = Article.objects.create(**validated_data)
        for lang_code, fields in translations_data.items():
            ArticleTranslation.objects.create(article=article, language=lang_code, **fields)
        for tag_name in tag_names:
            tag, _ = Tag.objects.get_or_create(title=tag_name)
            article.tags.add(tag)
        return article

    def update(self, instance, validated_data):
        translations_data = validated_data.pop("translations", {})
        tag_names = validated_data.pop("tags", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        for lang_code, fields in translations_data.items():
            ArticleTranslation.objects.update_or_create(
                article=instance, language=lang_code, defaults=fields,
            )
        if tag_names is not None:
            instance.tags.clear()
            for tag_name in tag_names:
                tag, _ = Tag.objects.get_or_create(title=tag_name)
                instance.tags.add(tag)
        return instance
