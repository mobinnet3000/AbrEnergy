# Phase 20.3 — Migration Safety

## Schema & Migration Assessment
- **No new database migrations were required.**
- `City.zone` is already `models.ForeignKey(SolarZone, on_delete=models.SET_NULL, null=True, blank=True)`, which safely represents unassigned cities (`zone=None`).
- All 1,123 cities in `Iran-Cities - PSH.xlsx` have valid PSH values (`3.78`–`6.94`).
- No migrations or bulk data updates were executed against any production database.
- All import and sync tests ran exclusively against Django's isolated test database.

## Command Safety Audit & Staging Checklist (2026-12-02 Closure Review)
- `sync_iran_city_zones`: Dry-run by default; requires `--apply` to write and `--fix-conflicts` to overwrite conflicting zones; reports `already_consistent`, `unassigned_count`, `assigned_count`, `conflicts_count`, `conflicts_resolved_count`, and `unresolved_invalid_psh_count`.
- `import_iran_cities`: Transactional (`transaction.atomic()`), idempotent (`update_or_create` on `(province, name)`), and preserves conflicting zones (`zone_conflicts`); however, it **does not** have a `--dry-run` flag (writes immediately) and **does not** report a separate `unchanged` count (`cities_updated` counts all existing rows).
- Local SQLite database remains empty; staging/production DBs are unseeded until the Staging-Only Deployment Checklist in `docs/reports/phase-20-batch-01/closure-review-fa.md` is executed with explicit owner approval.
