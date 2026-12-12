from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.core"
    verbose_name = "Core"

    def ready(self):
        from apps.core.cache_utils import register_public_cache_invalidation
        register_public_cache_invalidation()
