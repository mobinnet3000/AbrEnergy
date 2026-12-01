"""
Cookie-capable JWT authentication with strict CSRF enforcement for browser sessions.
"""

from rest_framework.authentication import CSRFCheck
from rest_framework import exceptions
from rest_framework_simplejwt.authentication import JWTAuthentication

ACCESS_COOKIE_NAME = "abarenergy_access_token"
REFRESH_COOKIE_NAME = "abarenergy_refresh_token"


def enforce_csrf(request) -> None:
    """Enforce Django CSRF validation for cookie-authenticated unsafe requests."""
    check = CSRFCheck(lambda req: None)
    check.process_request(request)
    reason = check.process_view(request, None, (), {})
    if reason:
        raise exceptions.PermissionDenied(f"CSRF Failed: {reason}")


def is_token_version_valid(user, validated_token) -> bool:
    """
    Verify that a validated JWT matches the user's current token_version.
    Legacy tokens lacking the claim are only accepted if the user has never
    rotated their token_version (i.e. token_version == 1).
    """
    current_version = getattr(user, "token_version", 1)
    token_version = validated_token.get("token_version")
    if token_version is None:
        return current_version == 1
    return token_version == current_version


def revoke_all_user_tokens(user) -> int:
    """Blacklist all outstanding refresh tokens belonging to the given user."""
    from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

    blacklisted_count = 0
    for outstanding in OutstandingToken.objects.filter(user=user):
        _, created = BlacklistedToken.objects.get_or_create(token=outstanding)
        if created:
            blacklisted_count += 1
    return blacklisted_count


class CookieJWTAuthentication(JWTAuthentication):
    """
    Authenticates browser sessions exclusively via the HttpOnly access cookie
    with strict CSRF enforcement on unsafe HTTP methods.

    Security policy (Phase 18.4.2.2):
    - Authorization: Bearer headers are explicitly rejected so browser-facing endpoints
      cannot be used with extracted JWTs or suffer Cookie-vs-Bearer identity conflicts.
    - Invalid, expired, or conflicting credentials never silently fall back to
      anonymous or alternative identities.
    """

    def authenticate(self, request):
        header = self.get_header(request)
        if header is not None:
            raise exceptions.AuthenticationFailed(
                "Bearer authentication is not supported; use HttpOnly cookie authentication."
            )

        raw_token = request.COOKIES.get(ACCESS_COOKIE_NAME)
        if not raw_token:
            return None

        validated_token = self.get_validated_token(raw_token)
        if request.method not in ("GET", "HEAD", "OPTIONS", "TRACE"):
            enforce_csrf(request)
        user = self.get_user(validated_token)
        if not is_token_version_valid(user, validated_token):
            raise exceptions.AuthenticationFailed("Token has been revoked.")
        return user, validated_token
