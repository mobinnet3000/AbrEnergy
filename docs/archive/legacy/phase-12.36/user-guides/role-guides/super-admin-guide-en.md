# Super Administrator (`super_admin`) User Guide

> [!IMPORTANT]
> This manual is designed for the **Super Administrator (`super_admin`)** role, holding the highest governance and configuration privileges in the AbrEnergy platform.

---

## 1. Role Introduction

### Purpose & Responsibilities
`super_admin` is the top-level administrative role responsible for platform governance, user lifecycle and RBAC assignment, official company branding/contact configuration, and security auditing.

### Key Deliverables
- Provision, update, assign roles, and activate/deactivate platform accounts (`IsSuperAdmin`).
- Configure global `SiteSettings` (company names, logo, favicon, localized addresses, social links, default SEO metadata).
- Audit `ActivityLog` events and monitor system-wide stats (`/api/v1/admin/dashboard/stats/`).
- Act as operational fallback across all CMS, catalog, support, and SEO modules.

---

## 2. First Login & Orientation

1. **Access:** Navigate to `/fa/login`.
2. **Authentication:** Enter email and password. JWT tokens are issued (15-minute access token, 7-day refresh token).
3. **Landing Page:** Automatically redirected to `/fa/admin`.
4. **Sidebar Navigation:** All sections in `adminNavSections` are visible and authorized: Dashboard, Products, Content (Homepage, Articles, Services, Projects, Gallery, Media, Categories, Tags, SEO), Requests (Contacts, Inquiries, Notifications), and Access/Settings (Users, Activity Log, Site Settings).
5. **Personal Profile:** Click "User Dashboard" at the bottom of the sidebar to access `/fa/dashboard/profile`.

![Super Admin Dashboard Overview](../assets/screenshots/super_admin/dashboard/overview.png)

![Super Admin Mobile View](../assets/screenshots/super_admin/dashboard/mobile-overview.png)

---

## 3. Complete Feature Inventory

| Module | Route / API | Purpose & When to Use | Allowed Actions | Restrictions |
|---|---|---|---|---|
| **User Management** | `/fa/admin/users` (`IsSuperAdmin`) | Create staff/customer accounts, change roles, filter/search | Create, Read, Update role/status, Delete | Final active `super_admin` cannot be deleted, deactivated, or demoted. |
| **Site Settings** | `/fa/admin/settings` (`IsSuperAdmin`) | Set logo, favicon, phone, address, social links, default SEO | Read, Update (`GET/PUT/PATCH`) | Brand uploads restricted to `PNG/JPEG/WEBP` up to 5 MB. |
| **Admin Dashboard** | `/fa/admin` | Monitor content quality indicators and counts | Read aggregates | Powered by `/admin/dashboard/overview/`; `/stats/` also accessible via API. |
| **Activity Log** | `/fa/admin/activity-log` | Audit creates, updates, deletes, role changes, password reset requests | Read-only with IP & User-Agent | Logs are immutable from UI/API. |
| **All Operational Modules** | Products, Content, Homepage Studio, Contacts, Inquiries, SEO, Gallery, Media | Operational oversight or direct intervention | Full `CRUD+P` | Exercise caution when deleting shared tags/categories/media. |

![User Management Page](../assets/screenshots/super_admin/users/users-list.png)

![Site Settings Page](../assets/screenshots/super_admin/settings/site-settings.png)

![Activity Log Page](../assets/screenshots/super_admin/activity-log/audit-log.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Creating a New Staff Account
1. **Objective:** Provision a new staff account (e.g., `content_manager`).
2. **Prerequisites:** Logged in as `super_admin`; unique email and strong password ready.
3. **Navigation Path:** `/fa/admin` → Access section → **Users** (`/fa/admin/users`).
4. **Steps:** Click **Add User**, enter full name, valid email, password, optional phone (`09xxxxxxxxx`), select target role, and submit.
5. **Expected Result & Verification:** Toast confirms creation, user appears at top of table, and an `ActivityLog` `create` entry on `User` is recorded.
6. **Common Mistakes & Recovery:** Duplicate email or invalid phone format triggers HTTP 400; correct the field and resubmit.

### Tutorial 2: Updating Brand Logo, Favicon & Official Company Address
1. **Objective:** Publish verified brand assets and contact details to the public header, footer, and `/fa/contact`.
2. **Prerequisites:** Valid `PNG/JPEG/WEBP` files under 5 MB.
3. **Navigation Path:** Sidebar → **Site Settings** (`/fa/admin/settings`).
4. **Steps:** Upload logo/favicon, populate localized address/phone/email/social fields, and click **Save Settings**.
5. **Verification:** Reload `/fa/contact` and verify the footer displays updated information.
6. **Recovery:** Re-upload the correct asset and save if an incorrect image was uploaded.

### Tutorial 3: Changing a User Role or Deactivating an Account
1. **Objective:** Adjust permissions or revoke access for an employee.
2. **Navigation Path:** `/fa/admin/users` → Edit button on target user row.
3. **Steps:** Select new role or toggle `is_active`, then confirm save.
4. **Safeguard:** If targeting the sole active `super_admin`, dropdowns are disabled in UI and backend returns `400 Bad Request`. Create a second `super_admin` before demoting/deactivating.

---

## 5. Daily Checklist
- [ ] Review `/fa/admin/activity-log` for anomalies or `password_reset_request` events.
- [ ] Check pending items and content-quality alerts on `/fa/admin`.
- [ ] Ensure at least two active `super_admin` accounts exist if operational redundancy is needed.
- [ ] Verify public footer/contact rendering after any `SiteSettings` update.

---

## 6. Restrictions & Boundaries
- **Last Super Admin Guard:** Cannot demote, deactivate, or delete the final active `super_admin`.
- **Password Reset Limitation:** Public forgot-password only logs an audit entry and does not email reset links; `super_admin` handles manual assistance.
- **Calculator Scope:** Existing calculator formulas are preliminary placeholders pending client input.

---

## 7. Troubleshooting
- **HTTP 400 when deactivating/demoting a Super Admin:** Target is the sole active `super_admin`. Create another active `super_admin` first.
- **Upload rejected for SVG logo:** SVG is intentionally blocked to prevent Stored XSS. Convert to PNG or WEBP (< 5 MB).

---

## 8. Role-Specific FAQ
1. **Can `website_admin` edit Site Settings or Users?** No. Both `/admin/site-config/` and `/admin/users/` enforce `IsSuperAdmin` on the backend.
2. **How do I view all calculation histories?** `GET /api/v1/admin/calculator/history/` is accessible to `super_admin` and `website_admin`.
