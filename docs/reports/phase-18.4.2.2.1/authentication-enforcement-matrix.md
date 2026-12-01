# Phase 18.4.2.2.1 — Authentication Enforcement Matrix

**Audit Type:** Independent Read-Only Security Acceptance Audit  
**Global DRF Defaults (`AbrEnergy/config/settings/base.py`):**
- `DEFAULT_AUTHENTICATION_CLASSES`: `("apps.users.authentication.CookieJWTAuthentication",)`
- `DEFAULT_PERMISSION_CLASSES`: `("rest_framework.permissions.IsAuthenticated",)`

---

## 1. Global Authentication & Override Inspection

A repository-wide search for `authentication_classes` across `AbrEnergy/` (excluding migrations and tests) confirmed **zero** application views override `authentication_classes`.

- **Exception from library inheritance:** `CustomTokenObtainPairView` (inherits `TokenObtainPairView` -> `TokenViewBase`) and `CookieTokenRefreshView` (inherits `TokenRefreshView` -> `TokenViewBase`) inherit `authentication_classes = ()` and `permission_classes = ()` from `rest_framework_simplejwt.views.TokenViewBase`. Neither view relies on `request.user` (login authenticates via email/password; refresh authenticates via `abarenergy_refresh_token` cookie + `enforce_csrf`). Recorded as informational observation `FIND-03`.

---

## 2. Sensitive Endpoint Enforcement Matrix

| Endpoint | View / Module | Auth Class | Permission / Guard | Bearer Rejected? | Invalid Cookie Fallback? | Cookie+Bearer Conflict? |
|---|---|---|---|---|---|---|
| `GET/PATCH/DELETE /api/v1/users/me/` | `ProfileView` (`auth.py`) | `CookieJWTAuthentication` | `IsAuthenticated` + `AuthUserRateThrottle` + password check on `DELETE` | `401` | `401` (no fallback) | `401` (no identity switch) |
| `PUT/PATCH /api/v1/auth/password-change/` | `ChangePasswordView` (`auth.py`) | `CookieJWTAuthentication` | `IsAuthenticated` + `AuthUserRateThrottle` | `401` | `401` | `401` |
| `GET /api/v1/calculator/history/` | `CalculationHistoryView` (`calculator.py`) | `CookieJWTAuthentication` | `IsAuthenticated` (default!) | `401` | `401` | `401` |
| `POST /api/v1/calculator/calculate/` | `solar_calculate` (`calculator.py`) | `CookieJWTAuthentication` | `AllowAny` + `AnonymousSession` (unauthenticated) | `401` | `401` (no anon fallback) | `401` |
| `POST /api/v1/calculator/pdf/` | `export_calculation_pdf` (`calculator.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_history_ownership` when `history_id` used (`404` if not owner) | `401` | `401` | `401` |
| `POST /api/v1/calculator/cards/` | `create_energy_card` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_history_ownership` (`403` if not owner) | `401` | `401` | `401` |
| `GET/DELETE /api/v1/calculator/cards/<pk>/` | `get_energy_card` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_card_ownership` (`403` if not owner) | `401` | `401` | `401` |
| `POST /api/v1/calculator/cards/<pk>/publish/` | `publish_energy_card` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_card_ownership` + CSRF | `401` | `401` | `401` |
| `POST /api/v1/calculator/cards/<pk>/revoke/` | `revoke_energy_card` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_card_ownership` + CSRF | `401` | `401` | `401` |
| `POST /api/v1/calculator/cards/<pk>/regenerate-token/` | `regenerate_energy_card_token` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_card_ownership` + CSRF | `401` | `401` | `401` |
| `POST /api/v1/calculator/cards/<pk>/download/` | `download_energy_card_png` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + `check_card_ownership` + CSRF | `401` | `401` | `401` |
| `GET /api/v1/calculator/cards/public/<token>/` | `public_energy_card_detail` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + SHA-256 `token_hash`, `is_active`, `is_public`, `sharing_consent` | `401` | `401` | `401` |
| `GET /api/v1/calculator/gamification/progress/` | `gamification_progress` (`energy_card.py`) | `CookieJWTAuthentication` | `AllowAny` + user or validated `AnonymousSession` | `401` | `401` | `401` |
| `GET/POST/PATCH/DELETE /api/v1/admin/users/...` | `UserListView`, `UserDetailView`, `change_user_role` | `CookieJWTAuthentication` | `IsSuperAdmin` | `401` | `401` | `401` |
| `GET/PATCH /api/v1/admin/contact-requests/...` | `ContactAdminListView`, `ContactAdminDetailView`, `assign_contact` | `CookieJWTAuthentication` | `IsSupportManager` | `401` | `401` | `401` |
| `GET/PATCH /api/v1/admin/project-inquiries/...` | `ProjectInquiryAdminListView`, `ProjectInquiryAdminDetailView`, `assign_inquiry` | `CookieJWTAuthentication` | `IsSupportManager \| IsEngineer` (assign: `IsSupportManager`) | `401` | `401` | `401` |
| `GET /api/v1/admin/calculator/history/` | `AdminCalculationHistoryView` | `CookieJWTAuthentication` | `IsAdminUser` | `401` | `401` | `401` |

---

## 3. Credential Conflict & Silent Fallback Verification

In `AbrEnergy/apps/users/authentication.py`:
- `CookieJWTAuthentication.authenticate()` calls `self.get_header(request)` (which reads `HTTP_AUTHORIZATION`).
- If `header is not None` (any `Authorization` header, whether `Bearer` or otherwise, valid or invalid, alone or alongside a valid `abarenergy_access_token` cookie), it raises `exceptions.AuthenticationFailed` (`401`).
- If `raw_token = request.COOKIES.get(ACCESS_COOKIE_NAME)` is present but invalid/expired, `self.get_validated_token(raw_token)` raises `InvalidToken` (`401`), never returning `None`.
- Consequently, invalid or conflicting credentials **never** silently fall back to `AnonymousUser` or `AnonymousSession`, even on `AllowAny` endpoints.

---

## 4. Intentional Separate Authentication Mechanisms

1. **Signed `AnonymousSession` Cookie (`abarenergy_anon_session`):** Used exclusively for unauthenticated calculator, Energy Card, and gamification flows (`apps/calculator/session.py`). Strictly disabled whenever `request.user.is_authenticated` is `True`.
2. **CMS Preview Tokens (`previewApi`):** Query-string signed preview tokens (`?token=...`) for viewing unpublished homepage/product/category drafts; issuance requires authenticated `IsContentManager` via `CookieJWTAuthentication`.
3. **Public Energy Card Share Tokens (`/api/v1/calculator/cards/public/<token>/`):** High-entropy revocable read-only share tokens (`secrets.token_urlsafe(32)`), stored as SHA-256 `token_hash`, exposing only non-PII public fields.
