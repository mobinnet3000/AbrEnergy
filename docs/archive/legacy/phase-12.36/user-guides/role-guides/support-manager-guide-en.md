# Support Manager (`support_manager`) User Guide

> [!NOTE]
> The **Support Manager (`support_manager`)** manages incoming contact requests, consultation/design inquiries, and solar project inquiries—updating statuses, recording notes, and assigning cases to engineers or staff.

---

## 1. Role Introduction

### Purpose & Responsibilities
`support_manager` bridges public customer submissions (`/fa/contact` and project inquiries) with the company's sales and engineering teams so no inquiry is dropped.

### Key Deliverables
- Triage and filter `ContactRequest` submissions (`contact`, `consultation`, `design_request`).
- Update contact statuses (`pending` → `in_review` → `completed` / `rejected`), log `admin_note`, and assign owners (`assign_contact`).
- Manage `ProjectInquiry` pipelines (`new`, `contacted`, `in_design`, `quoted`, `accepted`, `rejected`) and assign cases to engineers (`assign_inquiry`).
- Track personal notifications (`/fa/admin/notifications`).

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`; you land on `/fa/admin`.
2. **Dashboard Access:** `/api/v1/admin/dashboard/overview/` permits `IsContentManager | IsSupportManager`, and `/admin/dashboard/recent-contacts/` + `/recent-inquiries/` are also authorized.
3. Focus on the **Requests** section in the sidebar: **Contacts**, **Inquiries**, and **Notifications**.

![Support Manager Dashboard](../assets/screenshots/support_manager/dashboard/overview.png)

---

## 3. Complete Feature Inventory

| Module | Route / API | Allowed Actions | Statuses & Filters |
|---|---|---|---|
| **Contact Requests** | `/fa/admin/contacts`, `/[id]` | List, search, filter by status/type, update status & `admin_note`, assign (`PATCH .../assign/`) | `pending`, `in_review`, `completed`, `rejected` |
| **Project Inquiries** | `/fa/admin/inquiries`, `/[id]` | List, search, filter by status/project_type, update status & `admin_note`, assign to engineer | `new`, `contacted`, `in_design`, `quoted`, `accepted`, `rejected` |
| **Notifications** | `/fa/admin/notifications` | View own notifications, mark read, mark all read, delete own | Scoped strictly to `recipient=request.user` |
| **Admin Dashboard** | `/fa/admin` | View `/admin/dashboard/overview/` aggregates | Read-only |

![Contact Requests Queue](../assets/screenshots/support_manager/contacts/contacts-list.png)

![Project Inquiries Queue](../assets/screenshots/support_manager/inquiries/inquiries-list.png)

![Notifications Page](../assets/screenshots/support_manager/notifications/notifications-list.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Triaging & Closing a Contact Request
1. **Objective:** Follow up on a pending contact submission and record outcomes.
2. **Navigation Path:** Sidebar → **Requests** → **Contacts** (`/fa/admin/contacts`).
3. **Steps:** Filter status to `pending`, open the target row (`/fa/admin/contacts/[id]`), contact the customer, update status to `in_review` or `completed`, write a summary in `admin_note`, and save.
4. **Verification:** Confirmation toast appears and `ActivityLog` records the `update`.

### Tutorial 2: Assigning a Project Inquiry to an Engineer
1. **Objective:** Route a technical solar inquiry to `engineer` for sizing.
2. **Navigation Path:** `/fa/admin/inquiries` → open inquiry detail (`/fa/admin/inquiries/[id]`).
3. **Steps:** Update status to `contacted` or `in_design`, select the target engineer under assignment (`PATCH /api/v1/admin/project-inquiries/{id}/assign/`), and save.
4. **Exclusive Privilege:** Only `support_manager`, `website_admin`, and `super_admin` can call `/assign/`; `engineer` cannot reassign inquiries.

---

## 5. Daily Checklist
- [ ] Check personal notifications (`/fa/admin/notifications`).
- [ ] Process all `pending` contact requests in `/fa/admin/contacts`.
- [ ] Review `new` project inquiries in `/fa/admin/inquiries` and assign technical cases to `engineer`.
- [ ] Follow up on `quoted` inquiries to move them to `accepted` or `rejected`.

---

## 6. Restrictions & Boundaries
- **Products, Articles, Services, Projects, Homepage Studio:** Blocked (`403 Forbidden`).
- **Users, Site Settings, SEO, Gallery, Media, Activity Log:** Blocked (`403 Forbidden`).
- **Notification Routing Note:** Currently `ContactCreateView._get_admins()` notifies `super_admin` and `website_admin` only; `support_manager` should actively monitor `/fa/admin/contacts` directly.

---

## 7. Troubleshooting
- **No bell notification for new contact submission:** By design in `ContactCreateView._get_admins()`, only `super_admin` and `website_admin` receive automatic notifications for new contacts. Monitor `/fa/admin/contacts` directly.

---

## 8. Role-Specific FAQ
1. **Can an `engineer` reassign an inquiry?** No, `/assign/` is gated to `IsSupportManager` (`support_manager`, `website_admin`, `super_admin`).
2. **Can I delete a contact request or inquiry?** No, `ContactAdminDetailView` and `ProjectInquiryAdminDetailView` use `RetrieveUpdateAPIView` to preserve customer audit history.
