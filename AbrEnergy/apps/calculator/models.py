import hashlib
import secrets
import uuid
from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.utils import timezone


class AnonymousSession(models.Model):
    """
    Server-side anonymous session for calculator history, Energy Cards, and gamification.
    Only the SHA-256 hash of the high-entropy cookie secret is stored at rest.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)
    last_seen_at = models.DateTimeField(auto_now=True)
    is_revoked = models.BooleanField(default=False, db_index=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    rotated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Anonymous Session"
        verbose_name_plural = "Anonymous Sessions"
        indexes = [
            models.Index(fields=["is_revoked", "expires_at"]),
        ]

    def __str__(self):
        status_label = "revoked" if self.is_revoked else "active"
        return f"AnonymousSession({self.id}, {status_label})"


class CalculationHistory(models.Model):
    BATTERY_TYPE_CHOICES = [
        ("lead_acid", "Lead Acid"),
        ("lithium", "Lithium"),
        ("tubular", "Tubular"),
    ]
    SYSTEM_TYPE_CHOICES = [
        ("on_grid", "On Grid"),
        ("off_grid", "Off Grid"),
        ("hybrid", "Hybrid"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        "users.User", on_delete=models.SET_NULL, null=True, blank=True,
        related_name="calculations",
    )
    session_id = models.CharField(max_length=255, null=True, blank=True, db_index=True)
    daily_consumption = models.DecimalField(max_digits=10, decimal_places=2, help_text="kWh/day")
    city = models.CharField(max_length=100, blank=True, default="")
    irradiation = models.DecimalField(max_digits=5, decimal_places=2, help_text="kWh/m²/day or PSH")
    battery_type = models.CharField(max_length=20, choices=BATTERY_TYPE_CHOICES)
    system_type = models.CharField(max_length=20, choices=SYSTEM_TYPE_CHOICES, default="off_grid")

    panel_capacity = models.DecimalField(max_digits=10, decimal_places=2, help_text="kW")
    panel_count = models.IntegerField(default=0)
    battery_capacity = models.DecimalField(max_digits=10, decimal_places=2, help_text="Ah")
    inverter_power = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="kW")
    estimated_cost = models.DecimalField(max_digits=15, decimal_places=0, default=0, help_text="IRR")
    roi_years = models.DecimalField(max_digits=5, decimal_places=1, default=0)

    appliances = models.JSONField(default=list, blank=True)
    autonomy_days = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    calculation_details = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Calculation History"
        verbose_name_plural = "Calculation Histories"
        indexes = [
            models.Index(fields=["-created_at"], name="calchist_created_at_idx"),
            models.Index(fields=["city"], name="calchist_city_idx"),
            models.Index(fields=["system_type"], name="calchist_sys_type_idx"),
            models.Index(fields=["battery_type"], name="calchist_bat_type_idx"),
        ]

    def __str__(self):
        return f"Calc: {self.city or 'Unspecified'} - {self.system_type} ({self.created_at})"


class ApplianceCategory(models.Model):
    """
    Appliance category (e.g. Lighting, Display, Refrigeration, Cooling, Household).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, verbose_name="Persian Name")
    name_en = models.CharField(max_length=100, blank=True, default="", verbose_name="English Name")
    name_ar = models.CharField(max_length=100, blank=True, default="", verbose_name="Arabic Name")
    slug = models.SlugField(max_length=120, unique=True, allow_unicode=True)
    icon = models.CharField(max_length=50, blank=True, default="", help_text="Lucide icon identifier or name")
    image = models.ImageField(upload_to="calculator/categories/", null=True, blank=True)
    display_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name = "Appliance Category"
        verbose_name_plural = "Appliance Categories"

    def __str__(self):
        return self.name


class Appliance(models.Model):
    """
    Admin-managed electrical appliance model.
    Serves as source of truth for calculator defaults and visual catalog.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category = models.ForeignKey(
        ApplianceCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appliances",
    )
    category_name = models.CharField(max_length=100, blank=True, default="", help_text="Custom or fallback category name")
    subcategory = models.CharField(max_length=100, blank=True, default="")
    name = models.CharField(max_length=150, verbose_name="Persian Name")
    name_en = models.CharField(max_length=150, blank=True, default="", verbose_name="English Name")
    name_ar = models.CharField(max_length=150, blank=True, default="", verbose_name="Arabic Name")
    description = models.TextField(blank=True, default="")
    image = models.ImageField(upload_to="calculator/appliances/", null=True, blank=True)
    image_url = models.CharField(max_length=500, blank=True, default="", help_text="External or media manager image URL")
    icon = models.CharField(max_length=50, blank=True, default="", help_text="Lucide or visual illustration identifier")

    # Default consumption & usage (optional: if missing, admin can configure & record is flagged incomplete)
    default_power_w = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Default power consumption in Watts",
    )
    default_quantity = models.PositiveIntegerField(
        default=1,
        help_text="Default appliance quantity",
    )
    default_daily_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Default daily operating hours (0.01 - 24.00)",
    )
    min_daily_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        default=Decimal("0.00"),
        help_text="Optional minimum recommended daily hours",
    )
    max_daily_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        default=Decimal("24.00"),
        help_text="Optional maximum recommended daily hours",
    )

    model_or_variant = models.CharField(
        max_length=100,
        blank=True,
        default="",
        help_text="Optional model or variant identifier",
    )
    is_active = models.BooleanField(default=True, db_index=True)
    display_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "-created_at"]
        verbose_name = "Appliance"
        verbose_name_plural = "Appliances"

    def __str__(self):
        return f"{self.name} ({self.default_power_w or '?'}W)"

    @property
    def is_complete(self) -> bool:
        """Indicates whether this record has all required default technical ratings configured."""
        return self.default_power_w is not None and self.default_daily_hours is not None

    @property
    def effective_category(self) -> str:
        if self.category:
            return self.category.name
        return self.category_name or "سایر"


class ApplianceVariant(models.Model):
    """
    Sub-variants of an appliance (e.g. 40W / 60W / LED bulb, or 8,000 / 12,000 BTU AC).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    appliance = models.ForeignKey(Appliance, on_delete=models.CASCADE, related_name="variants")
    name = models.CharField(max_length=150, verbose_name="Persian Variant Name")
    name_en = models.CharField(max_length=150, blank=True, default="", verbose_name="English Variant Name")
    name_ar = models.CharField(max_length=150, blank=True, default="", verbose_name="Arabic Variant Name")
    model_identifier = models.CharField(max_length=100, blank=True, default="", help_text="e.g. 40W, 100W, 8000 BTU")
    power_w = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Power consumption in Watts",
    )
    default_daily_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Default operating hours",
    )
    default_quantity = models.PositiveIntegerField(
        default=1,
        help_text="Default variant quantity",
    )
    min_daily_hours = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    max_daily_hours = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    image = models.ImageField(upload_to="calculator/variants/", null=True, blank=True)
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    display_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name = "Appliance Variant"
        verbose_name_plural = "Appliance Variants"

    def __str__(self):
        return f"{self.appliance.name} - {self.name} ({self.power_w or '?'}W)"

    @property
    def is_complete(self) -> bool:
        return self.power_w is not None


class SolarZone(models.Model):
    """
    Solar Radiation Zone based on Peak Sun Hours (PSH) classification.
    Allows admin to define solar zones, representative PSH values, and UI color codes.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=50, unique=True, help_text="Zone unique identifier, e.g. zone_1")
    name = models.CharField(max_length=100, verbose_name="Zone Name (e.g. زون ۱)")
    display_name = models.CharField(max_length=150, verbose_name="Display Name (e.g. زون ۱ - تابش خیلی بالا)")
    psh_value = models.DecimalField(max_digits=5, decimal_places=2, help_text="Representative PSH value (hours/day)")
    color = models.CharField(max_length=20, default="#10B981", help_text="Hex color code, e.g. #10B981")
    min_psh = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    max_psh = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    description = models.TextField(blank=True, default="")
    source_info = models.CharField(max_length=255, blank=True, default="Preliminary Reference")
    is_active = models.BooleanField(default=True, db_index=True)
    display_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "code"]
        verbose_name = "Solar Radiation Zone"
        verbose_name_plural = "Solar Radiation Zones"

    def __str__(self):
        return f"{self.display_name} ({self.psh_value} PSH)"


class Province(models.Model):
    """
    Iranian Province (استان).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True, verbose_name="Persian Province Name")
    name_en = models.CharField(max_length=100, blank=True, default="", verbose_name="English Province Name")
    slug = models.SlugField(max_length=120, unique=True, allow_unicode=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Province"
        verbose_name_plural = "Provinces"

    def __str__(self):
        return self.name


class City(models.Model):
    """
    Iranian City with verified geographic and solar irradiation PSH data.
    Linked to province and optionally assigned to a Solar Radiation Zone.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    province = models.ForeignKey(Province, on_delete=models.CASCADE, related_name="cities")
    name = models.CharField(max_length=150, verbose_name="Persian City Name")
    name_en = models.CharField(max_length=150, blank=True, default="", verbose_name="English City Name")
    slug = models.SlugField(max_length=180, blank=True, default="", allow_unicode=True)
    latitude = models.CharField(max_length=50, blank=True, default="")
    longitude = models.CharField(max_length=50, blank=True, default="")
    psh = models.DecimalField(max_digits=5, decimal_places=2, help_text="Verified Peak Sun Hours (PSH)")
    average_temperature = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    optimum_tilt = models.IntegerField(null=True, blank=True)
    zone = models.ForeignKey(
        SolarZone,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cities",
    )
    source_info = models.CharField(max_length=255, default="Iran-Cities - PSH.xlsx (Sheet DB)")
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["province__name", "name"]
        unique_together = [("province", "name")]
        verbose_name = "City"
        verbose_name_plural = "Cities"

    def __str__(self):
        return f"{self.name} ({self.province.name}) - PSH: {self.psh}"


class SolarPanel(models.Model):
    """
    Admin-managed Solar Panel model for solar calculator recommendations.
    Initial reference panel: 620W (AbarEnergy standard).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150, verbose_name="Persian Name / Title", default="پنل مونوکریستال ۶۲۰ وات")
    name_en = models.CharField(max_length=150, blank=True, default="", verbose_name="English Name")
    name_ar = models.CharField(max_length=150, blank=True, default="", verbose_name="Arabic Name")
    model_name = models.CharField(max_length=100, verbose_name="Model / SKU", default="AE-620M")
    brand = models.CharField(max_length=100, default="AbarEnergy", verbose_name="Brand")
    rated_power_w = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=Decimal("620.00"),
        help_text="Rated power in Watts (must be > 0)",
    )
    description = models.TextField(blank=True, default="")
    efficiency_pct = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Module efficiency percentage (optional)",
    )
    product = models.ForeignKey(
        "products.Product",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="calculator_panels",
        help_text="Optional link to products catalog item",
    )
    is_active = models.BooleanField(default=True, db_index=True)
    is_default = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Designates this panel as the default reference panel for the solar calculator",
    )
    display_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "-rated_power_w", "name"]
        verbose_name = "Solar Panel"
        verbose_name_plural = "Solar Panels"

    def __str__(self):
        return f"{self.name} ({self.brand} {self.model_name}) - {self.rated_power_w}W"

    def clean(self):
        if self.rated_power_w is not None and self.rated_power_w <= Decimal("0"):
            raise ValidationError({"rated_power_w": "توان نامی پنل باید عددی بزرگتر از صفر باشد."})

    def save(self, *args, **kwargs):
        self.clean()
        if self.is_default:
            SolarPanel.objects.filter(is_default=True).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)

    @classmethod
    def get_default_panel(cls):
        """Retrieve the active default panel, or fallback to first active panel or default 620W object."""
        try:
            panel = cls.objects.filter(is_active=True, is_default=True).first()
            if panel:
                return panel
            panel = cls.objects.filter(is_active=True).first()
            if panel:
                return panel
        except Exception:
            pass
        return cls(
            name="پنل مونوکریستال ۶۲۰ وات",
            model_name="AE-620M",
            brand="AbarEnergy",
            rated_power_w=Decimal("620.00"),
            is_active=True,
            is_default=True,
        )


def generate_share_token() -> str:
    """Generate a cryptographically secure, URL-safe, unguessable public share token."""
    return secrets.token_urlsafe(32)


def hash_share_token(raw_token: str) -> str:
    """Compute SHA-256 hex digest of a raw share token for at-rest storage."""
    return hashlib.sha256((raw_token or "").encode("utf-8")).hexdigest()


class EnergyCard(models.Model):
    """
    Personalized, shareable summary of a server-verified solar calculation (Phase 18).
    Private fields (phone_number, consents, internal IDs) are never exposed via public serializers.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    calculation = models.ForeignKey(
        CalculationHistory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="energy_cards",
    )
    user = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="energy_cards",
    )
    session_id = models.CharField(max_length=255, null=True, blank=True, db_index=True)

    # Approved public card snapshot fields
    display_name = models.CharField(max_length=120, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    province = models.CharField(max_length=100, blank=True, default="")
    panel_count = models.PositiveIntegerField(default=0)
    panel_model_name = models.CharField(max_length=100, blank=True, default="AE-620M")
    panel_rated_power_w = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal("620.00"))
    actual_array_capacity_w = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    actual_array_capacity_kw = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    battery_type = models.CharField(
        max_length=20,
        choices=CalculationHistory.BATTERY_TYPE_CHOICES,
        default="lithium",
    )
    battery_capacity_ah = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    battery_energy_kwh = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    daily_consumption_wh = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    daily_consumption_kwh = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    psh = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("0.00"))
    autonomy_days = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal("1.00"))
    calculated_at = models.DateTimeField(default=timezone.now)
    unlocked_achievement_codes = models.JSONField(default=list, blank=True)

    # Privacy, Phone Collection & Explicit Consent (never exposed publicly)
    phone_number = models.CharField(max_length=15, blank=True, default="")
    phone_verified = models.BooleanField(
        default=False,
        help_text="Explicitly False when collected without an active OTP/SMS verification provider.",
    )
    phone_consent = models.BooleanField(default=False)
    phone_consent_at = models.DateTimeField(null=True, blank=True)
    sharing_consent = models.BooleanField(default=False)
    sharing_consent_at = models.DateTimeField(null=True, blank=True)
    consent_version = models.CharField(max_length=32, blank=True, default="")
    revoked_consent_at = models.DateTimeField(null=True, blank=True)
    is_public = models.BooleanField(default=False, db_index=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Energy Card"
        verbose_name_plural = "Energy Cards"
        indexes = [
            models.Index(fields=["user", "-created_at"]),
            models.Index(fields=["session_id", "-created_at"]),
            models.Index(fields=["-created_at"], name="energycard_created_at_idx"),
        ]

    def __str__(self):
        label = self.display_name or self.city or "Solar System"
        return f"EnergyCard({label} - {self.panel_count}x {self.panel_model_name})"


class EnergyCardShareToken(models.Model):
    """
    Revocable, unguessable public share token for an EnergyCard.
    Only the SHA-256 hash of the raw token is persisted at rest.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    card = models.ForeignKey(EnergyCard, on_delete=models.CASCADE, related_name="share_tokens")
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    last_accessed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Energy Card Share Token"
        verbose_name_plural = "Energy Card Share Tokens"
        constraints = [
            models.UniqueConstraint(
                fields=["card"],
                condition=Q(is_active=True),
                name="uniq_active_share_token_per_card",
            ),
        ]

    def __str__(self):
        status_label = "active" if self.is_active else "revoked"
        return f"ShareToken({self.card_id}, {status_label})"


class Achievement(models.Model):
    """
    Admin-managed gamification achievement definition (Phase 18).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.SlugField(max_length=64, unique=True)
    title_fa = models.CharField(max_length=150)
    title_en = models.CharField(max_length=150, blank=True, default="")
    title_ar = models.CharField(max_length=150, blank=True, default="")
    description_fa = models.TextField(blank=True, default="")
    description_en = models.TextField(blank=True, default="")
    description_ar = models.TextField(blank=True, default="")
    icon = models.CharField(max_length=50, default="award", help_text="Lucide icon identifier")
    category = models.CharField(max_length=40, default="calculator", db_index=True)
    points = models.PositiveIntegerField(default=25)
    display_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "code"]
        verbose_name = "Achievement"
        verbose_name_plural = "Achievements"

    def __str__(self):
        return f"{self.code} ({self.points} pts)"


class UserAchievement(models.Model):
    """
    Idempotent record of an unlocked achievement for an authenticated user or anonymous session.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        "users.User",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="calculator_achievements",
    )
    session_id = models.CharField(max_length=255, null=True, blank=True, db_index=True)
    achievement = models.ForeignKey(
        Achievement,
        on_delete=models.CASCADE,
        related_name="user_unlocks",
    )
    unlocked_at = models.DateTimeField(auto_now_add=True)
    context_data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-unlocked_at"]
        verbose_name = "User Achievement"
        verbose_name_plural = "User Achievements"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "achievement"],
                condition=Q(user__isnull=False),
                name="uniq_user_calculator_achievement",
            ),
            models.UniqueConstraint(
                fields=["session_id", "achievement"],
                condition=Q(user__isnull=True, session_id__isnull=False),
                name="uniq_session_calculator_achievement",
            ),
        ]

    def __str__(self):
        owner = self.user.email if self.user else f"session:{self.session_id}"
        return f"{owner} -> {self.achievement.code}"


class UserProgress(models.Model):
    """
    Server-authoritative gamification progress and level state for a user or anonymous session.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        "users.User",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="calculator_progress",
    )
    session_id = models.CharField(max_length=255, null=True, blank=True, unique=True)
    total_points = models.PositiveIntegerField(default=0)
    level = models.PositiveIntegerField(default=1)
    calculations_count = models.PositiveIntegerField(default=0)
    cards_created_count = models.PositiveIntegerField(default=0)
    cards_shared_count = models.PositiveIntegerField(default=0)
    explored_categories = models.JSONField(default=list, blank=True)
    has_configured_appliances = models.BooleanField(default=False)
    has_valid_panel_rec = models.BooleanField(default=False)
    has_compared_configs = models.BooleanField(default=False)
    last_config_signature = models.CharField(max_length=128, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "User Progress"
        verbose_name_plural = "User Progress"

    def __str__(self):
        owner = self.user.email if self.user else f"session:{self.session_id}"
        return f"Progress({owner}, L{self.level}, {self.total_points} pts)"


class EnvironmentalFactor(models.Model):
    """
    Versioned, scientifically traceable environmental & Zagros Oak (Quercus brantii Lindl.)
    carbon modeling configuration (Phase 18.3).
    Only records with status='VERIFIED' and is_verified=True are used in production calculations.
    """

    STATUS_CHOICES = [
        ("VERIFIED", "Verified"),
        ("PROVISIONAL", "Provisional"),
        ("UNAVAILABLE", "Unavailable"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    version = models.CharField(max_length=32, default="v1.0")
    is_active = models.BooleanField(default=True, db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="UNAVAILABLE", db_index=True)
    is_verified = models.BooleanField(default=False, db_index=True)

    # Reference tree parameters (fixed to 15-year-old Quercus brantii Lindl.)
    reference_tree_species = models.CharField(max_length=120, default="Quercus brantii Lindl.")
    reference_tree_age_years = models.PositiveIntegerField(default=15)
    annual_biomass_increment_kg = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    carbon_fraction = models.DecimalField(max_digits=6, decimal_places=4, null=True, blank=True)
    annual_co2_absorption_kg = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)

    # Iran electricity grid CO2 emission factor
    co2_emission_factor_kg_per_kwh = models.DecimalField(max_digits=8, decimal_places=4, null=True, blank=True)

    # Scientific provenance & traceability
    source_title = models.CharField(max_length=500, blank=True, default="")
    authors = models.CharField(max_length=500, blank=True, default="")
    publication_year = models.PositiveIntegerField(null=True, blank=True)
    journal = models.CharField(max_length=255, blank=True, default="")
    doi = models.CharField(max_length=128, blank=True, default="")
    methodology = models.TextField(blank=True, default="")
    geographical_scope = models.CharField(max_length=255, blank=True, default="")
    age_range = models.CharField(max_length=100, blank=True, default="")
    growth_form = models.CharField(max_length=100, blank=True, default="")
    uncertainty = models.JSONField(default=dict, blank=True)
    valid_from = models.DateField(null=True, blank=True)
    approved_by = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_environmental_factors",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_verified", "-valid_from", "-created_at"]
        verbose_name = "Environmental Factor"
        verbose_name_plural = "Environmental Factors"

    def __str__(self):
        return f"EnvFactor({self.reference_tree_species} {self.reference_tree_age_years}y | {self.status} | {self.version})"

