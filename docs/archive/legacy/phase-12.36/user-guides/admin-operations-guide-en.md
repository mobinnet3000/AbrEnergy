# AbrEnergy Administrator & Operational Guide

> [!IMPORTANT]
> This guide covers operational workflows and cross-role handoffs for all 8 internal staff roles (`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`), verified against backend permission classes.

---

## 1. Cross-Role Operational Handoff Map

```mermaid
flowchart LR
    SA["super_admin (Users & Site Config)"] --> WA["website_admin (Daily Operations)"]
    WA --> CM["content_manager (Content & Studio)"]
    WA --> PM["product_manager (Products & PDFs)"]
    CM --> SEO["seo_manager (Keywords & Health)"]
    PM --> SEO
    SM["support_manager (Contacts & Inquiries)"] -->|Assign Technical Case| ENG["engineer (Technical Design)"]
    ENG -->|Update to quoted| SM
    AN["analyst (Read-Only Audit)"] -.->|Report Findings| WA
```

---

## 2. User, Role & Access Management

- **Exclusive Role:** `super_admin` (`IsSuperAdmin`)
- **UI & API:** `/fa/admin/users` → `/api/v1/admin/users/`, `/api/v1/admin/users/{pk}/change-role/`
- **Procedure:**
  1. Provision accounts with unique email, password, optional Iranian mobile (`09xxxxxxxxx`), and one of the 9 `UserRole` choices.
  2. Filter by `role` and `is_active` for periodic access reviews.
  3. **Last Super Admin Guard:** Inside `transaction.atomic()` (`select_for_update()`), the backend blocks deleting, deactivating, or demoting the sole active `super_admin`.

---

## 3. Product Catalog & Category Management

- **Authorized Roles:** `super_admin`, `website_admin`, `content_manager`, `product_manager` (`IsProductManager`)
- **UI:** `/fa/admin/products`, `/fa/admin/products/categories`
- **Key Capabilities:**
  - Public visibility rule: `status == "published"` AND `visibility == "public"` AND `is_active == True`.
  - Multilingual translations (`fa`, `ar`, `en`) sanitized via Bleach on save, with automatic `SlugHistory` 308 redirect tracking.
  - Pricing display modes (`contact`, `regular`, `discounted`, `hidden`).
  - Cover/gallery images (`ProductImage` enforcing unique `is_cover=True`) and PDF datasheets (`ProductDocument` surfaced on `/fa/downloads`).
  - **Duplicate** action creates a draft copy with a fresh SKU.
- **Media Handoff Note:** Because `/api/v1/media/` requires `IsContentManager`, `product_manager` uses product-level upload fields or requests `content_manager` to upload shared library assets.

---

## 4. Content, Homepage Studio, Gallery & Media Operations

| Module | UI Route | Write Roles (Backend) | Operational Notes & Handoffs |
|---|---|---|---|
| **Articles** | `/fa/admin/articles` | `super_admin`, `website_admin`, `content_manager` | Statuses: `draft`, `published`, `scheduled`. Dedicated `/publish/` and `/archive/` endpoints. |
| **Services** | `/fa/admin/services` | `super_admin`, `website_admin`, `content_manager` | Statuses: `active`, `inactive`. Supports features list and `order`. |
| **Projects** | `/fa/admin/projects` | `super_admin`, `website_admin`, `content_manager` | Statuses: `planning`, `in_progress`, `completed`, `on_hold`, `cancelled`. |
| **Homepage Studio** | `/fa/admin/content/homepage` | `super_admin`, `website_admin`, `content_manager` | 8 ordered sections, CTAs, pinned relations, hero visuals, and signed preview tokens. |
| **Article/Service Cats, Tags, Gallery** | `/admin/categories`, `/tags`, `/gallery` | `super_admin`, `website_admin` (`IsAdminUser` **only**) | `content_manager` must hand off new tag, category, or gallery requests to `website_admin`. |
| **Media Library** | `/fa/admin/media` | Upload/List: `IsContentManager` / **Delete: `IsAdminUser`** | Allowed formats: `jpg, jpeg, png, webp, pdf`. Cleanup (`/media/cleanup/`) is `IsAdminUser` only. |

---

## 5. Support, Contact Requests & Project Inquiries

1. **Contact Requests (`/fa/admin/contacts`):**
   - Accessible to `support_manager`, `website_admin`, `super_admin` (`IsSupportManager`).
   - Statuses: `pending` → `in_review` → `completed` / `rejected`. Supports `admin_note` and owner assignment (`PATCH .../assign/`).
2. **Project Inquiries (`/fa/admin/inquiries`):**
   - View/update by `support_manager`, `engineer`, `website_admin`, `super_admin`.
   - **Handoff:** `support_manager` triages `new` inquiries (`contacted`) and assigns technical cases to `engineer`. `engineer` updates status to `in_design` and `quoted` with technical notes; `support_manager` closes as `accepted` or `rejected`.

---

## 6. Dashboards, Reporting, Configuration & Monitoring

- **Operational Dashboard (`/fa/admin`):** Backed by `/api/v1/admin/dashboard/overview/` (`IsContentManager | IsSupportManager`), showing real SQL `COUNT` aggregates for content quality and status breakdowns.
- **Executive Stats API (`/api/v1/admin/dashboard/stats/`):** `IsSuperAdmin` only.
- **Site Configuration (`/fa/admin/settings`):** `IsSuperAdmin` only — manages logo, favicon, localized company addresses, footer text, social links, and default SEO metadata.
- **Audit Log (`/fa/admin/activity-log`):** Readable by `super_admin`, `website_admin`, and `analyst` (`IsActivityLogViewer`).
- **Health Probe (`/api/v1/health/`):** Unthrottled public readiness probe checking DB connectivity (`200 ok` / `503 unavailable`).
