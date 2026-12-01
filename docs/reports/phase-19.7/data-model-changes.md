# Phase 19.7 — Data Model Changes

## Modified File
`AbrEnergy/apps/calculator/models.py`

## Schema Additions
All additions follow the existing `name_en` field convention (`blank=True, default=""`) so existing rows are preserved with zero data loss and no speculative translations are fabricated:

| Model | Field Added | Definition |
|---|---|---|
| `ApplianceCategory` | `name_ar` | `models.CharField(max_length=100, blank=True, default="", verbose_name="Arabic Name")` |
| `Appliance` | `name_ar` | `models.CharField(max_length=150, blank=True, default="", verbose_name="Arabic Name")` |
| `ApplianceVariant` | `name_ar` | `models.CharField(max_length=150, blank=True, default="", verbose_name="Arabic Variant Name")` |
| `SolarPanel` | `name_en` | `models.CharField(max_length=150, blank=True, default="", verbose_name="English Name")` |
| `SolarPanel` | `name_ar` | `models.CharField(max_length=150, blank=True, default="", verbose_name="Arabic Name")` |

## Preserved Constraints & Defaults
- Existing `name` (Persian) and `name_en` fields on `ApplianceCategory`, `Appliance`, and `ApplianceVariant` are unchanged.
- `SolarPanel` model identifiers (`AE-620M`, `AE-550M`), `rated_power_w`, and `get_default_panel()` behavior are preserved.
- `Province`, `City`, `SolarZone`, `CalculationHistory`, and `EnergyCard` models are unchanged.
