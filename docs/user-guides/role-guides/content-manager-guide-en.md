# Content Manager (`content_manager`) User Guide

> [!NOTE]
> The **Content Manager (`content_manager`)** creates and publishes articles, services, projects, Homepage Studio layouts, media assets, and also has full product catalog and SEO keyword permissions.

---

## 1. Role Introduction

### Purpose & Responsibilities
`content_manager` empowers editorial and marketing staff to maintain multilingual content, homepage sections, and product listings without holding user-administration or site-configuration privileges.

### Key Deliverables
- Create, edit, and publish/archive articles, services, and projects (`IsContentManager`).
- Configure Homepage Studio sections, CTAs, hero visuals, and signed preview tokens (`/fa/admin/content/homepage`).
- Upload and reuse images/PDFs in the Media Library (`/fa/admin/media`).
- Manage products/categories (`IsProductManager`) and SEO keywords (`IsSeoAccess`).

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`.
2. You land on `/fa/admin`.
3. Dashboard overview cards (`/admin/dashboard/overview/`) and Quick Actions load automatically.
4. **Sidebar Note:** Some sidebar links (Contacts, Inquiries, Gallery, Tags, Article Categories) are visible due to missing `roles` filters in `navigation.ts`, but backend endpoints return `403 Forbidden` for write/admin operations.

![Content Manager Dashboard](../assets/screenshots/content_manager/dashboard/overview.png)

---

## 3. Complete Feature Inventory

| Module | Route | Backend Access | Restrictions |
|---|---|---|---|
| **Homepage Studio** | `/fa/admin/content/homepage` | Full (`GET/PUT/PATCH` + Preview Token) | Unsaved-changes dirty guard prevents accidental navigation loss |
| **Articles** | `/fa/admin/articles` | Create, edit, `publish`, `archive`, delete | New article categories & tags must be created by `website_admin` |
| **Services & Projects** | `/fa/admin/services`, `/fa/admin/projects` | Full CRUD | Service categories (`service-categories`) are read-only |
| **Media Library** | `/fa/admin/media` | List, search, upload, edit `alt_text` | **Delete (`DELETE`)** requires `IsAdminUser` |
| **Products & Categories** | `/fa/admin/products`, `/products/categories` | Full (`IsProductManager`) | Create, edit, duplicate, publish/archive |
| **SEO & GEO Dashboard** | `/fa/admin/seo` | Full (`IsSeoAccess`) | Keyword CRUD and CSV export |

![Homepage Studio](../assets/screenshots/content_manager/homepage/homepage-studio.png)

![Articles List](../assets/screenshots/content_manager/articles/articles-list.png)

![Media Library](../assets/screenshots/content_manager/media/media-library.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Writing & Publishing a Multilingual Article
1. **Objective:** Publish a new educational article on `/fa/articles`.
2. **Prerequisites:** Cover image uploaded in Media Library; existing category selected.
3. **Navigation Path:** `/fa/admin` → **Articles** → **New Article** (`/fa/admin/articles/new`).
4. **Steps:** Enter title, slug, short description, and rich-text body (TipTap) for Persian (and AR/EN if needed), select cover image, save as `draft`, review, then set status to `published`.
5. **Verification:** Confirm toast notification and check `/fa/articles`.
6. **Common Mistakes:** Dangerous HTML tags/scripts are automatically stripped on save by Bleach on the backend.

### Tutorial 2: Updating Homepage Sections with Safe Preview
1. **Objective:** Update Hero slogan or section order before going live.
2. **Navigation Path:** `/fa/admin/content/homepage`.
3. **Steps:** Edit fields, click **Preview** (generates a short-lived signed preview token), inspect `/fa/preview/homepage`, then click **Save**.

---

## 5. Daily Checklist
- [ ] Check "Articles without cover" and "Products without image/SEO title" on `/fa/admin`.
- [ ] Review `draft` and `scheduled` articles.
- [ ] Ensure newly uploaded images in `/fa/admin/media` have descriptive `alt_text`.

---

## 6. Restrictions & Boundaries
- **Media Deletion (`DELETE /api/v1/media/{id}/`):** Blocked (`403 Forbidden`) — escalate to `website_admin` or `super_admin`.
- **Article/Service Categories, Tags & Gallery CRUD:** Blocked (`403 Forbidden` — `IsAdminUser` only).
- **Contacts, Inquiries, Users, Site Settings:** Blocked (`403 Forbidden`).

---

## 7. Troubleshooting
- **HTTP 403 on Gallery or Tags:** Although visible in sidebar, write operations require `website_admin` or `super_admin`.
- **Upload error in Media Library:** Only `jpg, jpeg, png, webp` (≤ 10 MB) and `pdf` (≤ 25 MB) are allowed; `.svg` is blocked for security.

---

## 8. Role-Specific FAQ
1. **Can `content_manager` manage products?** Yes, `IsProductManager` and `PRODUCT_MANAGER_ROLES` both include `content_manager`.
2. **How do I remove a mistaken media upload?** Ask `website_admin` or `super_admin` to delete it via `/api/v1/media/{id}/`.
