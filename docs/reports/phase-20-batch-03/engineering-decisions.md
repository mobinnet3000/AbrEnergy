# Engineering & Owner Decisions — Batch 03

**Date:** 2026-12-02

## 1. Preserved Approved Constants & Policies (Unchanged)
- **PSH Zones:** Ray (`< 5.5`, `#2EC4B6`), Flare (`5.5 <= PSH < 6`, `#3AB6FF`), Taban (`6 <= PSH <= 6.5`, `#FF006E`), Khorshidi (`> 6.5`, `#FB5607`).
- **Engineering Formulas:** `E = Σ(Power × Quantity × Hours)`, `P = E / (PSH × 0.76)`, `ceil(P / panel_w)`, `B = 1.25 × E × D / V` (`48V` lithium, `12V` lead-acid), `Decimal` + `ROUND_HALF_UP`.
- **Arabic Fallback Policy:** Official Latin zone names preserved; Persian city names used when no verified Arabic translation exists.
- **Excluded Scope:** No Odoo, subscriptions, lead generation, billing, payments, CO2/tree estimates, or financial ROI introduced.

## 2. Decisions Requiring Explicit Owner Approval (Documented, Not Invented)
| ID | Topic | Current State | Decision Needed from Owner |
|---|---|---|---|
| **OD-03** | Dynamic Gamification Rules | 8 hardcoded achievement codes in `gamification.py`; `/admin/achievements` edits metadata only. | Define whether/which dynamic rule schema and thresholds should be supported for admin-created achievements. |
| **OD-04** | Data Retention & Cleanup | `cleanup_expired_data` command exists; no arbitrary retention window invented. | Specify retention period for anonymous `CalculationHistory`, `AnonymousSession`, and expired/revoked records. |
| **OD-05** | User Account Deletion | No self-service account deletion endpoint implemented. | Specify deletion workflow, grace period (if any), and handling of associated `CalculationHistory` / `EnergyCard` records. |
| **OD-06** | Public Energy Card Share Token TTL | Share tokens remain active until manually revoked or regenerated. | Decide whether public share tokens should have an automatic expiration TTL. |
