# AbrEnergy End-to-End Workflows & Business Processes

This document describes all implemented end-to-end workflows in the AbrEnergy platform, detailing actors, preconditions, Mermaid flowcharts, status transitions, backend permissions, failure scenarios, and APIs.

---

## 1. User Onboarding, Authentication & Session Lifecycle

- **Business Purpose:** Authenticate visitors and staff securely and route each role to its authorized shell (`/dashboard` vs. `/admin`).
- **Actors:** Guest visitor, `customer`, 8 internal staff roles (`super_admin` manages accounts).
- **Preconditions:** Browser access to API; active user record (`is_active=True`).

```mermaid
flowchart TD
    A["User at /fa/login or /fa/register"] --> B{"Action?"}
    B -->|Register| C["POST /api/v1/auth/register/ (assigns customer role)"]
    B -->|Login| D["POST /api/v1/auth/login/ (issues Access 15m + Refresh 7d)"]
    C --> E["Store JWT in localStorage"]
    D --> E
    E --> F{"Role Check"}
    F -->|customer| G["Redirect to /fa/dashboard"]
    F -->|8 Staff Roles| H["Redirect to /fa/admin"]
    G --> I["On 401 -> POST /api/v1/auth/refresh/"]
    H --> I
    I -->|Success| J["Continue with rotated tokens"]
    I -->|Failure| K["Clear storage & redirect to /fa/login"]
    J --> L["Logout: POST /api/v1/auth/logout/ (blacklist refresh token)"]
```

- **Failure Scenarios:**
  - Wrong credentials or inactive account → `401 Unauthorized`.
  - Exceeding 10 attempts/minute → `429 Too Many Requests` (`AuthAnonRateThrottle`).
  - Forgot password (`/api/v1/auth/password-reset/`) → Logs `ActivityLog` only without sending email; requires manual `super_admin` intervention.

---

## 2. Content Authoring, Preview & Publishing (Articles, Services, Projects, Homepage)

- **Business Purpose:** Author, sanitize, preview, and publish multilingual content safely.
- **Actors:** `content_manager`, `website_admin`, `super_admin` (plus `seo_manager` in advisory capacity).

```mermaid
stateDiagram-v2
    [*] --> Draft: Create Article (POST /api/v1/admin/articles/)
    Draft --> Scheduled: Set future publish_date
    Draft --> Published: Direct update or POST .../publish/
    Scheduled --> Published: Transition to published
    Published --> Draft: Unpublish via POST .../archive/
```

- **Key Steps & Permissions:**
  1. Upload media at `/fa/admin/media` (`POST /api/v1/media/upload/` — `IsContentManager`). Pillow verifies images and 5-byte `%PDF-` magic header is checked for documents.
  2. Author rich-text content (TipTap). On save, backend `clean_html()` (Bleach) strips unsafe tags/protocols.
  3. In Homepage Studio (`/fa/admin/content/homepage`), issue short-lived signed preview tokens (`POST /api/v1/admin/homepage/preview-tokens/`) and inspect `/fa/preview/homepage` before saving.
  4. **Admin-only Sub-tasks (`IsAdminUser`):** Creating article/service categories, tags, gallery items, and deleting media files are restricted to `website_admin` and `super_admin`.

![Homepage Studio in Publishing Workflow](../assets/screenshots/content_manager/homepage/homepage-studio.png)

---

## 3. Product Catalog & Downloads Management

- **Business Purpose:** Manage solar equipment SKUs, specs, pricing display modes, and downloadable PDF datasheets.
- **Actors:** `product_manager`, `content_manager`, `website_admin`, `super_admin` (`IsProductManager`).

```mermaid
flowchart LR
    A["Configure Categories (/admin/products/categories)"] --> B["Create or Duplicate Product (status=draft)"]
    B --> C["Populate Translations, Pricing & Technical Specs"]
    C --> D["Attach Cover Image (is_cover=True) & PDF Documents"]
    D --> E{"Public Visibility Gate"}
    E -->|published + public + is_active=True| F["Live on /fa/products & /fa/downloads"]
    E -->|Otherwise| G["Hidden from public catalog"]
```

- **Slug Redirects:** Updating a published category or product slug records a `SlugHistory` entry, enabling HTTP 308 permanent redirects via `/api/v1/products/resolve/` and `/api/v1/product-categories/resolve/`.
- **Failure Scenarios:** Duplicate SKU → `400 Bad Request`; invalid/oversized PDF (>25 MB) → `400 Bad Request`.

![Product Creation Workflow](../assets/screenshots/product_manager/products/product-create.png)

---

## 4. Contact Requests & Project Inquiry Lifecycle (CRM & Engineering Handoff)

- **Business Purpose:** Capture public inquiries, triage customer contacts, assign engineering sizing, and track quote outcomes.
- **Actors:** Visitor/Customer, `support_manager`, `engineer`, `website_admin`, `super_admin`.

```mermaid
stateDiagram-v2
    [*] --> New: Submitted via POST /api/v1/project-inquiry/ (notifies super_admin, website_admin, engineer)
    New --> Contacted: Support outreach (IsSupportManager)
    Contacted --> InDesign: Assigned to engineer via PATCH .../assign/
    InDesign --> Quoted: Engineer records sizing & admin_note
    Quoted --> Accepted: Customer accepts quote
    Quoted --> Rejected: Customer declines or out of scope
```

- **Contact Request Statuses:** `pending` → `in_review` → `completed` / `rejected`.
- **Rate Limiting & Assignment:** Public creation is throttled (`5/minute` via `InquiryAnonRateThrottle`). Reassignment (`/assign/`) is restricted to `IsSupportManager`.

![Project Inquiries Queue](../assets/screenshots/support_manager/inquiries/inquiries-list.png)

---

## 5. SEO, GEO Readiness & System Audit Operations

- **Business Purpose:** Maintain search engine & AI-crawler readiness and audit system mutations.
- **Actors:** `seo_manager`, `content_manager`, `website_admin`, `super_admin`, `analyst` (read-only).
- **Endpoints:** `/api/v1/admin/seo/overview/`, `/api/v1/admin/seo/keywords/`, `/api/v1/admin/seo/keywords/export/`, `/api/v1/admin/activity-log/`.
- **Process:** SEO overview computes deterministic scores from `SiteSettings` and published entity metadata; `seo_manager` manages keywords and exports CSV; `analyst`/`website_admin`/`super_admin` audit `ActivityLog`.

---

## 6. Current Solar Calculator Flow (Preliminary — Deferred Pending Client Input)

> [!WARNING]
> **Deferred Module:** Official calculation engineering formulas are **intentionally postponed** and **PENDING CLIENT INPUT**.

- **Current Implemented Flow:**
  1. User submits `daily_consumption`, `city`, `irradiation`, `battery_type`, and `system_type` at `/fa/calculator` (`POST /api/v1/calculator/off-grid/`).
  2. Backend executes the placeholder `calculate_off_grid` function regardless of `system_type`/`city` and persists a `CalculationHistory` row (`user` or `X-Session-ID`).
  3. Authenticated users view saved runs at `/fa/dashboard/calculations`; `super_admin`/`website_admin` can inspect all history at `GET /api/v1/admin/calculator/history/`.
  4. Users are encouraged via the "Request Consultation" CTA to submit a formal `/fa/contact` inquiry for engineered sizing.
