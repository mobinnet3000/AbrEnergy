# Phase 18.1 Privacy, Phone Collection & Data Retention Decisions

## 1. Verification Status (`phone_verified=False`)
- No SMS or OTP provider is configured in `AbrEnergy`.
- `EnergyCard.phone_verified` is **strictly `False`** in all code paths (`default=False` on the model and explicitly set to `False` in `publish_energy_card` and `download_energy_card_png`).
- The UI consent checkbox explicitly discloses that SMS/OTP verification is inactive and the phone number is stored as unverified.

## 2. Phone Collection & Consent Audit
1. **When is the phone number collected and stored?**
   - Only when the user submits `POST /api/v1/calculator/cards/<id>/publish/` or `POST /api/v1/calculator/cards/<id>/download/`.
   - Stored in `EnergyCard.phone_number` alongside `phone_consent=True`, `phone_consent_at`, and `phone_verified=False`.
2. **Is a phone number technically required to render the private PNG?**
   - **No.** `render_energy_card_png(card, ...)` only reads engineering snapshot fields (`display_name`, `city`, `panel_count`, etc.). Requiring `phone_number` on `/download/` is a product lead-capture gate, not a technical requirement.
3. **Is a phone number technically required to publish a public card?**
   - **No.** Generating a public `EnergyCardShareToken` does not technically require a phone number; it is enforced as a product lead-capture gate.
4. **Are phone collection consent and public sharing consent independent?**
   - **Yes.** `EnergyCard` persists `phone_consent` + `phone_consent_at` separately from `sharing_consent` + `sharing_consent_at`. Downloading a private PNG requires only `phone_consent=True` and leaves `is_public=False` and `sharing_consent=False`.
5. **Can a user have a private Energy Card without publishing it?**
   - **Yes.** `POST /api/v1/calculator/cards/` creates the `EnergyCard` with `is_public=False` and no phone number required, allowing full in-modal preview.
6. **Under what conditions can a phone number be deleted?**
   - Currently there is **no self-service user endpoint** to delete an `EnergyCard` or clear `phone_number` (only Django Admin or direct database deletion can remove it).
7. **Is the phone number logged in `ActivityLog` or other logs?**
   - **No.** `log_activity` in `energy_card.py` records only `{"is_public": True, "sharing_consent": True, "phone_verified": False}` (and `{"is_public": False}` / `{"regenerated": True}`). `phone_number` is not written to `ActivityLog`.

## 3. Open Product / Legal Decisions (No Arbitrary Retention Set)
1. **Data Retention & Purge Policy**: How long should unverified `EnergyCard.phone_number` records be retained before automated anonymization or deletion? *(Requires legal/product sign-off; no arbitrary TTL implemented.)*
2. **Self-Service Erasure Endpoint**: Should users (authenticated or anonymous session owners) have a `DELETE /api/v1/calculator/cards/<id>/` or `DELETE .../phone/` endpoint to erase their phone number on demand?
3. **Lead-Capture Gate on PNG Download**: Should private PNG download remain gated behind phone collection, or be allowed without a phone number?
4. **SMS / OTP Provider Integration**: Selection and credentials for an Iranian SMS/OTP gateway before `phone_verified` can ever become `True`.
5. **Anonymous Session Cookie vs. `X-Session-ID`**: Whether to migrate from `localStorage` + `X-Session-ID` to a server-signed `HttpOnly` cookie.
6. **Environmental Metrics**: Official regulatory approval of grid CO2, tree-equivalent, and fuel-savings factors (remains `available: False`).
