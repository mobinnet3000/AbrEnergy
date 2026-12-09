# Engineer (`engineer`) User Guide

> [!IMPORTANT]
> The **Engineer (`engineer`)** reviews and updates technical solar `ProjectInquiry` records and inspects the preliminary calculator. **Final solar calculator engineering formulas are currently deferred and PENDING CLIENT INPUT.**

---

## 1. Role Introduction

### Purpose & Responsibilities
`engineer` allows solar engineering specialists to receive notifications for new project inquiries, evaluate requested capacities/system types, update inquiry statuses, and record technical design notes without access to user administration, site settings, or marketing content.

### Key Deliverables
- Receive automatic notifications when a public `ProjectInquiry` is submitted.
- Review and update `ProjectInquiry` status and `admin_note` (`/fa/admin/inquiries`).
- Understand and verify the current preliminary state and limitations of `/fa/calculator`.

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`; you land on `/fa/admin`.
2. **Dashboard Note:** `/api/v1/admin/dashboard/overview/` returns `403` for `engineer`. Your main workspace is **Requests → Project Inquiries** (`/fa/admin/inquiries`) and **Notifications** (`/fa/admin/notifications`).

![Engineer Dashboard](../assets/screenshots/engineer/dashboard/overview.png)

---

## 3. Complete Feature Inventory

| Module | Route / API | Backend Access | Restrictions |
|---|---|---|---|
| **Project Inquiries** | `/fa/admin/inquiries`, `/[id]` | List, search, filter, update status & `admin_note` (`IsSupportManager \| IsEngineer`) | **Assign (`PATCH .../assign/`)** returns `403` |
| **Recent Inquiries (API)** | `/api/v1/admin/dashboard/recent-inquiries/` | Read last 10 inquiries | — |
| **Solar Calculator** | `/fa/calculator` (`POST /api/v1/calculator/off-grid/`) | Run preliminary calculation & view own history (`/fa/dashboard/calculations`) | Official formulas are **PENDING CLIENT INPUT** |
| **Notifications** | `/fa/admin/notifications` | Receive automatic notifications on new `ProjectInquiry` | Scoped to own recipient |

![Engineer Inquiries Queue](../assets/screenshots/engineer/inquiries/inquiries-list.png)

![Solar Calculator Screen](../assets/screenshots/engineer/calculator/calculator-page.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Reviewing & Updating a Technical Project Inquiry
1. **Objective:** Evaluate a customer's solar project request and log engineering findings.
2. **Navigation Path:** `/fa/admin` → **Requests** → **Project Inquiries** (`/fa/admin/inquiries`).
3. **Steps:** Open the target inquiry (`/fa/admin/inquiries/[id]`), inspect city, `project_type`, `estimated_capacity` (kW), and message, perform official engineering sizing externally, update status to `in_design` or `quoted`, document technical notes in `admin_note`, and save.
4. **Verification:** Status badge updates in the list and `ActivityLog` logs the `update`.

### Tutorial 2: Inspecting the Current Preliminary Calculator (Do Not Use for Official Quotes)
1. Navigate to `/fa/calculator`.
2. Enter daily consumption, city, irradiation, battery type, and system type.
3. **Engineering Warning:** `off_grid_calculate` currently calls `calculate_off_grid` with hardcoded placeholder constants (550W panel, 0.85 efficiency, 48V bank, 1.25 safety factor, placeholder IRR unit costs) regardless of `system_type`. Do **not** issue official quotes from these placeholder outputs.

---

## 5. Daily Checklist
- [ ] Check `/fa/admin/notifications` for new `ProjectInquiry` alerts.
- [ ] Review assigned inquiries in `/fa/admin/inquiries` and update status/`admin_note`.
- [ ] Hand off `quoted` specifications to `support_manager` for customer follow-up.

---

## 6. Restrictions & Boundaries
- **Assigning Inquiries (`assign_inquiry`):** Blocked (`403 Forbidden` — `IsSupportManager` only).
- **Contact Requests (`/admin/contacts`):** Blocked (`403 Forbidden`).
- **Services, Projects, Articles, Products, Media, SEO, Users:** Write operations return `403 Forbidden`. *(Unlike legacy matrix claims, `engineer` has no write permission on `services` or `projects`).*

---

## 7. Troubleshooting
- **HTTP 403 when trying to assign an inquiry:** Reassignment is restricted to `support_manager`, `website_admin`, and `super_admin`.
- **Currency symbol mismatch in `/fa/dashboard/calculations`:** The frontend formats `estimated_cost` as `$` (USD) even though the backend computes and stores `IRR`. Logged in UI/UX findings.

---

## 8. Role-Specific FAQ
1. **Can an `engineer` edit portfolio projects or services?** No, those require `IsContentManager`.
2. **Why does selecting `on_grid` in the calculator still output battery capacity?** `on_grid` and `hybrid` engines are not implemented yet and remain **PENDING CLIENT INPUT**.
