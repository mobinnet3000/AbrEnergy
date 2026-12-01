# Phase 18.4.1 — Test Coverage Audit (Assertions, Scenarios & DBs)

**Files Audited:**
- `AbrEnergy/apps/calculator/tests/test_phase18_4_security_auth_audit.py`
- `AbrEnergy/apps/calculator/tests/test_phase17_1_server_authoritative.py`
- `AbrEnergy/apps/calculator/tests/test_phase18_energy_card_gamification.py`
- `AbrEnergy/apps/calculator/tests/test_phase18_3_security_privacy_env.py`
- `abr-energy-frontend/e2e/phase-18-4-security-e2e.spec.ts`
- `abr-energy-frontend/e2e/playwright.phase18.4.config.ts`

---

## 1. Phase 18.4 Backend Security & PostgreSQL Concurrency (`test_phase18_4_security_auth_audit.py`)

| Test Name | Security Scenario | Type | Actual Assertion | Database | Evidence |
|---|---|---|---|---|---|
| `test_anonymous_calculate_issues_signed_httponly_cookie` | Anonymous cookie issuance & hash-at-rest | Positive | `200`, `abarenergy_anon_session` cookie `httponly=True`, `samesite="Lax"`, `path="/api/v1/"`, `secure=True`; `len(anon_sess.token_hash) == 64`; `token_hash not in cookie.value`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_forged_expired_revoked_and_rotated_session_cookies_rejected` | Forged cookie, legacy `X-Session-ID`, rotation replay, expiration, revocation | Negative + Positive | Tampered cookie -> `403`/`404`; `HTTP_X_SESSION_ID=<uuid>` -> `403`/`404` and `gamification.total_points == 0`; old cookie after `rotate_anonymous_session` -> `403`, new cookie -> `200`; expired -> `403`; revoked -> `403`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_authenticated_user_cannot_access_other_user_or_anonymous_session` | User B -> User A & User B -> Anonymous A (with anon cookie) | Negative | User B receives `404` on PDF and `403` on create/get/delete/download/publish/revoke/regenerate for User A; receives `403` on card & `404` on PDF for Anonymous A even when sending `abarenergy_anon_session`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_full_cookie_auth_csrf_bearer_and_conflict_matrix` | Register, Login, Cookie Auth, CSRF, Refresh Rotation/Reuse, Logout, Bearer/Cookie conflict | Positive + Negative | Unauth -> `401`; Register/Login sets cookies; `/users/me/` -> `200`; POST/PUT/PATCH/DELETE without CSRF -> `403`, with CSRF -> `200`; expired/tampered access cookie -> `401`; refresh rotates & old refresh -> `401`; logout clears cookies & blacklists refresh (`401`); Bearer(B)+Cookie(A) -> User B; invalid Bearer+Cookie(A) -> `401`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_account_deletion_post_checks_and_last_super_admin_guard` | Last Super Admin guard, wrong password, post-deletion token/card invalidation | Negative + Positive | Last Super Admin delete -> `400` (user remains); wrong password -> `400`; valid delete -> `200`, cookies cleared, `User` deleted, public share token -> `404`, refresh -> `401`, old access Bearer -> `401`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_account_deletion_rolls_back_atomically_on_error` | Atomic transaction rollback on mid-deletion failure | Negative | Monkeypatches `User.delete` to raise `RuntimeError`; asserts `User`, `EnergyCard` (`user_id`, `phone_number`, `is_public`), and active `EnergyCardShareToken` remain intact. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_rate_limit_cannot_be_bypassed_by_cookie_or_xff_spoof` | Throttle bypass via cookie rotation + spoofed left-most `X-Forwarded-For` | Negative | 17 requests with rotating forged cookie & spoofed left-most IP (`NUM_PROXIES=1`, proxy IP `203.0.113.10`) triggers `429`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |
| `test_concurrent_share_token_publish_and_gamification_unlock` | Real PostgreSQL concurrency (`ThreadPoolExecutor(max_workers=4)`, 6 workers) | Positive | All 6 concurrent publishes return `200` with `EnergyCardShareToken(is_active=True).count() == 1`; 6 concurrent achievement unlocks yield `UserAchievement.count() == 1`. | PostgreSQL (`abrenv_test`) | [phase18-4-security-tests.log](file:///E:/Ilia%20Jamali/prog/abar/AbrEnergy/docs/reports/phase-18.4.1/evidence/phase18-4-security-tests.log) |

---

## 2. Related Suites Audited (Phases 17.1, 18, 18.3)

- **Phase 17.1 (`test_phase17_1_server_authoritative.py`):** 23 tests — verifies server-authoritative wattage, catalog/custom/mixed payloads, PDF parity, quantity bounds, and `history_id` PDF ownership.
- **Phase 18 (`test_phase18_energy_card_gamification.py`):** 12 tests — includes `test_anonymous_session_ownership_and_isolation` (Anonymous A vs Anonymous B on card GET/publish/PDF), `test_weak_session_id_is_rejected_for_ownership` (rejects `HTTP_X_SESSION_ID`), `test_token_is_hashed_at_rest_and_not_exposed_on_owner_get`, `test_cross_user_cannot_revoke_regenerate_or_download`.
- **Phase 18.3 (`test_phase18_3_security_privacy_env.py`):** 11 tests — includes `test_central_session_id_validation_across_all_endpoints`, `test_pdf_ownership_blocks_other_users_and_sessions` (User A vs User B vs Anonymous A vs Anonymous B), `test_cookie_login_csrf_refresh_rotation_and_logout`, `test_account_deletion_revokes_tokens_and_anonymizes_pii`, `test_unavailable_and_provisional_factors_never_expose_numbers`, `test_approved_solar_constants_preserved`.

---

## 3. Ownership Matrix Gaps Identified

1. **Anonymous A -> User B** is not explicitly tested in `test_phase18_4_security_auth_audit.py` (though covered by code inspection of `check_history_ownership` / `check_card_ownership`).
2. **`CalculationHistoryView` (`GET /api/v1/calculator/history/`)** and **`gamification_progress` (`GET /api/v1/calculator/gamification/progress/`)** cross-session isolation between two valid anonymous cookies are not explicitly asserted in `test_phase18_4_security_auth_audit.py`.

---

## 4. Playwright E2E Spec Audit (`phase-18-4-security-e2e.spec.ts`)

- **Assertions Reviewed:** Verifies anonymous calculation -> `abarenergy_anon_session` `httpOnly=true` and absent from `document.cookie` / `localStorage`, private PNG download without phone, publish card, attacker context `X-Session-ID` rejection (`404` PDF, `403` card), public card across `fa` / `en` / `ar` / mobile (`390x844`) with phone redaction and `Scientific Data Pending`, and authenticated register -> UI login -> reload -> CSRF failure (`403`) -> refresh (`200`) -> account deletion (`200`) -> `/users/me/` (`401`).
- **Execution Status in Phase 18.4.1:** **BLOCKED** (port `8000` is occupied by live `manage.py runserver` connected to main DB; not re-run in this audit).
