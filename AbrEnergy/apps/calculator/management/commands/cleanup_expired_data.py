"""
Data Retention Cleanup Command (Phase 18.3).

IMPORTANT: No unapproved retention durations are hardcoded or auto-scheduled.
Cleanup is a no-op unless explicit positive retention days are provided via CLI
flags or an approved settings.DATA_RETENTION_POLICY configuration.
"""

from datetime import timedelta
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.calculator.models import (
    CalculationHistory,
    EnergyCard,
    EnergyCardShareToken,
    UserAchievement,
    UserProgress,
)
from apps.core.models import ActivityLog


def run_retention_cleanup(
    *,
    anon_session_days: int | None = None,
    unverified_phone_days: int | None = None,
    revoked_token_days: int | None = None,
    activity_log_days: int | None = None,
    apply: bool = False,
) -> dict:
    now = timezone.now()
    summary = {
        "apply": apply,
        "revoked_tokens_deleted": 0,
        "unverified_phones_scrubbed": 0,
        "anon_cards_deleted": 0,
        "anon_history_deleted": 0,
        "anon_progress_deleted": 0,
        "anon_achievements_deleted": 0,
        "activity_logs_deleted": 0,
    }

    with transaction.atomic():
        if revoked_token_days and revoked_token_days > 0:
            cutoff = now - timedelta(days=revoked_token_days)
            qs = EnergyCardShareToken.objects.filter(is_active=False, revoked_at__lt=cutoff)
            summary["revoked_tokens_deleted"] = qs.count()
            if apply:
                qs.delete()

        if unverified_phone_days and unverified_phone_days > 0:
            cutoff = now - timedelta(days=unverified_phone_days)
            qs = EnergyCard.objects.filter(
                phone_verified=False,
                created_at__lt=cutoff,
            ).exclude(phone_number="")
            summary["unverified_phones_scrubbed"] = qs.count()
            if apply:
                qs.update(phone_number="", phone_consent=False, phone_consent_at=None)

        if anon_session_days and anon_session_days > 0:
            cutoff = now - timedelta(days=anon_session_days)
            cards_qs = EnergyCard.objects.filter(user__isnull=True, created_at__lt=cutoff)
            hist_qs = CalculationHistory.objects.filter(user__isnull=True, created_at__lt=cutoff)
            prog_qs = UserProgress.objects.filter(user__isnull=True, updated_at__lt=cutoff)
            ach_qs = UserAchievement.objects.filter(user__isnull=True, unlocked_at__lt=cutoff)
            summary["anon_cards_deleted"] = cards_qs.count()
            summary["anon_history_deleted"] = hist_qs.count()
            summary["anon_progress_deleted"] = prog_qs.count()
            summary["anon_achievements_deleted"] = ach_qs.count()
            if apply:
                cards_qs.delete()
                hist_qs.delete()
                prog_qs.delete()
                ach_qs.delete()

        if activity_log_days and activity_log_days > 0:
            cutoff = now - timedelta(days=activity_log_days)
            log_qs = ActivityLog.objects.filter(created_at__lt=cutoff)
            summary["activity_logs_deleted"] = log_qs.count()
            if apply:
                log_qs.delete()

    return summary


class Command(BaseCommand):
    help = "Dry-run or apply approved data retention cleanup policies."

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true", help="Actually delete/scrub expired records (default is dry-run).")
        parser.add_argument("--anon-session-days", type=int, default=None)
        parser.add_argument("--unverified-phone-days", type=int, default=None)
        parser.add_argument("--revoked-token-days", type=int, default=None)
        parser.add_argument("--activity-log-days", type=int, default=None)

    def handle(self, *args, **options):
        policy = getattr(settings, "DATA_RETENTION_POLICY", {}) or {}
        summary = run_retention_cleanup(
            anon_session_days=options["anon_session_days"] or policy.get("anon_session_days"),
            unverified_phone_days=options["unverified_phone_days"] or policy.get("unverified_phone_days"),
            revoked_token_days=options["revoked_token_days"] or policy.get("revoked_token_days"),
            activity_log_days=options["activity_log_days"] or policy.get("activity_log_days"),
            apply=options["apply"],
        )
        mode = "APPLIED" if summary["apply"] else "DRY-RUN"
        self.stdout.write(self.style.SUCCESS(f"[{mode}] Retention summary: {summary}"))
