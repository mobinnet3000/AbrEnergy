from decouple import config, Csv
from django.core.exceptions import ImproperlyConfigured
from pathlib import Path
import os
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Phase 12.13 — the clearly-labelled insecure default used for local dev only.
# `production.py` refuses to boot while it is still in effect.
DEFAULT_INSECURE_SECRET = "insecure-dev-key-change-in-production"

SECRET_KEY = config("SECRET_KEY", default=DEFAULT_INSECURE_SECRET)


def assert_production_secret(secret_key):
    """Fail fast when production would run with the insecure dev secret."""
    if not secret_key or secret_key == DEFAULT_INSECURE_SECRET:
        raise ImproperlyConfigured(
            "SECRET_KEY is missing or still the insecure development default. "
            "Set a strong, unique SECRET_KEY in the production environment."
        )


DEBUG = config("DEBUG", default=False, cast=bool)

# ALLOWED_HOSTS = config("ALLOWED_HOSTS", default="localhost,127.0.0.1", cast=Csv())
ALLOWED_HOSTS = config("ALLOWED_HOSTS", default="p8110pz2-8000.use2.devtunnels.ms,localhost,127.0.0.1", cast=Csv())

INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third party
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "drf_spectacular",
    "drf_spectacular_sidecar",
    "django_filters",
    "corsheaders",
    "versatileimagefield",
    # Apps
    "apps.users",
    "apps.core",
    "apps.media_manager",
    "apps.articles",
    "apps.services",
    "apps.projects",
    "apps.calculator",
    "apps.contacts",
    "apps.gallery",
    "apps.notifications",
    "apps.products",
    "apps.homepage",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.core.middleware.ActivityLogMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Database: PostgreSQL when DB_ENGINE=postgresql (or DB_HOST set),
# explicit SQLite only when DB_ENGINE=sqlite. No silent fallback.
_DB_ENGINE = config("DB_ENGINE", default="postgresql")
if _DB_ENGINE == "sqlite":
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": config("DB_NAME", default=str(BASE_DIR / "db.sqlite3")),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": config("DB_NAME", default="abrenv_db"),
            "USER": config("DB_USER", default="postgres"),
            "PASSWORD": config("DB_PASSWORD", default="postgres"),
            "HOST": config("DB_HOST", default="localhost"),
            "PORT": config("DB_PORT", default="5432"),
            "ATOMIC_REQUESTS": True,
            "CONN_MAX_AGE": 60,
            "OPTIONS": {
                "connect_timeout": 10,
            },
        }
    }

AUTH_USER_MODEL = "users.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "fa-ir"
TIME_ZONE = "Asia/Tehran"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [BASE_DIR / "static"]

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# REST Framework
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "apps.users.authentication.CookieJWTAuthentication",
    ),
    # Phase 12.14 — the deployment reaches Django through exactly one trusted
    # reverse proxy (nginx, docker-compose.prod.yml). Without this, DRF's
    # SimpleRateThrottle either keys anonymous requests on the proxy IP (all
    # users share one 100/hour bucket) or trusts a client-supplied
    # X-Forwarded-For prefix outright. `NUM_PROXIES=1` makes it read the
    # client IP that nginx appended. Override per topology.
    "NUM_PROXIES": config("NUM_PROXIES", default=1, cast=int),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.StandardPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "100/hour",
        "user": "1000/hour",
        "auth_anon": "10/minute",
        "auth_user": "30/minute",
        "inquiry_anon": "5/minute",
        "card_public_anon": "60/minute",
        "card_public_user": "60/minute",
        "card_action_anon": "15/minute",
        "card_action_user": "15/minute",
        "card_read_anon": "60/minute",
        "card_read_user": "60/minute",
        "analytics_export": "10/minute",
    },
    "EXCEPTION_HANDLER": "apps.core.exceptions.custom_exception_handler",
    "DATETIME_FORMAT": "%Y-%m-%d %H:%M:%S",
    "DATE_FORMAT": "%Y-%m-%d",
}

# JWT
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=config("JWT_ACCESS_TOKEN_LIFETIME_MINUTES", default=15, cast=int)),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=config("JWT_REFRESH_TOKEN_LIFETIME_DAYS", default=7, cast=int)),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
    "AUTH_TOKEN_CLASSES": ("rest_framework_simplejwt.tokens.AccessToken",),
    "TOKEN_OBTAIN_SERIALIZER": "apps.users.api.v1.serializers.auth.CustomTokenObtainPairSerializer",
}

# Spectacular (Swagger)
SPECTACULAR_SETTINGS = {
    "TITLE": "AbarEnergy API",
    "DESCRIPTION": "Professional Solar Energy Company API",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "REDOC_DIST": "SIDECAR",
}

# CORS: environment-driven. Comma-separated origins.
CORS_ALLOWED_ORIGINS = config(
    "CORS_ALLOWED_ORIGINS",
    # default="http://localhost:3000,http://localhost:3001",
    default="https://p8110pz2-3000.use2.devtunnels.ms",
    cast=Csv(),
)
from corsheaders.defaults import default_headers

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    *default_headers,
]
CORS_EXPOSE_HEADERS = ["Content-Type"]

# CSRF
CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_HTTPONLY = True
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_DOMAIN = config("CSRF_COOKIE_DOMAIN", default=None)
CSRF_TRUSTED_ORIGINS = config(
    "CSRF_TRUSTED_ORIGINS",
    # default="http://localhost:3000,http://localhost:3001",
    default="https://p8110pz2-3000.use2.devtunnels.ms,https://p8110pz2-8000.use2.devtunnels.ms",
    cast=Csv(),
)
# Sessions & Auth Cookies
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_DOMAIN = config("SESSION_COOKIE_DOMAIN", default=None)
AUTH_COOKIE_DOMAIN = config("AUTH_COOKIE_DOMAIN", default=None)
ANON_SESSION_TTL_DAYS = config("ANON_SESSION_TTL_DAYS", default=30, cast=int)

# Security Headers
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"

# Redis
REDIS_URL = config("REDIS_URL", default="redis://localhost:6379/0")

# Celery
CELERY_BROKER_URL = config("CELERY_BROKER_URL", default="redis://localhost:6379/1")
CELERY_RESULT_BACKEND = config("CELERY_RESULT_BACKEND", default="redis://localhost:6379/2")
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "Asia/Tehran"
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_TIME_LIMIT = 30 * 60

# VersatileImageField
VERSATILEIMAGEFIELD_SETTINGS = {
    "create_images_on_demand": True,
    "image_key_post_processor": None,
    "jpeg_resize_quality": 85,
    "sized_directory_name": "__sized__",
    "filtered_directory_name": "__filtered__",
}

# Site Settings
# SITE_URL = config("SITE_URL", default="http://localhost:8000")
SITE_URL = config("SITE_URL", default="https://p8110pz2-8000.use2.devtunnels.ms")
SITE_NAME = config("SITE_NAME", default="AbarEnergy")

# Pagination defaults
STANDARD_PAGE_SIZE = 20
LARGE_PAGE_SIZE = 50
