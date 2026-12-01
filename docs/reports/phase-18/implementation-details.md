# Phase 18 — Implementation Details

## 1. Backend Architecture (`AbrEnergy/apps/calculator/`)

### Models (`models.py` + `migrations/0007_achievement_energycard_energycardsharetoken_and_more.py`)
- **`EnergyCard`**: Stores server-verified snapshot of a `CalculationHistory`, optional `user` / `session_id`, privacy & consent fields (`phone_number`, `phone_verified=False`, `phone_consent`, `phone_consent_at`, `sharing_consent`, `sharing_consent_at`, `is_public`), and `unlocked_achievement_codes`.
- **`EnergyCardShareToken`**: Stores `secrets.token_urlsafe(32)` tokens with `is_active`, `revoked_at`, and `last_accessed_at`.
- **`Achievement`**: Admin-managed localized achievement definitions (`code`, `title_fa/en/ar`, `description_fa/en/ar`, `icon`, `category`, `points`, `display_order`, `is_active`).
- **`UserAchievement`**: Idempotent unlock records with partial `UniqueConstraint`s for authenticated users (`uniq_user_calculator_achievement`) and anonymous sessions (`uniq_session_calculator_achievement`).
- **`UserProgress`**: Tracks `total_points`, `level`, `calculations_count`, `cards_created_count`, `cards_shared_count`, `explored_categories`, and `last_config_signature` (anti-farming hash).

### Services
- **`gamification.py`**:
  - 8 default achievements (`first_calculation`, `first_appliance_config`, `multi_category_explorer`, `solar_panel_matched`, `config_comparator`, `energy_card_created`, `energy_card_shared`, `system_refiner`).
  - 4 progression levels (`solar_explorer`, `energy_planner`, `solar_architect`, `clean_energy_pioneer`).
  - Idempotent server-side evaluation triggered by `solar_calculate`, `create_energy_card`, and `publish_energy_card`.
- **`card_image.py`**:
  - High-resolution `1200x675` PNG renderer using `Pillow`, `arabic_reshaper`, `python-bidi`, and `jdatetime`.

### API Endpoints (`api/v1/urls/__init__.py`)
- `POST /api/v1/calculator/cards/` — Create/retrieve Energy Card from `history_id` (ownership enforced).
- `GET /api/v1/calculator/cards/<uuid:pk>/` — Owner-only card detail.
- `POST /api/v1/calculator/cards/<uuid:pk>/publish/` — Validate phone + consents, issue token, unlock `energy_card_shared`.
- `POST /api/v1/calculator/cards/<uuid:pk>/revoke/` — Revoke active tokens and set `is_public=False`.
- `POST /api/v1/calculator/cards/<uuid:pk>/regenerate-token/` — Revoke old tokens and issue a new token.
- `POST /api/v1/calculator/cards/<uuid:pk>/download/` — Validate phone + phone consent, return `image/png`.
- `GET /api/v1/calculator/cards/public/<str:token>/` — Public read-only card endpoint (`CardPublicAnonRateThrottle`).
- `GET /api/v1/calculator/gamification/progress/` — Current user/session progress and achievement collection.
- `GET/POST/PATCH/DELETE /api/v1/calculator/admin/achievements/` — RBAC-protected (`IsCalculatorAdmin`) achievement management.

## 2. Frontend Architecture (`abr-energy-frontend/src/`)

- **`api/axios.ts`**: Persists `abarenergy_session_id` in `localStorage` and attaches `X-Session-ID` header.
- **`api/calculator.ts`**: Added Phase 18 types and `energyCardApi` / `adminAchievementsApi`.
- **`components/calculator/QrCodeSvg.tsx`**: Zero-dependency pure-TypeScript QR Code SVG generator (Versions 1–6, Byte mode, Reed-Solomon Error Correction L).
- **`components/calculator/EnergyCardVisual.tsx`**: Responsive, RTL/LTR-aware AbarEnergy emerald/gold Energy Card component.
- **`components/calculator/EnergyCardModal.tsx`**: Glassmorphism preview, phone + consent form, PNG download, copy link, native share, revoke, and regenerate token controls.
- **`components/calculator/GamificationPanel.tsx`**: Level badge, progress bar, expandable achievement collection, and reduced-motion-safe celebration banner.
- **`app/[locale]/(public)/energy-card/[token]/page.tsx`**: Public read-only Energy Card page.
- **`app/[locale]/admin/achievements/page.tsx`**: Admin CRUD UI for achievement definitions.
- **`locales/{fa,en,ar}.json`**: Complete Persian, English, and Arabic translations.

## 3. Preserved Engineering Integrity (Phases 13–17)

No changes were made to `AbrEnergy/apps/calculator/services.py` engineering formulas (`E = P × Q × h`, `P = E / (PSH × 0.76)`, `B = (1.25 × E × D) / V`, `Panel Count = ceil(P / P_panel)`), `pdf_service.py`, or `SolarEngineeringCalculateSerializer` validation rules.
