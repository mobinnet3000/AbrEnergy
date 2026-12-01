# Phase 18.4.1 — Migration Audit

**Target Migration:** `AbrEnergy/apps/calculator/migrations/0010_anonymoussession.py`

---

## 1. Migration Inspection

- **Dependencies:** `('calculator', '0009_environmentalfactor_energycard_consent_version_and_more')` — linear, no branch conflicts.
- **Operations:** Single `migrations.CreateModel(name='AnonymousSession', ...)` operation.
- **Fields & Constraints:**
  - `id`: `UUIDField(default=uuid.uuid4, editable=False, primary_key=True)`
  - `token_hash`: `CharField(db_index=True, max_length=64, unique=True)` — stores SHA-256 hex digest only.
  - `created_at`: `DateTimeField(auto_now_add=True)`
  - `expires_at`: `DateTimeField(db_index=True)`
  - `last_seen_at`: `DateTimeField(auto_now=True)`
  - `is_revoked`: `BooleanField(db_index=True, default=False)`
  - `revoked_at`: `DateTimeField(blank=True, null=True)`
  - `rotated_at`: `DateTimeField(blank=True, null=True)`
- **Indexes:** Composite index `models.Index(fields=['is_revoked', 'expires_at'], name='calculator__is_revo_73e582_idx')`, plus single-column indexes on `token_hash` (unique), `expires_at`, and `is_revoked`.
- **Foreign Keys:** None (additive standalone table). `CalculationHistory.session_id`, `EnergyCard.session_id`, `UserAchievement.session_id`, and `UserProgress.session_id` remain `CharField(max_length=255)` storing the UUID string of `AnonymousSession.id`.

---

## 2. Impact on Existing Data & Execution Evidence

- **Impact on Existing Data:** Purely additive (`CREATE TABLE` + `CREATE INDEX` on a new table). Does not alter, lock, or migrate any existing `CalculationHistory`, `EnergyCard`, `UserAchievement`, or `UserProgress` rows. Legacy rows with old `session_id` strings are simply unreachable because `get_valid_anonymous_session` only returns UUIDs backed by a valid, non-revoked, non-expired `AnonymousSession` record.
- **Drift Check (`python manage.py makemigrations --check --dry-run`):** `No changes detected` (Exit Code `0`).
- **Migration Graph (`python manage.py showmigrations calculator`):** All migrations `0001` through `0010_anonymoussession` marked `[X]`.
- **Isolated Test DB Execution:** Executed `python -m pytest apps/calculator/tests/test_phase18_4_security_auth_audit.py -o addopts="-v" --create-db` against PostgreSQL test database `abrenv_test`, applying all migrations from scratch cleanly with Exit Code `0` (`8 passed`).
