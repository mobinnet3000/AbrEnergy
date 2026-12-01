"""
Signed HttpOnly cookie & server-side AnonymousSession management and ownership checks
for Calculator, Energy Card, and Gamification (Phase 18.4).

Security model:
- Legacy client-supplied X-Session-ID headers are NEVER trusted for ownership or data access.
- Anonymous sessions are backed by a server-side AnonymousSession record (storing only SHA-256
  token_hash, expiration, and revocation state) and delivered in a Django-signed HttpOnly cookie.
- Authenticated users and anonymous sessions are strictly separated: authenticated users never
  fall back to anonymous session ownership.
"""

import hashlib
import hmac
import secrets
import uuid
from datetime import timedelta
from typing import Optional, Tuple

from django.conf import settings
from django.core import signing
from django.utils import timezone

from apps.calculator.models import AnonymousSession, CalculationHistory, EnergyCard
from apps.users.authentication import enforce_csrf

ANON_SESSION_COOKIE_NAME = "abarenergy_anon_session"
ANON_SESSION_SALT = "abarenergy.anon_session.v1"


def get_anon_session_ttl_seconds() -> int:
    days = getattr(settings, "ANON_SESSION_TTL_DAYS", 30)
    return max(60, int(days) * 24 * 60 * 60)


def _hash_session_secret(raw_secret: str) -> str:
    return hashlib.sha256(raw_secret.encode("utf-8")).hexdigest()


def _sign_session_payload(session_id: uuid.UUID, raw_secret: str) -> str:
    return signing.dumps(
        {"sid": str(session_id), "tok": raw_secret},
        salt=ANON_SESSION_SALT,
    )


def create_anonymous_session() -> Tuple[AnonymousSession, str]:
    """Create a new server-side AnonymousSession and return (model, signed_cookie_value)."""
    raw_secret = secrets.token_urlsafe(32)
    ttl = get_anon_session_ttl_seconds()
    anon_session = AnonymousSession.objects.create(
        token_hash=_hash_session_secret(raw_secret),
        expires_at=timezone.now() + timedelta(seconds=ttl),
    )
    signed_value = _sign_session_payload(anon_session.id, raw_secret)
    return anon_session, signed_value


def set_anonymous_session_cookie(response, signed_value: str) -> None:
    """Attach the signed HttpOnly anonymous session cookie to an HTTP response."""
    ttl = get_anon_session_ttl_seconds()
    cookie_kwargs = {
        "key": ANON_SESSION_COOKIE_NAME,
        "value": signed_value,
        "max_age": ttl,
        "httponly": True,
        "secure": not settings.DEBUG,
        "samesite": "Lax",
        "path": "/api/v1/",
    }
    domain = getattr(settings, "AUTH_COOKIE_DOMAIN", None)
    if domain:
        cookie_kwargs["domain"] = domain
    response.set_cookie(**cookie_kwargs)


def clear_anonymous_session_cookie(response) -> None:
    """Delete the anonymous session cookie from an HTTP response."""
    delete_kwargs = {
        "path": "/api/v1/",
        "samesite": "Lax",
    }
    domain = getattr(settings, "AUTH_COOKIE_DOMAIN", None)
    if domain:
        delete_kwargs["domain"] = domain
    response.delete_cookie(ANON_SESSION_COOKIE_NAME, **delete_kwargs)


def rotate_anonymous_session(anon_session: AnonymousSession, response=None) -> str:
    """Rotate the secret of an existing AnonymousSession, invalidating prior cookies."""
    raw_secret = secrets.token_urlsafe(32)
    ttl = get_anon_session_ttl_seconds()
    now = timezone.now()
    anon_session.token_hash = _hash_session_secret(raw_secret)
    anon_session.rotated_at = now
    anon_session.expires_at = now + timedelta(seconds=ttl)
    anon_session.save(update_fields=["token_hash", "rotated_at", "expires_at", "last_seen_at"])
    signed_value = _sign_session_payload(anon_session.id, raw_secret)
    if response is not None:
        set_anonymous_session_cookie(response, signed_value)
    return signed_value


def revoke_anonymous_session(anon_session: Optional[AnonymousSession], response=None) -> None:
    """Revoke an AnonymousSession server-side and optionally clear the cookie."""
    if anon_session is not None and not anon_session.is_revoked:
        anon_session.is_revoked = True
        anon_session.revoked_at = timezone.now()
        anon_session.save(update_fields=["is_revoked", "revoked_at", "last_seen_at"])
    if response is not None:
        clear_anonymous_session_cookie(response)


def get_valid_anonymous_session(
    request,
    *,
    enforce_csrf_on_unsafe: bool = True,
) -> Optional[AnonymousSession]:
    """
    Validate the signed HttpOnly anonymous session cookie against the server-side
    AnonymousSession record (signature, max_age, revocation, expiration, token_hash).

    Returns None for authenticated users (strict ownership separation) and never
    trusts the legacy X-Session-ID header.
    """
    if request.user and request.user.is_authenticated:
        return None

    raw_cookie = request.COOKIES.get(ANON_SESSION_COOKIE_NAME)
    if not raw_cookie:
        return None

    if enforce_csrf_on_unsafe and request.method not in ("GET", "HEAD", "OPTIONS", "TRACE"):
        enforce_csrf(request)

    ttl = get_anon_session_ttl_seconds()
    try:
        payload = signing.loads(raw_cookie, salt=ANON_SESSION_SALT, max_age=ttl)
    except (signing.BadSignature, signing.SignatureExpired, ValueError, TypeError):
        return None

    if not isinstance(payload, dict):
        return None

    sid = payload.get("sid")
    tok = payload.get("tok")
    if not isinstance(sid, str) or not isinstance(tok, str) or not tok:
        return None

    try:
        session_uuid = uuid.UUID(sid)
    except (ValueError, TypeError):
        return None

    anon_session = (
        AnonymousSession.objects.filter(
            id=session_uuid,
            is_revoked=False,
            expires_at__gt=timezone.now(),
        )
        .first()
    )
    if not anon_session:
        return None

    expected_hash = _hash_session_secret(tok)
    if not hmac.compare_digest(anon_session.token_hash, expected_hash):
        return None

    return anon_session


def get_valid_session_id(request) -> str:
    """Return the validated server-side AnonymousSession UUID string, or ''."""
    anon_session = get_valid_anonymous_session(request)
    return str(anon_session.id) if anon_session else ""


def get_or_create_anonymous_session(request) -> Tuple[Optional[AnonymousSession], Optional[str]]:
    """
    Return (existing_session, None) if a valid anonymous cookie is present,
    otherwise create a new AnonymousSession and return (new_session, signed_cookie_value).
    Returns (None, None) for authenticated users.
    """
    if request.user and request.user.is_authenticated:
        return None, None
    existing = get_valid_anonymous_session(request)
    if existing is not None:
        return existing, None
    return create_anonymous_session()


def check_history_ownership(request, hist: CalculationHistory) -> bool:
    """
    Verify that the caller (authenticated user, admin, or valid anonymous session)
    owns the CalculationHistory record.
    Authenticated users never fall back to anonymous session ownership.
    """
    if request.user and request.user.is_authenticated:
        if getattr(request.user, "is_admin", False):
            return True
        return hist.user_id == request.user.id
    sid = get_valid_session_id(request)
    return bool(sid) and hist.user_id is None and hist.session_id == sid


def check_card_ownership(request, card: EnergyCard) -> bool:
    """
    Verify that the caller (authenticated user, admin, or valid anonymous session)
    owns the EnergyCard record.
    Authenticated users never fall back to anonymous session ownership.
    """
    if request.user and request.user.is_authenticated:
        if getattr(request.user, "is_admin", False):
            return True
        return card.user_id == request.user.id
    sid = get_valid_session_id(request)
    return bool(sid) and card.user_id is None and card.session_id == sid
