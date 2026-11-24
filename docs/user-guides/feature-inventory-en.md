# AbrEnergy Feature & Workflow Inventory

This inventory lists every implemented feature across the AbrEnergy backend and frontend, along with its verified implementation status and source evidence.

---

## 1. Modular Feature Inventory

| Module | Capability | Frontend Route | Backend Endpoint | Actual Status | Code Evidence |
|---|---|---|---|---|---|
| **Auth** | User Registration | `/fa/register` | `POST /api/v1/auth/register/` | Implemented | `RegisterView` (assigns `customer`) |
| **Auth** | Login & JWT Issuance | `/fa/login` | `POST /api/v1/auth/login/` | Implemented | `CustomTokenObtainPairView` (Access 15m, Refresh 7d) |
| **Auth** | Rotating Refresh & Logout | Auto / Sidebar button | `POST /auth/refresh/`, `/logout/` | Implemented | `ROTATE_REFRESH_TOKENS`, `Blacklist` |
| **Auth** | Password Reset | `/fa/forgot-password` | `POST /api/v1/auth/password-reset/` | **Partial (Audit-Only)** | Logs `ActivityLog` only; no email/token delivery |
| **Users** | User & Role Management | `/fa/admin/users` | `/api/v1/admin/users/**` | Implemented | `IsSuperAdmin` + Last Super Admin guard |
| **Site Config** | Branding, Footer Address, Default SEO | `/fa/admin/settings` | `/api/v1/admin/site-config/` | Implemented | `SiteSettings` (pk=1) + `IsSuperAdmin` |
| **Homepage** | Homepage Studio & Signed Preview | `/fa/admin/content/homepage` | `/api/v1/admin/homepage/**` | Implemented | `HomepageConfig`, `HomepageSection`, `preview_tokens.py` |
| **Products** | Catalog, Categories, Pricing, PDFs, Duplicate | `/fa/admin/products/**`, `/fa/products/**` | `/api/v1/admin/products/**`, `/products/**` | Implemented | `IsProductManager`, `SlugHistory` (308 redirects) |
| **Product Attributes** | Attribute Definitions | `/admin/products/attributes` (disabled) | `/api/v1/admin/product-categories/attributes/` | **Partial in UI** | Backend API live; sidebar entry `disabled: true` |
| **Articles** | Authoring, Rich-Text, Publish/Archive | `/fa/admin/articles/**`, `/fa/articles/**` | `/api/v1/admin/articles/**` | Implemented (GET leak) | `bleach` + `DOMPurify`; authenticated `GET` exposes drafts |
| **Services & Projects** | Engineering Services & Portfolio | `/fa/admin/services/**`, `/projects/**` | `/api/v1/admin/services/**`, `/projects/**` | Implemented (GET leak) | `Service`, `Project`, `ProjectImage` |
| **Cats, Tags & Gallery** | Article/Service Cats, Tags, Gallery | `/fa/admin/categories`, `/tags`, `/gallery` | `/categories/`, `/tags/`, `/admin/gallery/` | Implemented | Writes gated to `IsAdminUser` |
| **Media Library** | Upload Image/PDF, Search, Delete | `/fa/admin/media` | `/api/v1/media/**` | Implemented | Blocks `.svg`, verifies `%PDF-` & Pillow |
| **Downloads** | Public PDF Datasheet Center | `/fa/downloads` | `GET /api/v1/products/documents/` | Implemented | Lists active docs of public published products |
| **Contacts & Inquiries** | Public Forms, Triage & Assignment | `/fa/contact`, `/fa/admin/contacts`, `/inquiries` | `/api/v1/contact/`, `/admin/contact-requests/`, `/project-inquiries/` | Implemented | `InquiryAnonRateThrottle` (5/min) |
| **SEO & GEO** | Health Score, Keywords, CSV, GEO | `/fa/admin/seo` | `/api/v1/admin/seo/**` | Implemented | `SeoKeyword`, `sitemap.xml`, `robots.txt` (GSC/GA4 external) |
| **Notifications** | Personal Notification Inbox | `/fa/dashboard/notifications`, `/admin/notifications` | `/api/v1/notifications/**` | Implemented | Isolated by `recipient=request.user` |
| **Calculator** | Preliminary Sizing & History | `/fa/calculator`, `/fa/dashboard/calculations` | `/api/v1/calculator/**` | **Preliminary / Deferred** | Hardcoded placeholder `calculate_off_grid`; **PENDING CLIENT INPUT** |
| **Activity Log** | Automatic & Manual Audit Trail | `/fa/admin/activity-log` | `/api/v1/admin/activity-log/` | Implemented | `ActivityLogMiddleware` + `IsActivityLogViewer` |

---

## 2. Documented Workflow Inventory

| ID | Workflow Name | Status | Reference |
|---|---|---|---|
| **WF-01** | User Onboarding, JWT Auth & Session Lifecycle | Complete (Password Reset partial) | [workflows-guide-en.md](workflows/workflows-guide-en.md#1-user-onboarding-authentication--session-lifecycle) |
| **WF-02** | Content Authoring, Preview & Publishing | Complete | [workflows-guide-en.md](workflows/workflows-guide-en.md#2-content-authoring-preview--publishing-articles-services-projects-homepage) |
| **WF-03** | Product Catalog, Duplicate, Slug Redirect & PDF Downloads | Complete | [workflows-guide-en.md](workflows/workflows-guide-en.md#3-product-catalog--downloads-management) |
| **WF-04** | Contact Requests & Project Inquiry Engineering Handoff | Complete | [workflows-guide-en.md](workflows/workflows-guide-en.md#4-contact-requests--project-inquiry-lifecycle-crm--engineering-handoff) |
| **WF-05** | SEO/GEO Health Monitoring & Activity Auditing | Complete (GSC/GA4 external) | [workflows-guide-en.md](workflows/workflows-guide-en.md#5-seo-geo-readiness--system-audit-operations) |
| **WF-06** | Solar Calculator Preliminary Execution | Preliminary (PENDING CLIENT INPUT) | [workflows-guide-en.md](workflows/workflows-guide-en.md#6-current-solar-calculator-flow-preliminary--deferred-pending-client-input) |
