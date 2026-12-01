"""
Privacy, Account Deletion, and PII Anonymization services (Phase 18.3).
"""

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.calculator.models import CalculationHistory, EnergyCard, EnergyCardShareToken
from apps.core.models import ActivityLog


PII_KEYS = {"email", "full_name", "phone_number", "phone", "ip_address"}


def _scrub_changes(changes: dict) -> dict:
    if not isinstance(changes, dict):
        return {}
    return {
        k: ("[redacted]" if k in PII_KEYS else v)
        for k, v in changes.items()
    }


@transaction.atomic
def delete_user_account_and_anonymize(user) -> dict:
    """
    Permanently delete a user account while:
    1. Revoking all EnergyCardShareTokens and scrubbing PII from EnergyCards.
    2. Detaching CalculationHistory records from the deleted user.
    3. Anonymizing PII in ActivityLog entries referencing the user.
    4. Deleting the User record (cascading UserProgress, UserAchievement, Notification).
    """
    now = timezone.now()
    user_id_str = str(user.id)
    user_email = user.email

    cards_qs = EnergyCard.objects.select_for_update().filter(user=user)
    card_ids = list(cards_qs.values_list("id", flat=True))
    revoked_tokens = EnergyCardShareToken.objects.filter(
        card_id__in=card_ids, is_active=True
    ).update(is_active=False, revoked_at=now)

    anonymized_cards = cards_qs.update(
        user=None,
        session_id=None,
        display_name="",
        phone_number="",
        phone_verified=False,
        phone_consent=False,
        sharing_consent=False,
        is_public=False,
        revoked_consent_at=now,
    )

    detached_history = CalculationHistory.objects.filter(user=user).update(
        user=None,
        session_id=None,
    )

    logs_qs = ActivityLog.objects.filter(
        Q(user=user)
        | Q(model_name="User", object_id=user_id_str)
        | Q(model_name="User", object_id=user_email)
    )
    anonymized_logs = 0
    for log in logs_qs:
        log.user = None
        log.object_id = user_id_str if log.object_id == user_email else log.object_id
        log.object_repr = "[deleted-user]"
        log.ip_address = None
        log.user_agent = ""
        log.changes = _scrub_changes(log.changes)
        log.save(update_fields=["user", "object_id", "object_repr", "ip_address", "user_agent", "changes"])
        anonymized_logs += 1

    # Blacklist any outstanding JWT refresh tokens for this user before deleting the user record
    blacklisted_tokens = 0
    try:
        from apps.users.authentication import revoke_all_user_tokens

        blacklisted_tokens = revoke_all_user_tokens(user)
    except Exception:
        pass

    user.delete()

    return {
        "revoked_tokens": revoked_tokens,
        "anonymized_cards": anonymized_cards,
        "detached_history": detached_history,
        "anonymized_logs": anonymized_logs,
        "blacklisted_tokens": blacklisted_tokens,
    }
