"""
AbarEnergy Gamification Engine — Phase 18.

Server-authoritative, idempotent achievement evaluation and level progression
for authenticated users and anonymous sessions (via server-issued HttpOnly AnonymousSession).

Environmental impact metrics (CO2, trees, fuel savings) remain disabled
because no official regulatory conversion factors have been approved in the repository.
"""

import hashlib
import json
from typing import Any, Dict, List, Optional, Tuple

from django.db import IntegrityError, transaction

from apps.calculator.environmental import get_environmental_metrics
from apps.calculator.models import (
    Achievement,
    Appliance,
    UserAchievement,
    UserProgress,
)


LEVEL_THRESHOLDS = [
    {"level": 1, "min_points": 0, "key": "solar_explorer"},
    {"level": 2, "min_points": 50, "key": "energy_planner"},
    {"level": 3, "min_points": 120, "key": "solar_architect"},
    {"level": 4, "min_points": 200, "key": "clean_energy_pioneer"},
]

DEFAULT_ACHIEVEMENTS = [
    {
        "code": "first_calculation",
        "title_fa": "نخستین محاسبه خورشیدی",
        "title_en": "First Solar Calculation",
        "title_ar": "أول حساب شمسي",
        "description_fa": "اولین محاسبه مهندسی سیستم خورشیدی خود را با موفقیت انجام دهید.",
        "description_en": "Complete your first server-verified solar system calculation.",
        "description_ar": "أكمل أول حساب هندسي معتمد للنظام الشمسي.",
        "icon": "sun",
        "category": "calculator",
        "points": 25,
        "display_order": 1,
    },
    {
        "code": "first_appliance_config",
        "title_fa": "چیدمان کامل مصرف‌کننده‌ها",
        "title_en": "Complete Load Profile",
        "title_ar": "ملف الأحمال الكامل",
        "description_fa": "حداقل دو مصرف‌کننده برقی را در پروفایل بار خود پیکربندی و محاسبه کنید.",
        "description_en": "Configure and calculate a load profile with at least two active appliances.",
        "description_ar": "قم بتكوين وحساب ملف أحمال يحتوي على جهازين نشطين على الأقل.",
        "icon": "zap",
        "category": "calculator",
        "points": 25,
        "display_order": 2,
    },
    {
        "code": "multi_category_explorer",
        "title_fa": "کاشف دسته‌بندی تجهیزات",
        "title_en": "Category Explorer",
        "title_ar": "مستكشف الفئات",
        "description_fa": "تجهیزاتی از حداقل ۳ دسته‌بندی مختلف کاتالوگ را در محاسبات خود بررسی کنید.",
        "description_en": "Explore appliances from at least 3 distinct catalog categories.",
        "description_ar": "استكشف أجهزة من 3 فئات مختلفة على الأقل في الكتالوج.",
        "icon": "layers",
        "category": "exploration",
        "points": 30,
        "display_order": 3,
    },
    {
        "code": "solar_panel_matched",
        "title_fa": "پیشنهاد پنل خورشیدی",
        "title_en": "Solar Array Sized",
        "title_ar": "تحديد مصفوفة الألواح",
        "description_fa": "یک محاسبه با پیشنهاد معتبر تعداد و ظرفیت پنل خورشیدی دریافت کنید.",
        "description_en": "Receive a valid solar panel count and array capacity recommendation.",
        "description_ar": "احصل على توصية صالحة لعدد الألواح الشمسية وسعة المصفوفة.",
        "icon": "sparkles",
        "category": "calculator",
        "points": 25,
        "display_order": 4,
    },
    {
        "code": "config_comparator",
        "title_fa": "مقایسه‌گر سناریوها",
        "title_en": "Configuration Comparator",
        "title_ar": "مقارن الإعدادات",
        "description_fa": "حداقل ۲ پیکربندی متفاوت (تجهیزات، باتری، شهر یا پنل) را محاسبه و مقایسه کنید.",
        "description_en": "Calculate and compare at least 2 distinct solar configurations.",
        "description_ar": "احسب وقارن بين تكوينين شمسيين مختلفين على الأقل.",
        "icon": "sliders",
        "category": "exploration",
        "points": 35,
        "display_order": 5,
    },
    {
        "code": "energy_card_created",
        "title_fa": "سازنده کارت انرژی",
        "title_en": "Energy Card Creator",
        "title_ar": "منشئ بطاقة الطاقة",
        "description_fa": "نخستین کارت هویت انرژی خورشیدی خود را از یک محاسبه معتبر بسازید.",
        "description_en": "Create your first personalized Energy Card from a verified calculation.",
        "description_ar": "أنشئ أول بطاقة طاقة شخصية من حساب معتمد.",
        "icon": "credit-card",
        "category": "identity",
        "points": 40,
        "display_order": 6,
    },
    {
        "code": "energy_card_shared",
        "title_fa": "انتشار کارت عمومی",
        "title_en": "Public Card Publisher",
        "title_ar": "ناشر بطاقة الطاقة العامة",
        "description_fa": "کارت انرژی خود را با رضایت صریح منتشر کرده و لینک عمومی فعال بسازید (اعطا هنگام انتشار عمومی).",
        "description_en": "Publish your Energy Card with explicit consent and activate a public link (awarded upon publishing).",
        "description_ar": "انشر بطاقة الطاقة الخاصة بك بموافقة صريحة وفعّل رابطاً عاماً (تُمنح عند النشر العام).",
        "icon": "share-2",
        "category": "sharing",
        "points": 50,
        "display_order": 7,
    },
    {
        "code": "system_refiner",
        "title_fa": "بهینه‌ساز سیستم خورشیدی",
        "title_en": "Solar Optimizer",
        "title_ar": "محسن النظام الشمسي",
        "description_fa": "پیکربندی سیستم خود را در حداقل ۳ سناریوی متمایز بازبینی و بهبود دهید.",
        "description_en": "Revisit and refine your solar configuration across at least 3 distinct runs.",
        "description_ar": "راجع وحسن تكوين نظامك عبر 3 سيناريوهات متميزة على الأقل.",
        "icon": "award",
        "category": "mastery",
        "points": 35,
        "display_order": 8,
    },
]


def ensure_default_achievements() -> None:
    """Idempotently seed default achievements if they do not exist yet."""
    if Achievement.objects.exists():
        return
    for item in DEFAULT_ACHIEVEMENTS:
        Achievement.objects.get_or_create(code=item["code"], defaults=item)


def compute_level(total_points: int) -> Tuple[int, str, Optional[int], int]:
    """
    Compute (level, level_key, next_level_points, progress_pct) from total_points.
    """
    current = LEVEL_THRESHOLDS[0]
    next_threshold = None
    for idx, tier in enumerate(LEVEL_THRESHOLDS):
        if total_points >= tier["min_points"]:
            current = tier
            next_threshold = LEVEL_THRESHOLDS[idx + 1]["min_points"] if idx + 1 < len(LEVEL_THRESHOLDS) else None

    if next_threshold is None:
        return current["level"], current["key"], None, 100

    span = max(1, next_threshold - current["min_points"])
    earned_in_tier = max(0, total_points - current["min_points"])
    pct = min(100, int((earned_in_tier * 100) / span))
    return current["level"], current["key"], next_threshold, pct


def _normalize_owner(user=None, session_id: Optional[str] = None) -> Tuple[Any, Optional[str]]:
    if user is not None and getattr(user, "is_authenticated", False):
        return user, None
    clean_sid = (session_id or "").strip() or None
    return None, clean_sid


def get_or_create_progress(user=None, session_id: Optional[str] = None, lock: bool = False) -> Optional[UserProgress]:
    auth_user, clean_sid = _normalize_owner(user, session_id)
    if auth_user is not None:
        if lock:
            progress = UserProgress.objects.select_for_update().filter(user=auth_user).first()
            if progress:
                return progress
        try:
            with transaction.atomic():
                progress, _ = UserProgress.objects.get_or_create(user=auth_user)
        except IntegrityError:
            progress = UserProgress.objects.filter(user=auth_user).first()
        if lock and progress:
            progress = UserProgress.objects.select_for_update().get(pk=progress.pk)
        return progress
    if clean_sid:
        if lock:
            progress = UserProgress.objects.select_for_update().filter(session_id=clean_sid).first()
            if progress:
                return progress
        try:
            with transaction.atomic():
                progress, _ = UserProgress.objects.get_or_create(session_id=clean_sid, defaults={"user": None})
        except IntegrityError:
            progress = UserProgress.objects.filter(session_id=clean_sid).first()
        if lock and progress:
            progress = UserProgress.objects.select_for_update().get(pk=progress.pk)
        return progress
    return None


def _serialize_achievement(ach: Achievement, unlocked_at=None) -> Dict[str, Any]:
    return {
        "id": str(ach.id),
        "code": ach.code,
        "title_fa": ach.title_fa,
        "title_en": ach.title_en,
        "title_ar": ach.title_ar,
        "description_fa": ach.description_fa,
        "description_en": ach.description_en,
        "description_ar": ach.description_ar,
        "icon": ach.icon,
        "category": ach.category,
        "points": ach.points,
        "display_order": ach.display_order,
        "unlocked": unlocked_at is not None,
        "unlocked_at": unlocked_at.isoformat() if unlocked_at else None,
    }


@transaction.atomic
def unlock_achievement(
    code: str,
    user=None,
    session_id: Optional[str] = None,
    context_data: Optional[Dict[str, Any]] = None,
) -> Optional[Dict[str, Any]]:
    """
    Idempotently unlock an active achievement for user or session_id.
    Returns serialized achievement dict ONLY if newly unlocked in this call, else None.
    """
    ensure_default_achievements()
    auth_user, clean_sid = _normalize_owner(user, session_id)
    if auth_user is None and not clean_sid:
        return None

    ach = Achievement.objects.filter(code=code, is_active=True).first()
    if not ach:
        return None

    try:
        with transaction.atomic():
            if auth_user is not None:
                obj, created = UserAchievement.objects.get_or_create(
                    user=auth_user,
                    achievement=ach,
                    defaults={"context_data": context_data or {}},
                )
            else:
                obj, created = UserAchievement.objects.get_or_create(
                    user=None,
                    session_id=clean_sid,
                    achievement=ach,
                    defaults={"context_data": context_data or {}},
                )
    except IntegrityError:
        return None

    if not created:
        return None

    progress = get_or_create_progress(user=auth_user, session_id=clean_sid, lock=True)
    if progress:
        progress.total_points += ach.points
        level, _, _, _ = compute_level(progress.total_points)
        progress.level = level
        progress.save(update_fields=["total_points", "level", "updated_at"])

    return _serialize_achievement(ach, unlocked_at=obj.unlocked_at)


def _compute_config_signature(appliances: List[Dict[str, Any]], psh: Any, autonomy_days: Any, battery_type: str, panel_model: str) -> str:
    canonical = {
        "appliances": [
            {
                "name": str(a.get("name", "")),
                "power_w": str(a.get("power_w", "")),
                "quantity": int(a.get("quantity", 1)),
                "usage_hours": str(a.get("usage_hours", "")),
            }
            for a in appliances
        ],
        "psh": str(psh),
        "autonomy_days": str(autonomy_days),
        "battery_type": str(battery_type),
        "panel_model": str(panel_model),
    }
    raw = json.dumps(canonical, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:32]


def _extract_category_slugs(validated_appliances: List[Dict[str, Any]]) -> List[str]:
    appliance_ids = [str(a["appliance_id"]) for a in validated_appliances if a.get("appliance_id")]
    if not appliance_ids:
        return []
    slugs = set()
    for app in Appliance.objects.filter(id__in=appliance_ids).select_related("category"):
        if app.category and app.category.slug:
            slugs.add(app.category.slug)
        elif app.category_name:
            slugs.add(app.category_name)
    return sorted(slugs)


@transaction.atomic
def evaluate_calculation_achievements(
    *,
    user=None,
    session_id: Optional[str] = None,
    validated_appliances: List[Dict[str, Any]],
    calc_result: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """
    Evaluate and idempotently unlock calculation-related achievements.
    Prevents farming by tracking distinct configuration signatures.
    """
    auth_user, clean_sid = _normalize_owner(user, session_id)
    if auth_user is None and not clean_sid:
        return []

    progress = get_or_create_progress(user=auth_user, session_id=clean_sid, lock=True)
    if not progress:
        return []

    solar = calc_result.get("solar", {})
    battery = calc_result.get("battery", {})
    signature = _compute_config_signature(
        validated_appliances,
        solar.get("psh", ""),
        battery.get("autonomy_days", ""),
        battery.get("battery_type", ""),
        solar.get("panel_model_name", ""),
    )

    is_new_config = bool(progress.last_config_signature and progress.last_config_signature != signature)
    if is_new_config:
        progress.has_compared_configs = True
    progress.last_config_signature = signature
    progress.calculations_count += 1

    if len(validated_appliances) >= 2:
        progress.has_configured_appliances = True
    if (solar.get("panel_count") or 0) >= 1:
        progress.has_valid_panel_rec = True

    new_cats = _extract_category_slugs(validated_appliances)
    existing_cats = set(progress.explored_categories or [])
    existing_cats.update(new_cats)
    progress.explored_categories = sorted(existing_cats)
    progress.save()

    newly_unlocked: List[Dict[str, Any]] = []

    def _try(code: str):
        unlocked = unlock_achievement(code, user=auth_user, session_id=clean_sid)
        if unlocked:
            newly_unlocked.append(unlocked)

    _try("first_calculation")
    if progress.has_configured_appliances:
        _try("first_appliance_config")
    if len(progress.explored_categories) >= 3:
        _try("multi_category_explorer")
    if progress.has_valid_panel_rec:
        _try("solar_panel_matched")
    if progress.has_compared_configs:
        _try("config_comparator")
    if progress.calculations_count >= 3 and progress.has_compared_configs:
        _try("system_refiner")

    return newly_unlocked


@transaction.atomic
def evaluate_card_created_achievements(*, user=None, session_id: Optional[str] = None) -> List[Dict[str, Any]]:
    auth_user, clean_sid = _normalize_owner(user, session_id)
    if auth_user is None and not clean_sid:
        return []
    progress = get_or_create_progress(user=auth_user, session_id=clean_sid, lock=True)
    if progress:
        progress.cards_created_count += 1
        progress.save(update_fields=["cards_created_count", "updated_at"])
    unlocked = unlock_achievement("energy_card_created", user=auth_user, session_id=clean_sid)
    return [unlocked] if unlocked else []


@transaction.atomic
def evaluate_card_shared_achievements(*, user=None, session_id: Optional[str] = None) -> List[Dict[str, Any]]:
    auth_user, clean_sid = _normalize_owner(user, session_id)
    if auth_user is None and not clean_sid:
        return []
    progress = get_or_create_progress(user=auth_user, session_id=clean_sid, lock=True)
    if progress:
        progress.cards_shared_count += 1
        progress.save(update_fields=["cards_shared_count", "updated_at"])
    unlocked = unlock_achievement("energy_card_shared", user=auth_user, session_id=clean_sid)
    return [unlocked] if unlocked else []


def get_unlocked_achievement_codes(user=None, session_id: Optional[str] = None) -> List[str]:
    auth_user, clean_sid = _normalize_owner(user, session_id)
    if auth_user is not None:
        return list(
            UserAchievement.objects.filter(user=auth_user, achievement__is_active=True)
            .values_list("achievement__code", flat=True)
        )
    if clean_sid:
        return list(
            UserAchievement.objects.filter(user__isnull=True, session_id=clean_sid, achievement__is_active=True)
            .values_list("achievement__code", flat=True)
        )
    return []


def get_progress_summary(user=None, session_id: Optional[str] = None) -> Dict[str, Any]:
    """Return complete gamification progress, level, and achievement list."""
    ensure_default_achievements()
    auth_user, clean_sid = _normalize_owner(user, session_id)

    progress = get_or_create_progress(user=auth_user, session_id=clean_sid, lock=False) if (auth_user or clean_sid) else None
    total_points = progress.total_points if progress else 0
    level, level_key, next_level_points, progress_pct = compute_level(total_points)

    unlocked_map: Dict[str, Any] = {}
    if auth_user is not None:
        for ua in UserAchievement.objects.filter(user=auth_user).select_related("achievement"):
            unlocked_map[ua.achievement.code] = ua.unlocked_at
    elif clean_sid:
        for ua in UserAchievement.objects.filter(user__isnull=True, session_id=clean_sid).select_related("achievement"):
            unlocked_map[ua.achievement.code] = ua.unlocked_at

    achievements = [
        _serialize_achievement(ach, unlocked_at=unlocked_map.get(ach.code))
        for ach in Achievement.objects.filter(is_active=True).order_by("display_order", "code")
    ]

    return {
        "total_points": total_points,
        "level": level,
        "level_key": level_key,
        "next_level_points": next_level_points,
        "progress_pct": progress_pct,
        "calculations_count": progress.calculations_count if progress else 0,
        "cards_created_count": progress.cards_created_count if progress else 0,
        "cards_shared_count": progress.cards_shared_count if progress else 0,
        "explored_categories_count": len(progress.explored_categories) if progress and progress.explored_categories else 0,
        "unlocked_count": sum(1 for a in achievements if a["unlocked"]),
        "total_achievements": len(achievements),
        "achievements": achievements,
        "environmental_metrics": get_environmental_metrics(),
    }


def handle_level_up_notification(
    *,
    user=None,
    session_id: Optional[str] = None,
    previous_level: int,
    progress_summary: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Detect level-up transition and persist a deduplicated Notification for authenticated users.
    Returns level_up metadata dict to attach to gamification payload.
    """
    new_level = int(progress_summary.get("level") or 1)
    level_key = str(progress_summary.get("level_key") or "solar_explorer")
    leveled_up = new_level > int(previous_level or 1)

    if leveled_up and user is not None:
        from apps.notifications.models import Notification
        from apps.notifications.services import create_notification

        dedup_link = f"/dashboard?level={new_level}"
        already_sent = Notification.objects.filter(
            recipient=user,
            notification_type="system",
            link=dedup_link,
        ).exists()
        if not already_sent:
            create_notification(
                recipient=user,
                title=f"ارتقای سطح به سطح {new_level}",
                message="تبریک! سطح شما در AbarEnergy ارتقا پیدا کرد. دستاوردهای خود را در حساب کاربری مشاهده کنید.",
                notification_type="system",
                link=dedup_link,
            )

    return {
        "leveled_up": leveled_up,
        "previous_level": int(previous_level or 1),
        "new_level": new_level,
        "level_key": level_key,
    }
