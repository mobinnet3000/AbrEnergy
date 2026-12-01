# Phase 19.3 — Engineering Decisions, Formulas & Unresolved Questions

> **Audit Rule:** This document strictly separates **approved/implemented formulas**, **deferred engineering decisions**, **unverified PSH/zone data**, and **client/product policy questions**. No unapproved formulas or coefficients were introduced or altered.

---

## 1. Approved Engineering Formulas (Verified in Source Code)

All approved formulas are implemented using Python `decimal.Decimal` arithmetic (`ROUND_HALF_UP` to 2 decimal places via `quantize_2`) in [services.py](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/services.py#L39-L380):

1. **Daily Electrical Energy ($E$):**
   $$E = \sum_{i=1}^{n} (P_i \times Q_i \times H_i) \quad [\text{Wh/day}]$$
   - Constraints enforced: $P_i > 0$, $1 \le Q_i \le 1000$ (`MAX_APPLIANCE_QUANTITY = 1000` protective guard), $0.01 \le H_i \le 24.00$ (further bounded by catalog `min_daily_hours` / `max_daily_hours`).

2. **Required PV Array Capacity ($P$):**
   $$P = \frac{E}{\text{PSH} \times 0.76} \quad [\text{W}]$$
   - Constant: `SOLAR_PERFORMANCE_COEFFICIENT = Decimal("0.76")`.
   - Constraint: $\text{PSH} > 0$.

3. **Recommended Panel Count & Actual Installed Array Capacity:**
   $$\text{Panel Count} = \left\lceil \frac{P}{P_{\text{panel}}} \right\rceil$$
   $$P_{\text{actual}} = \text{Panel Count} \times P_{\text{panel}} \quad [\text{W}]$$
   - Uses unrounded `power_w` before ceiling (`math.ceil(p_dec / prated_dec)`), avoiding premature rounding error.
   - Default panel: `AE-620M` (`DEFAULT_PANEL_RATED_POWER_W = Decimal("620.00")`), or admin-configured active `SolarPanel` (`is_default=True` / selected `panel_id`).

4. **Battery Bank Capacity ($B$):**
   $$B = \frac{1.25 \times E \times D}{V} \quad [\text{Ah}]$$
   - Constant: `BATTERY_SAFETY_COEFFICIENT = Decimal("1.25")`.
   - Nominal voltage strictly mapped by chemistry (`BATTERY_NOMINAL_VOLTAGES`):
     - `lithium`: $V = 48\text{ V}$
     - `lead_acid`: $V = 12\text{ V}$
   - Nominal energy: $E_{\text{battery}} = (1.25 \times E \times D) / 1000\ [\text{kWh}]$.

### Legacy Formula Note (`POST /api/v1/calculator/off-grid/`)
- In [calculator.py](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/calculator/calculator.py#L22-L79), `calculate_off_grid` remains active **only** when `POST /api/v1/calculator/off-grid/` is called **without** an `appliances` array. It uses legacy unapproved constants (`PANEL_EFFICIENCY = 0.85`, `550W`, `DOD`, hardcoded `48V`, and IRR cost/ROI estimates). Any call containing `appliances` is delegated to `solar_calculate`.

### Precision & Minor Consistency Notes Observed
- `solar_calculate` (`views/calculator.py#L43-L63`) accepts an optional `panel_rated_power_w` when `panel_id` is omitted, which overrides the default panel's wattage while leaving `panel_model_name = "AE-620M"` unchanged in the response.
- `pdf_service.py` formats `bat_ah` to 1 decimal place in the KPI box (`112.5 Ah`, line 311) and 2 decimal places in the battery table (`112.50 Ah`, line 486).
- `LiveEnergySummary.tsx` uses `Math.round(power * qty * hours)` per appliance before summing, whereas backend `services.py` uses `quantize_2` (`Decimal`, 2 decimal places), which can cause a $\le 1\text{ Wh}$ display discrepancy on fractional inputs.

---

## 2. Deferred Engineering Decisions (Require Engineering / Owner Sign-Off)

These items are intentionally **not implemented** and must not be guessed:

1. **Inverter Sizing & Motor Starting Surge:**
   - Requires approved diversity/coincidence factor ($k_d$), continuous-to-apparent power factor ($\cos\phi$), and motor inrush/starting surge multipliers for inductive loads (pumps, split ACs, evaporative coolers, compressors).
2. **Physical Battery Count & String Configuration:**
   - Current output stops at aggregate `Ah` and `kWh` at 48V (Lithium) / 12V (Lead-Acid). Computing physical battery unit count requires approved cell/module ratings (e.g., 12V 100Ah/200Ah blocks, 48V rack modules), series/parallel limits, and usable DoD rules.
3. **On-Grid & Hybrid System Sizing Formulas:**
   - `CalculationHistory.SYSTEM_TYPE_CHOICES` lists `on_grid`, `off_grid`, `hybrid`, but the Phase 13–18 engine hardcodes `system_type="off_grid"` (`views/calculator.py#L105`). On-grid (bill/roof-area/export-limit) and hybrid (critical-load + grid-assist) formulas are undefined.
4. **Environmental Factors (CO₂ Avoided & Zagros Oak Equivalent):**
   - Controlled by `EnvironmentalFactor` (`environmental.py`). Only records with `status='VERIFIED'` and `is_verified=True` activate metrics. Currently `UNAVAILABLE` because:
     - Official Iran grid CO₂ emission factor ($\text{kg CO}_2/\text{kWh}$) is unapproved.
     - Age-15 *Quercus brantii* Lindl. (Zagros Oak) annual CO₂ uptake rate lacks a validated peer-reviewed age-specific model.
5. **Financial Cost & ROI Modeling:**
   - `CalculationHistory.estimated_cost` and `roi_years` are saved as `0` in `solar_calculate` (`views/calculator.py#L110-L111`); tariff/BOM pricing rules remain deferred.

---

## 3. PSH, Cities & Solar Zones Uncertainties

Verified in `city_import_service.py`, `seed_calculator_foundation.py`, and `docs/reports/phase-18.3/engineering-decisions.md`:

| Item | Verified Current State | Unresolved Issue Requiring Owner Approval |
| :--- | :--- | :--- |
| **City Dataset (`City`)** | 1,123 cities across 31 provinces imported from `Iran-Cities - PSH.xlsx` (Sheet `DB`), with 236 distinct `City.psh` values (range ~`3.78`–`6.94`), `optimum_tilt`, `average_temperature`, `latitude`, `longitude`. | Confirm whether exact per-city `City.psh` remains authoritative over zone representative `psh_value` in all flows (currently frontend sets `psh` from `City.psh`). |
| **Solar Zones (`SolarZone`)** | 4 preliminary zones seeded from handwritten reference (`6.jpg`): `zone_1` (`6.50`, `min 6.40..max 7.00`), `zone_2` (`6.50`, `min 6.10..max 6.39`), `zone_3` (`6.00`, `min 5.60..max 6.09`), `zone_4` (`5.50`, `min 3.50..max 5.59`). | **Unresolved Conflict:** `zone_1` and `zone_2` **both have `psh_value = 6.50`** despite having different PSH ranges (`6.40–7.00` vs `6.10–6.39`). Must be corrected or clarified by owner. |
| **City-to-Zone Mapping** | Source Excel (`Iran-Cities - PSH.xlsx`) has **no zone column**. In Phase 18.3 DB audit, preliminary auto-range assignment mapped 320 / 323 / 302 / 178 cities to zones 1–4, while `auto_assign_preliminary_zones=False` by default in `city_import_service.py`. | **Not engineering-approved:** The owner must confirm whether PSH range thresholds (`min_psh..max_psh`) or an official geographic/climatic map governs city-to-zone assignment. |
| **Manual PSH Override After City Selection** | Frontend `calculator/page.tsx` allows editing `psh` after selecting a city without clearing `selectedCityData`. | Decide whether editing `psh` manually should clear `city` or flag the calculation as custom PSH so analytics (`CalculationHistory.city`) is not polluted with mismatched city/PSH pairs. |

---

## 4. Product & Compliance Decisions Requiring Client Approval

1. **Anonymous Calculation Threshold Before Registration (Area I):**
   - Should guests have unlimited anonymous calculations, or a configurable limit (e.g., N calculations, or gating PDF/Energy Card/History behind registration)?
   - Should registration require a verified/unverified Iranian mobile number (`09xxxxxxxxx`), or remain email-only?
   - Upon login/register, should prior anonymous `CalculationHistory`, `EnergyCard`, and `UserProgress` remain isolated (current Phase 18.4 security posture) or be explicitly claimed/migrated with user consent?
2. **SMS/OTP Verification Provider (Area G):**
   - Which SMS/OTP gateway should be integrated to transition `EnergyCard.phone_verified` from `False` to `True`, and should OTP verification be required before publishing a public Energy Card?
3. **Energy Card Share Token Expiration & Data Retention Policy (Area G):**
   - Should `EnergyCardShareToken` have a TTL (e.g., 30/90/365 days), or remain non-expiring until revoked?
   - What retention periods (`anon_session_days`, `unverified_phone_days`, `revoked_token_days`, `activity_log_days`) should be configured for `cleanup_expired_data`?
4. **Admin City Import Deployment Mechanism (Area F):**
   - `DEFAULT_EXCEL_PATH` points to `E:\Ilia Jamali\prog\abar\calculator\Iran-Cities - PSH.xlsx`. For Linux/Docker production, should admins upload `.xlsx` files via `/admin/zones` instead of reading a hardcoded local path?
5. **Custom Appliance Policy (Area A):**
   - Confirm keeping custom/quick-add appliances (`is_custom: true`) permanently for public users, or restricting to catalog-only items.
