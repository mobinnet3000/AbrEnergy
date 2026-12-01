# Phase 18 — Privacy, Consent, Phone Collection & Public Sharing Architecture

## 1. Phone Number Collection vs. Verification (Strict Distinction)

- **Repository Inspection Result**: No SMS gateway or OTP verification provider exists in `AbrEnergy` (`apps/users`, `apps/notifications`, `config/settings`).
- **Implementation**:
  - Downloading a high-resolution PNG (`POST /api/v1/calculator/cards/<id>/download/`) or publishing a public share link (`POST /api/v1/calculator/cards/<id>/publish/`) requires an Iranian mobile number matching `^09\d{9}$` and explicit user consent (`phone_consent=True`).
  - `EnergyCard.phone_verified` is **always** stored as `False` (`default=False`, explicitly set to `False` on publish and download).
  - The UI consent checkbox explicitly informs the user that SMS/OTP verification is not currently active and the phone number is stored as unverified.
  - **Never** exposed in `PublicEnergyCardSerializer` or `EnergyCardOwnerSerializer` raw phone responses (`EnergyCardOwnerSerializer` only returns `phone_collected: bool` and `phone_verified: False`).

## 2. Explicit Consent Persistence

- `EnergyCard` records:
  - `phone_consent` (`BooleanField`) and `phone_consent_at` (`DateTimeField`)
  - `sharing_consent` (`BooleanField`) and `sharing_consent_at` (`DateTimeField`)
- Both `phone_consent=True` and `sharing_consent=True` are enforced server-side in `EnergyCardPublishSerializer` before setting `is_public=True` or issuing an `EnergyCardShareToken`.

## 3. Public Card Visibility & Serializer Allowlist

- `PublicEnergyCardSerializer` uses an explicit allowlist of non-sensitive fields:
  - `display_name`, `city`, `province`, `panel_count`, `panel_model_name`, `panel_rated_power_w`, `actual_array_capacity_w`, `actual_array_capacity_kw`, `battery_type`, `battery_capacity_ah`, `battery_energy_kwh`, `daily_consumption_wh`, `daily_consumption_kwh`, `psh`, `autonomy_days`, `calculated_at`, `unlocked_achievement_codes`, `unlocked_achievements`, `environmental_metrics` (`available: False`).
- **Explicitly Excluded**:
  - `phone_number`, `email`, internal `id`, `user`, `session_id`, `calculation_id`, and private `appliances` list.

## 4. Unguessable Tokens, Revocation & Regeneration

- `EnergyCardShareToken.token` is generated using `secrets.token_urlsafe(32)` (256 bits of cryptographic entropy).
- Public URLs (`/fa/energy-card/<token>`) never expose internal database UUIDs.
- **Revocation**: `POST /api/v1/calculator/cards/<id>/revoke/` marks all active tokens `is_active=False`, sets `revoked_at`, and sets `card.is_public=False`. Subsequent `GET /api/v1/calculator/cards/public/<token>/` returns `404 Not Found`.
- **Regeneration**: `POST /api/v1/calculator/cards/<id>/regenerate-token/` revokes all prior active tokens and creates a new token.
- **Audit Logging**: Authenticated publish, revoke, and regenerate actions are logged via `apps.core.services.log_activity`.

## 5. Rate Limiting & Anonymous Session Isolation

- `CardPublicAnonRateThrottle` (`card_public_anon`: `60/minute`) protects `GET /api/v1/calculator/cards/public/<token>/`.
- `CardActionAnonRateThrottle` (`card_action_anon`: `15/minute`) protects card creation, publishing, and PNG download.
- Anonymous users are scoped via a persistent client `X-Session-ID` header (`localStorage.getItem('abarenergy_session_id')`). Ownership checks verify that an anonymous session can only access/publish `CalculationHistory` and `EnergyCard` records created under the same `session_id` with `user_id=None`.

## 6. Environmental Impact Metrics (Unapproved Factors)

- Per `docs/reports/phase-13/assumptions-and-open-questions.md`, no official grid CO2 emission factor, tree-equivalent absorption factor, or fuel-savings coefficient is approved in the repository.
- Environmental metrics remain **disabled** (`environmental_metrics: { available: false, reason: "..." }`) and are explicitly marked unavailable in both the Energy Card UI and PNG export.

## 7. Unresolved Legal / Product Decisions

- **Data Retention Policy**: Retention duration and automated purge schedule for unverified `EnergyCard.phone_number` records require legal/product sign-off.
- **SMS / OTP Provider Selection**: Integration with an Iranian SMS provider (e.g., Kavenegar / Ghasedak) is deferred until credentials and product approval are provided.
- **Grid Emission Factors**: Official regulatory approval from Tavanir / SATBA is required before enabling CO2 or tree-equivalent metrics.
