# Read-Only Analyst (`analyst`) User Guide

> [!NOTE]
> The **Analyst (`analyst`)** is a strictly **Read-Only** role designed for auditing system `ActivityLog` records and monitoring SEO/GEO telemetry without any ability to create, edit, or delete platform data.

---

## 1. Role Introduction

### Purpose & Responsibilities
`analyst` provides auditors and data analysts safe visibility into operational activity logs and SEO keyword/health reports with zero risk of accidental mutations.

### Key Deliverables
- Audit user and content changes in `/fa/admin/activity-log` (`IsActivityLogViewer`).
- Inspect SEO Health Score, GEO readiness, tracked keywords, and export CSV reports in `/fa/admin/seo` (`IsSeoAccess` safe methods).

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`; you land on `/fa/admin`.
2. **Dashboard Note:** `/api/v1/admin/dashboard/overview/` returns `403` for `analyst`. Use your authorized sidebar items: **Activity Log** (`/fa/admin/activity-log`) and **SEO Dashboard** (`/fa/admin/seo`).

![Analyst Dashboard](../assets/screenshots/analyst/dashboard/overview.png)

---

## 3. Complete Feature Inventory

| Module | Route / API | Backend Access | Restrictions |
|---|---|---|---|
| **Activity Log** | `/fa/admin/activity-log` (`IsActivityLogViewer`) | Read-only event stream (user, `action`, `model_name`, `object_repr`, IP, timestamp) | No write/delete capability |
| **SEO & GEO Dashboard** | `/fa/admin/seo` (`IsSeoAccess` safe methods) | View Overview, Keywords, GEO, Health tabs & **Export CSV** | Create/Update/Delete keywords returns `403 Forbidden` |
| **Personal Notifications & Profile** | `/fa/admin/notifications`, `/fa/dashboard/profile` | Manage own notifications and profile | Scoped to own account |

![Activity Log View](../assets/screenshots/analyst/activity-log/audit-log.png)

![Read-Only SEO View](../assets/screenshots/analyst/seo/seo-readonly.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Auditing Operational Changes in Activity Log
1. **Objective:** Track who created, updated, or deleted entities or requested password resets.
2. **Navigation Path:** `/fa/admin` → Access section → **Activity Log** (`/fa/admin/activity-log`).
3. **Steps:** Inspect recent entries (`action`, `model_name`, `user_email`, `ip_address`, `timestamp`). API also supports `?action=`, `?model_name=`, `?user_id=` filters.
4. **Expected Result:** Complete audit trace of recorded operational events.

### Tutorial 2: Exporting SEO Keyword Report (CSV)
1. Open `/fa/admin/seo` → **Keywords** tab.
2. Click **Export CSV** (`GET /api/v1/admin/seo/keywords/export/`) to download `abarenergy-seo-keywords.csv`.

---

## 5. Daily Checklist
- [ ] Inspect `/fa/admin/activity-log` for unexpected role changes, deletions, or `password_reset_request` entries.
- [ ] Monitor SEO Health Score changes in `/fa/admin/seo` and notify `seo_manager` of drops.

---

## 6. Restrictions & Boundaries
- **All Write Operations (`POST`, `PUT`, `PATCH`, `DELETE`):** Blocked with `403 Forbidden` across all admin modules.
- **Customer PII (Contacts, Inquiries, Users) & Site Settings:** Blocked (`403 Forbidden`).

---

## 7. Troubleshooting
- **HTTP 403 when clicking Add/Delete Keyword in `/fa/admin/seo`:** Expected read-only enforcement by `IsSeoAccess`. Request `seo_manager` or `content_manager` to modify keywords.

---

## 8. Role-Specific FAQ
1. **Why do `/fa/admin` overview cards show permission denied?** `/dashboard/overview/` is gated to `IsContentManager | IsSupportManager`; `analyst` uses `/admin/activity-log/` and `/admin/seo/`.
2. **Can I view contact requests or inquiries?** No, customer contact records are restricted to `support_manager`, `website_admin`, `super_admin` (and inquiries to `engineer`).
