# Website Administrator (`website_admin`) User Guide

> [!NOTE]
> The **Website Administrator (`website_admin`)** is the operational manager of the AbrEnergy platform, with full CRUD access across content, products, gallery, media deletion, support queues, SEO, and audit logs—excluding user management and global site settings.

---

## 1. Role Introduction

### Purpose & Responsibilities
`website_admin` oversees day-to-day website operations without requiring `super_admin` intervention for routine editorial, catalog, gallery, or customer support workflows.

### Key Deliverables
- Oversee and publish articles, services, projects, categories, tags, and gallery images.
- Manage product catalog and delete obsolete/temporary media files (`/api/v1/media/{id}/`, `/media/cleanup/`).
- Triage and assign contact requests and project inquiries.
- Monitor `ActivityLog` trails and admin calculator history (`/api/v1/admin/calculator/history/`).

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`.
2. You land on `/fa/admin`.
3. **Sidebar Visibility:** **Users** (`/admin/users`) and **Site Settings** (`/admin/settings`) are hidden (`roles: ['super_admin']`). All operational modules and **Activity Log** are visible.

![Website Admin Dashboard](../assets/screenshots/website_admin/dashboard/overview.png)

---

## 3. Complete Feature Inventory

| Module | Route | Backend Gate | Capabilities |
|---|---|---|---|
| **Products & Categories** | `/fa/admin/products` | `IsProductManager` | Full CRUD, duplicate, publish/archive |
| **Articles, Services, Projects** | `/fa/admin/articles`, `/services`, `/projects` | `IsContentManager` | Full CRUD, publish/archive |
| **Article/Service Cats, Tags, Gallery** | `/fa/admin/categories`, `/tags`, `/gallery` | `IsAdminUser` | Full CRUD (elevated over `content_manager`) |
| **Media Library & Cleanup** | `/fa/admin/media` | `IsContentManager` + `IsAdminUser` (delete) | Upload, browse, update alt text, and delete media |
| **Homepage Studio** | `/fa/admin/content/homepage` | `IsContentManager` | Edit sections, CTAs, relations, visuals, issue preview tokens |
| **Contacts & Inquiries** | `/fa/admin/contacts`, `/inquiries` | `IsSupportManager` | View, update status/notes, assign owners |
| **SEO & GEO** | `/fa/admin/seo` | `IsSeoAccess` | Full keyword CRUD, overview, CSV export |
| **Activity Log** | `/fa/admin/activity-log` | `IsActivityLogViewer` | Read-only audit trail |

![Website Admin Products List](../assets/screenshots/website_admin/products/products-list.png)

![Website Admin Gallery Management](../assets/screenshots/website_admin/gallery/gallery-list.png)

![Website Admin Activity Log](../assets/screenshots/website_admin/activity-log/audit-log.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Publishing Gallery Images & Managing Tags/Categories
1. **Objective:** Add new visual assets to the public `/fa/gallery` (restricted from `content_manager`).
2. **Prerequisites:** Logged in as `website_admin`; valid `PNG/JPEG/WEBP` image.
3. **Navigation Path:** `/fa/admin` → Content section → **Gallery** (`/fa/admin/gallery`).
4. **Steps:** Select or create a gallery category, click **Add Image**, upload or pick from Media Library, set alt text and active status, and save.
5. **Verification:** Visit `/fa/gallery` and confirm the active image renders in the selected category.

### Tutorial 2: Monitoring Content Quality Metrics
1. **Objective:** Identify products missing images, PDFs, or SEO titles.
2. **Navigation Path:** `/fa/admin` dashboard.
3. **Steps:** Inspect Content Quality cards, open flagged product/article lists, complete missing assets/metadata, and save.
4. **Expected Result:** Quality deficit counters decrease on dashboard refresh.

---

## 5. Daily Checklist
- [ ] Review new contact requests (`/fa/admin/contacts`) and inquiries (`/fa/admin/inquiries`) and assign to staff/engineers.
- [ ] Audit `/fa/admin/activity-log` for daily editorial and catalog changes.
- [ ] Review and publish pending draft articles/products.
- [ ] Handle media deletion requests escalated by `content_manager`.

---

## 6. Restrictions & Boundaries
- **User Management (`/admin/users`):** Blocked (`403 Forbidden`). Request `super_admin` to create/modify users.
- **Site Settings (`/admin/site-config`):** Blocked (`403 Forbidden`). Request `super_admin` for logo, favicon, address, or phone changes.
- **Super Admin Stats (`/api/v1/admin/dashboard/stats/`):** Blocked (`403 Forbidden`); `/admin/dashboard/overview/` works normally.

---

## 7. Troubleshooting
- **HTTP 403 on `/fa/admin/users` or `/fa/admin/settings`:** Expected enforcement of `IsSuperAdmin`. Escalate user/config requests to `super_admin`.

---

## 8. Role-Specific FAQ
1. **How does `website_admin` differ from `content_manager`?** `website_admin` has `IsAdminUser` privileges covering gallery CRUD, article/service categories, tags, media deletion, activity logs, and support/inquiry management.
2. **Can I view all solar calculator history via API?** Yes, `GET /api/v1/admin/calculator/history/` permits `IsAdminUser` (`super_admin` and `website_admin`).
