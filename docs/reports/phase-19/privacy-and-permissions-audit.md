# Phase 19 — Privacy & Permissions Audit

## Server-Side RBAC
- Permission class: `IsAnalyticsViewer` in `AbrEnergy/apps/users/api/v1/permissions.py`.
- Allowed roles (read-only `GET/HEAD/OPTIONS`): `super_admin`, `website_admin`, `analyst`, `engineer`.
- Denied roles (`403 Forbidden`): `customer`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`.
- Unauthenticated (`401 Unauthorized`): All `/api/v1/admin/analytics/*` endpoints.
- Verified by 17 parameterized RBAC tests in `test_phase19_analytics.py` and Playwright E2E customer 403 check.

## PII Protection
- **Zero PII in API & Excel**: `user.email`, `user.phone_number`, `user.full_name`, `EnergyCard.phone_number`, `EnergyCard.display_name`, and `session_id` are never selected, serialized, or exported in any analytics endpoint or Excel sheet.
- **Cross-User Isolation**: Admin analytics returns only aggregated metrics and anonymized calculation rows (with `calculation.id` only). No links or access to individual Energy Card private tokens or user profiles are exposed.
