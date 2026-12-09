> [!WARNING]
> **STATUS: `UPDATE REQUIRED` (Phase 12.36 Snapshot):** This English role matrix has not yet been updated for Phases 13–23 (it omits newer calculator/analytics permissions such as `IsAnalyticsViewer`, `IsCalculatorAdmin`, and `IsCalculatorCatalogAdmin`, and lists resolved Phase 12.36 discrepancies).
> For the current authoritative matrix, see [role-matrix-fa.md](role-matrix-fa.md) or [roles-and-permissions-reference-fa.md](../reference/roles-and-permissions-reference-fa.md), or start from the official documentation hub at [docs/README.fa.md](../README.fa.md).

# AbrEnergy Comprehensive Role & Permission Matrix

> [!IMPORTANT]
> This document is derived directly from inspecting the backend source code ([permissions.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/api/v1/permissions.py), [choices.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/users/choices.py), [api_v1.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/config/api_v1.py)) and frontend authorization guards ([admin-permissions.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/lib/admin-permissions.ts), [navigation.ts](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/abr-energy-frontend/src/config/navigation.ts)).

---

## 1. Discovered System Roles

In `AbrEnergy/apps/users/choices.py` (`UserRole`), exactly **9 authenticated roles** are defined, alongside **Anonymous Visitor** access for public endpoints.

> [!NOTE]
> **Reconciliation with earlier reports:** `corporate_customer` does **not** exist in the codebase or database enum. `customer` is the sole customer role.

| # | Technical Identifier (`UserRole`) | English Name | Persian Name | Default Landing Shell |
|:---:|---|---|---|:---:|
| 0 | *(Unauthenticated)* | Anonymous Visitor | بازدیدکننده مهمان | Public Pages (`/fa/...`) |
| 1 | `super_admin` | Super Admin | مدیر ارشد سیستم | Admin CMS (`/fa/admin`) |
| 2 | `website_admin` | Website Admin | مدیر وب‌سایت | Admin CMS (`/fa/admin`) |
| 3 | `content_manager` | Content Manager | مدیر محتوا | Admin CMS (`/fa/admin`) |
| 4 | `product_manager` | Product Manager | مدیر محصولات | Admin CMS (`/fa/admin`) |
| 5 | `support_manager` | Support Manager | مدیر پشتیبانی و ارتباطات | Admin CMS (`/fa/admin`) |
| 6 | `seo_manager` | SEO Manager | مدیر سئو و بازاریابی | Admin CMS (`/fa/admin`) |
| 7 | `engineer` | Engineer | مهندس فنی | Admin CMS (`/fa/admin`) |
| 8 | `analyst` | Analyst (Read-Only) | تحلیل‌گر داده | Admin CMS (`/fa/admin`) |
| 9 | `customer` | Customer | مشتری / کاربر ثبت‌نامی | User Dashboard (`/fa/dashboard`) |

---

## 2. Role Responsibilities, Intended Users & Dependencies

| Role | Purpose & Responsibilities | Intended Users | Key Operational Limitations | Dependencies on Other Roles |
|---|---|---|---|---|
| `super_admin` | Full platform governance, user/role management, site configuration & branding | Technical Director / System Owner | Last active `super_admin` cannot be deleted, deactivated, or demoted | None |
| `website_admin` | Day-to-day operations across content, catalog, gallery, inquiries, and logs | Operations Manager | Blocked (`403`) from `/admin/users/`, `/admin/site-config/`, and `/admin/dashboard/stats/` | Needs `super_admin` for user creation and site-level settings |
| `content_manager` | Authoring/publishing articles, services, projects, homepage studio, products, and media | Editorial & Content Team | Blocked (`403`) on article/service categories, tags, gallery CRUD, and media deletion | Needs `website_admin`/`super_admin` for media deletion and gallery/tag management |
| `product_manager` | Managing product catalog, categories, attributes, specs, pricing modes, and PDFs | Product & Commercial Team | Blocked (`403`) on articles, services, projects, and standalone `/media/upload/` | Needs `content_manager`/`website_admin` for shared media library uploads |
| `support_manager` | Triaging contact requests and project inquiries, updating statuses, assigning owners | Sales & Customer Support | Blocked (`403`) on catalog, CMS content, SEO, and user management | Assigns technical project inquiries to `engineer` |
| `seo_manager` | Monitoring SEO/GEO health, managing tracked keywords, exporting CSV reports | SEO & Digital Marketing | Blocked (`403`) on homepage studio writes, articles, and products | Coordinates with `content_manager` & `product_manager` to fill missing entity metadata |
| `engineer` | Reviewing and updating project inquiry status/notes and using the solar calculator | Solar Design Engineer | Cannot assign inquiries (`403`); blocked from catalog/CMS writes | Receives assigned technical inquiries from `support_manager` |
| `analyst` | Read-only monitoring of `activity-log` and SEO overview/keywords (`GET` + CSV export) | Data Analyst / Auditor | Strictly read-only; any write (`POST/PUT/PATCH/DELETE`) returns `403` | Relies on operational roles to act on findings |
| `customer` | Using public site, managing own profile, viewing personal notifications & calc history | Registered Customers | Blocked from `/admin` (`403` on API, redirected to `/dashboard`) | Receives responses to inquiries from `support_manager`/`engineer` |

---

## 3. Authoritative Backend Permission Matrix

Legend: **C** = Create (`POST`) | **R** = Read (`GET`) | **U** = Update (`PUT`/`PATCH`) | **D** = Delete (`DELETE`) | **P** = Publish/Archive | **—** = Denied (`401`/`403`)

| Module / Resource | Backend Endpoint | Backend Permission Class | `super_admin` | `website_admin` | `content_manager` | `product_manager` | `support_manager` | `seo_manager` | `engineer` | `analyst` | `customer` | Guest |
|---|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Auth Register / Login** | `/api/v1/auth/register/`, `/login/` | `AllowAny` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Own Profile** | `/api/v1/users/me/` | `IsAuthenticated` (owner) | RU | RU | RU | RU | RU | RU | RU | RU | RU | ❌ 401 |
| **User Management** | `/api/v1/admin/users/**` | `IsSuperAdmin` | CRUD | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Site Settings** | `/api/v1/admin/site-config/` | `IsSuperAdmin` | RU | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Dashboard Stats** | `/api/v1/admin/dashboard/stats/` | `IsSuperAdmin` | R | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Dashboard Overview** | `/api/v1/admin/dashboard/overview/` | `IsContentManager \| IsSupportManager` | R | R | R | ❌ 403 | R | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Activity Log** | `/api/v1/admin/activity-log/` | `IsActivityLogViewer` | R | R | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | R | ❌ 403 | ❌ 401 |
| **Products & Categories** | `/api/v1/admin/products/**`, `/admin/product-categories/**` | `IsProductManager` | CRUD+P | CRUD+P | CRUD+P | CRUD+P | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Articles (Admin)** | `/api/v1/admin/articles/**` | `GET`: `AllowAny` / Write: `IsContentManager` | CRUD+P | CRUD+P | CRUD+P | R* | R* | R* | R* | R* | R* | R (pub) |
| **Services (Admin)** | `/api/v1/admin/services/**` | `GET`: `AllowAny` / Write: `IsContentManager` | CRUD | CRUD | CRUD | R* | R* | R* | R* | R* | R* | R (active) |
| **Projects (Admin)** | `/api/v1/admin/projects/**` | `GET`: `AllowAny` / Write: `IsContentManager` | CRUD | CRUD | CRUD | R* | R* | R* | R* | R* | R* | R* |
| **Article/Service Cats & Tags** | `/api/v1/categories/`, `/service-categories/`, `/tags/` | `GET`: `AllowAny` / Write: `IsAdminUser` | CRUD | CRUD | R | R | R | R | R | R | R | R |
| **Gallery (Admin & Cats)** | `/api/v1/admin/gallery/**` | `IsAdminUser` (`GET` cats: `AllowAny`) | CRUD | CRUD | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Homepage Studio & Preview** | `/api/v1/admin/homepage/**` | `IsContentManager` | RU+Token | RU+Token | RU+Token | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Media Upload & List** | `/api/v1/media/`, `/media/upload/` | `IsContentManager` | CR | CR | CR | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Media Delete & Cleanup** | `DELETE /api/v1/media/{id}/`, `/media/cleanup/` | `IsAdminUser` | D | D | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Contact Requests** | `/api/v1/admin/contact-requests/**` | `IsSupportManager` | RU+Assign | RU+Assign | ❌ 403 | ❌ 403 | RU+Assign | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Project Inquiries (View/Edit)** | `/api/v1/admin/project-inquiries/` | `IsSupportManager \| IsEngineer` | RU | RU | ❌ 403 | ❌ 403 | RU | ❌ 403 | RU | ❌ 403 | ❌ 403 | ❌ 401 |
| **Project Inquiry Assign** | `PATCH /api/v1/admin/project-inquiries/{id}/assign/` | `IsSupportManager` | U | U | ❌ 403 | ❌ 403 | U | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **SEO Dashboard & Keywords** | `/api/v1/admin/seo/**` | `IsSeoAccess` | CRUD+Exp | CRUD+Exp | CRUD+Exp | ❌ 403 | ❌ 403 | CRUD+Exp | ❌ 403 | R+Exp | ❌ 403 | ❌ 401 |
| **Calculator (Execute)** | `POST /api/v1/calculator/off-grid/` | `AllowAny` | C | C | C | C | C | C | C | C | C | C |
| **Calculator History (Admin)** | `/api/v1/admin/calculator/history/` | `IsAdminUser` | R (all) | R (all) | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 403 | ❌ 401 |
| **Calculator History (Own)** | `/api/v1/calculator/history/` | Filtered by `user` / `X-Session-ID` | R (own) | R (own) | R (own) | R (own) | R (own) | R (own) | R (own) | R (own) | R (own) | R (sess) |
| **Personal Notifications** | `/api/v1/notifications/**` | `IsAuthenticated` (`recipient=user`) | RUD (own) | RUD (own) | RUD (own) | RUD (own) | RUD (own) | RUD (own) | RUD (own) | RUD (own) | RUD (own) | ❌ 401 |

> [!WARNING]
> **Note on `R*` for Articles, Services, and Projects:** In `article.py`, `service.py`, and `project.py`, `get_permissions()` returns `AllowAny()` for `GET`, and `get_queryset()` only filters `status="published"` / `"active"` when `not request.user.is_authenticated` (and `ProjectListView` has no status filter at all). Consequently, any authenticated user (including `customer`) calling `GET /api/v1/articles/` or `GET /api/v1/admin/articles/` receives `200 OK` and can read draft/inactive records.

---

## 4. Frontend vs. Backend Discrepancies

| ID | Location | Frontend Behavior (UI) | Backend Behavior (API) | Assessment | Recommended Fix |
|:---:|---|---|---|---|---|
| **DISC-01** | Admin Sidebar (`navigation.ts`) | Most sidebar items omit `roles`, so all 8 staff roles see links to modules they cannot access. | Backend enforces `403 Forbidden` on unauthorized endpoints. | Incomplete UX gating (not a server security hole) | Add explicit `roles` arrays matching backend permission classes to all `adminNavSections` entries. |
| **DISC-02** | Homepage Studio (`admin/content/homepage/page.tsx`) | `canManageHomepage` grants edit UI to `seo_manager`. | `HomepageAdminView` uses `IsContentManager`, returning `403` to `seo_manager`. | Guard mismatch | Remove `seo_manager` from `CONTENT_MANAGER_ROLES` or align backend permission if intended. |
| **DISC-03** | Admin Dashboard Quick Actions (`admin/page.tsx`) | `canWriteContent` reuses `canManageProductCategories`, which includes `product_manager`. | `product_manager` gets `403` on article/service/project creation. | Minor UI bug | Separate `canWriteContent` from `canManageProductCategories`. |
| **DISC-04** | Shared `GET` Content Views | Admin UI blocks non-staff from `/admin`. | Authenticated `GET` bypasses `published`/`active` filter, exposing drafts to any logged-in user. | **Medium Security Issue (Draft Leak)** | Gate draft/inactive visibility in `get_queryset()` on `IsContentManager` role check. |
| **DISC-05** | Article/Service Categories, Tags, Gallery | Shown in sidebar to `content_manager`. | Write operations require `IsAdminUser` (`403` for `content_manager`). | Operational role mismatch | Confirm product intent and either grant `IsContentManager` or hide from sidebar. |
| **DISC-06** | `CalculationHistoryView` | Surfaced only in authenticated `/dashboard/calculations`. | No explicit `permission_classes`; uses `X-Session-ID` header for anonymous users. | Intentional design (low risk) | Keep if guest history is desired, or enforce `IsAuthenticated` + opaque UUID session tokens. |
