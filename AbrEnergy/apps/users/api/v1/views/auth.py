from django.conf import settings
from django.db import transaction
from django.middleware.csrf import get_token, rotate_token
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import generics, permissions, status, serializers as drf_serializers
from rest_framework.decorators import api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.utils import extend_schema
from apps.users.authentication import (
    ACCESS_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    enforce_csrf,
    is_token_version_valid,
    revoke_all_user_tokens,
)
from apps.users.models import User
from apps.users.choices import UserRole
from apps.users.api.v1.serializers.auth import (
    CustomTokenObtainPairSerializer,
    RegisterSerializer,
    ChangePasswordSerializer,
)
from apps.users.api.v1.serializers.user import (
    UserSerializer,
    UserListSerializer,
    AdminUserUpdateSerializer,
    UserCreateSerializer,
)
from apps.users.api.v1.permissions import IsSuperAdmin
from apps.core.services import log_activity
from apps.core.throttles import AuthAnonRateThrottle, AuthUserRateThrottle


def check_last_super_admin_violation(target_user, new_role=None, new_is_active=None, is_deletion=False):
    """
    Enforces that the final active super-admin cannot be deleted, deactivated, or demoted.
    Must be called inside transaction.atomic() to ensure concurrency safety.
    """
    if target_user.role != UserRole.SUPER_ADMIN or not target_user.is_active:
        return False, None

    # Query all active super-admins with row-level locks on PostgreSQL (serializes on SQLite)
    active_super_admins_qs = User.objects.select_for_update().filter(
        role=UserRole.SUPER_ADMIN,
        is_active=True,
    )
    other_active_count = active_super_admins_qs.exclude(pk=target_user.pk).count()
    if other_active_count > 0:
        return False, None

    # Target user is the ONLY active super administrator
    if is_deletion:
        return True, "Cannot delete the final active super administrator."
    if new_is_active is False:
        return True, "Cannot deactivate the final active super administrator."
    if new_role is not None and new_role != UserRole.SUPER_ADMIN:
        return True, "Cannot demote the final active super administrator."

    return False, None


def _set_auth_cookies(response: Response, access_token: str | None = None, refresh_token: str | None = None) -> None:
    secure = not settings.DEBUG
    domain = getattr(settings, "AUTH_COOKIE_DOMAIN", None) or None
    if access_token:
        access_max_age = int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds())
        kwargs = {
            "key": ACCESS_COOKIE_NAME,
            "value": access_token,
            "max_age": access_max_age,
            "httponly": True,
            "secure": secure,
            "samesite": "Lax",
            "path": "/api/v1/",
        }
        if domain:
            kwargs["domain"] = domain
        response.set_cookie(**kwargs)
    if refresh_token:
        refresh_max_age = int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds())
        kwargs = {
            "key": REFRESH_COOKIE_NAME,
            "value": refresh_token,
            "max_age": refresh_max_age,
            "httponly": True,
            "secure": secure,
            "samesite": "Lax",
            "path": "/api/v1/auth/",
        }
        if domain:
            kwargs["domain"] = domain
        response.set_cookie(**kwargs)


def _clear_auth_cookies(response: Response) -> None:
    domain = getattr(settings, "AUTH_COOKIE_DOMAIN", None) or None
    access_kwargs = {"path": "/api/v1/", "samesite": "Lax"}
    refresh_kwargs = {"path": "/api/v1/auth/", "samesite": "Lax"}
    if domain:
        access_kwargs["domain"] = domain
        refresh_kwargs["domain"] = domain
    response.delete_cookie(ACCESS_COOKIE_NAME, **access_kwargs)
    response.delete_cookie(REFRESH_COOKIE_NAME, **refresh_kwargs)


def _cleanup_pre_auth_sessions(request, response: Response) -> None:
    """
    Prevent session fixation across anonymous -> authenticated transitions:
    - Revoke any pre-existing server-side AnonymousSession and clear its cookie
      without merging anonymous records into the authenticated account.
    - Flush any pre-existing Django session if a session_key is present.
    """
    from apps.calculator.session import (
        ANON_SESSION_COOKIE_NAME,
        clear_anonymous_session_cookie,
        get_valid_anonymous_session,
        revoke_anonymous_session,
    )

    if ANON_SESSION_COOKIE_NAME in request.COOKIES:
        anon_session = get_valid_anonymous_session(request, enforce_csrf_on_unsafe=False)
        if anon_session is not None:
            revoke_anonymous_session(anon_session, response)
        else:
            clear_anonymous_session_cookie(response)

    if getattr(request, "session", None) is not None and request.session.session_key:
        request.session.flush()


@extend_schema(request=None, responses={200: None})
@api_view(["GET"])
@authentication_classes([])
@permission_classes([permissions.AllowAny])
@ensure_csrf_cookie
def csrf_token_view(request):
    """Issue/refresh Django CSRF cookie and return token for SPA unsafe requests."""
    return Response({"csrfToken": get_token(request)}, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AuthAnonRateThrottle]

    def create(self, request, *args, **kwargs):
        enforce_csrf(request)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone_number = (serializer.validated_data.get("phone_number") or "").strip() or None
        user = User.objects.create_user(
            email=serializer.validated_data["email"],
            password=serializer.validated_data["password"],
            full_name=serializer.validated_data["full_name"],
            phone_number=phone_number,
            role=UserRole.CUSTOMER,
        )
        refresh = CustomTokenObtainPairSerializer.get_token(user)
        access_str = str(refresh.access_token)
        refresh_str = str(refresh)
        response = Response(
            {
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )
        _set_auth_cookies(response, access_token=access_str, refresh_token=refresh_str)
        _cleanup_pre_auth_sessions(request, response)
        rotate_token(request)
        get_token(request)
        return response


class CustomTokenObtainPairView(TokenObtainPairView):
    """Browser login endpoint: issues Secure HttpOnly JWT cookies without exposing raw JWTs in JSON."""
    serializer_class = CustomTokenObtainPairSerializer
    throttle_classes = [AuthAnonRateThrottle]

    def post(self, request, *args, **kwargs):
        enforce_csrf(request)
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            access_str = response.data.pop("access", None)
            refresh_str = response.data.pop("refresh", None)
            _set_auth_cookies(response, access_token=access_str, refresh_token=refresh_str)
            _cleanup_pre_auth_sessions(request, response)
            rotate_token(request)
            get_token(request)
            email = request.data.get("email")
            if email:
                try:
                    user = User.objects.get(email=email)
                except User.DoesNotExist:
                    return response
                response.data["user"] = UserSerializer(user).data
        return response


class CookieTokenRefreshView(TokenRefreshView):
    """
    Browser-only cookie refresh endpoint.
    Requires the HttpOnly refresh cookie and a valid CSRF token; rejects raw JSON
    refresh tokens and never returns raw JWTs in the response body.
    """
    throttle_classes = [AuthAnonRateThrottle]

    def post(self, request, *args, **kwargs):
        enforce_csrf(request)
        if isinstance(request.data, dict) and request.data.get("refresh"):
            return Response(
                {"detail": "JSON refresh tokens are not accepted; use HttpOnly cookie authentication."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cookie_refresh = request.COOKIES.get(REFRESH_COOKIE_NAME)
        if not cookie_refresh:
            return Response(
                {"detail": "Refresh cookie was not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            unverified_refresh = RefreshToken(cookie_refresh)
        except TokenError as exc:
            raise InvalidToken(exc.args[0])

        user_id = unverified_refresh.get("user_id")
        if not user_id:
            raise InvalidToken("Token contained no recognizable user identification.")

        with transaction.atomic():
            user = User.objects.select_for_update().filter(pk=user_id, is_active=True).first()
            if user is None or not is_token_version_valid(user, unverified_refresh):
                raise InvalidToken("Token has been revoked.")

            serializer = self.get_serializer(data={"refresh": cookie_refresh})
            try:
                serializer.is_valid(raise_exception=True)
            except TokenError as exc:
                raise InvalidToken(exc.args[0])
            validated = serializer.validated_data

        response = Response({"detail": "Token refreshed"}, status=status.HTTP_200_OK)
        _set_auth_cookies(
            response,
            access_token=validated.get("access"),
            refresh_token=validated.get("refresh"),
        )
        return response


class LogoutView(generics.GenericAPIView):
    """
    Browser-only logout endpoint.
    Enforces CSRF, blacklists the HttpOnly refresh cookie if present, and clears
    authentication cookies. Rejects raw JSON refresh tokens.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        enforce_csrf(request)
        if isinstance(request.data, dict) and request.data.get("refresh"):
            return Response(
                {"detail": "JSON refresh tokens are not accepted; use HttpOnly cookie authentication."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cookie_refresh = request.COOKIES.get(REFRESH_COOKIE_NAME)
        if not cookie_refresh and not (request.user and request.user.is_authenticated):
            return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            if cookie_refresh:
                token = RefreshToken(cookie_refresh)
                token.blacklist()
            response = Response({"detail": "Successfully logged out"}, status=status.HTTP_200_OK)
            _clear_auth_cookies(response)
            return response
        except Exception:
            response = Response({"detail": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)
            _clear_auth_cookies(response)
            return response


class ChangePasswordView(generics.UpdateAPIView):
    serializer_class = ChangePasswordSerializer
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [AuthUserRateThrottle]

    def get_object(self):
        return self.request.user

    def post(self, request, *args, **kwargs):
        return self.update(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            user = User.objects.select_for_update().get(pk=request.user.pk)
            user.set_password(serializer.validated_data["new_password"])
            user.token_version = (user.token_version or 1) + 1
            user.save(update_fields=["password", "token_version", "updated_at"])
            revoke_all_user_tokens(user)

        log_activity(
            user=user,
            action="password_change",
            model_name="User",
            object_id=str(user.id),
            object_repr=f"User:{user.id}",
        )
        response = Response({"detail": "Password changed successfully"}, status=status.HTTP_200_OK)
        _clear_auth_cookies(response)
        return response


class ProfileView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [AuthUserRateThrottle]

    def get_object(self):
        return self.request.user

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        password = request.data.get("password") if isinstance(request.data, dict) else None
        if user.has_usable_password():
            if not password or not user.check_password(password):
                return Response(
                    {"detail": "Valid password confirmation is required to delete your account."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        with transaction.atomic():
            violation, message = check_last_super_admin_violation(user, is_deletion=True)
            if violation:
                return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)
            from apps.users.privacy import delete_user_account_and_anonymize
            delete_user_account_and_anonymize(user)

        response = Response({"detail": "Account deleted and personal data anonymized."}, status=status.HTTP_200_OK)
        _clear_auth_cookies(response)
        from apps.calculator.session import clear_anonymous_session_cookie
        clear_anonymous_session_cookie(response)
        return response


class UserListView(generics.ListCreateAPIView):
    serializer_class = UserListSerializer
    permission_classes = [IsSuperAdmin]
    queryset = User.objects.all().order_by("-created_at")
    filterset_fields = ["role", "is_active"]
    search_fields = ["email", "full_name", "phone_number"]
    ordering_fields = ["created_at", "email", "full_name", "role", "is_active"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return UserCreateSerializer
        return UserListSerializer

    def perform_create(self, serializer):
        instance = serializer.save()
        log_activity(
            user=self.request.user,
            action="create",
            model_name="User",
            object_id=str(instance.id),
            object_repr=f"User:{instance.id}",
            changes={"role": instance.role},
        )


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsSuperAdmin]
    queryset = User.objects.all()
    lookup_field = "pk"

    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return AdminUserUpdateSerializer
        return UserSerializer

    def perform_update(self, serializer):
        user = self.get_object()
        new_role = serializer.validated_data.get("role")
        new_is_active = serializer.validated_data.get("is_active")

        with transaction.atomic():
            violation, message = check_last_super_admin_violation(
                user, new_role=new_role, new_is_active=new_is_active
            )
            if violation:
                raise drf_serializers.ValidationError({"detail": message})
            instance = serializer.save()

        log_activity(
            user=self.request.user,
            action="update",
            model_name="User",
            object_id=str(instance.id),
            object_repr=f"User:{instance.id}",
            changes={k: v for k, v in serializer.validated_data.items() if k in {"role", "is_active"}},
        )

    def perform_destroy(self, instance):
        with transaction.atomic():
            violation, message = check_last_super_admin_violation(instance, is_deletion=True)
            if violation:
                raise drf_serializers.ValidationError({"detail": message})
            target_id = str(instance.id)
            from apps.users.privacy import delete_user_account_and_anonymize
            delete_user_account_and_anonymize(instance)

        log_activity(
            user=self.request.user,
            action="delete",
            model_name="User",
            object_id=target_id,
            object_repr="[deleted-user]",
        )


@extend_schema(request=None, responses={200: None})
@api_view(["PATCH"])
@permission_classes([IsSuperAdmin])
def change_user_role(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)

    role = request.data.get("role")
    if role not in dict(UserRole.choices):
        return Response({"detail": "Invalid role"}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        violation, message = check_last_super_admin_violation(user, new_role=role)
        if violation:
            return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)
        user.role = role
        user.save(update_fields=["role", "updated_at"])

    log_activity(
        user=request.user,
        action="update_role",
        model_name="User",
        object_id=str(user.id),
        object_repr=f"User:{user.id}",
        changes={"role": role},
    )
    return Response({"detail": f"Role changed to {role}", "role": role}, status=status.HTTP_200_OK)


@extend_schema(request=None, responses={501: None})
@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@throttle_classes([AuthAnonRateThrottle])
def password_reset_request(request):
    """Explicitly unavailable stub: password reset is not implemented in this phase."""
    log_activity(
        user=None, action="password_reset_request",
        model_name="User", object_id="redacted", changes={"requested": False, "status": "not_implemented"},
    )
    return Response(
        {
            "detail": "Password reset is not implemented and is currently unavailable.",
            "code": "not_implemented",
        },
        status=status.HTTP_501_NOT_IMPLEMENTED,
    )
