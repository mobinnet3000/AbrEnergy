import uuid
from decimal import Decimal
from django.db import models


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

    def __str__(self):
        return f"Calc: {self.city or 'Unspecified'} - {self.system_type} ({self.created_at})"


class ApplianceCategory(models.Model):
    """
    Appliance category (e.g. Lighting, Display, Refrigeration, Cooling, Household).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, verbose_name="Persian Name")
    name_en = models.CharField(max_length=100, blank=True, default="", verbose_name="English Name")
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
    description = models.TextField(blank=True, default="")
    image = models.ImageField(upload_to="calculator/appliances/", null=True, blank=True)
    image_url = models.CharField(max_length=500, blank=True, default="", help_text="External or media manager image URL")

    # Default consumption & usage (optional: if missing, admin can configure & record is flagged incomplete)
    default_power_w = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Default power consumption in Watts",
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
