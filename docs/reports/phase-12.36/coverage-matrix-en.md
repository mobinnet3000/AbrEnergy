# Phase 12.36 Documentation Coverage & Accuracy Audit Matrix

This matrix maps all discovered roles, pages, features, workflows, restrictions, and screenshot assets to their verified documentation status.

---

## 1. Role Coverage Matrix

| Role (`UserRole`) | Persian Guide (`.md` & `.docx`) | English Guide (`.md` & `.docx`) | Permission Verification | Live Screenshots | Status |
|---|:---:|:---:|:---:|:---:|---|
| `super_admin` | `super-admin-guide-fa` | `super-admin-guide-en` | Verified (`IsSuperAdmin`) | 6 files | **DOCUMENTED** |
| `website_admin` | `website-admin-guide-fa` | `website-admin-guide-en` | Verified (`IsAdminUser`) | 6 files | **DOCUMENTED** |
| `content_manager` | `content-manager-guide-fa` | `content-manager-guide-en` | Verified (`IsContentManager` + `IsProductManager` + `IsSeoAccess`) | 6 files | **DOCUMENTED** |
| `product_manager` | `product-manager-guide-fa` | `product-manager-guide-en` | Verified (`IsProductManager`) | 4 files | **DOCUMENTED** |
| `support_manager` | `support-manager-guide-fa` | `support-manager-guide-en` | Verified (`IsSupportManager`) | 4 files | **DOCUMENTED** |
| `seo_manager` | `seo-manager-guide-fa` | `seo-manager-guide-en` | Verified (`IsSeoAccess`) | 4 files | **DOCUMENTED** |
| `engineer` | `engineer-guide-fa` | `engineer-guide-en` | Verified (`IsSupportManager \| IsEngineer`) | 3 files | **DOCUMENTED** |
| `analyst` | `analyst-guide-fa` | `analyst-guide-en` | Verified (`IsActivityLogViewer` + `IsSeoAccess` GET) | 3 files | **DOCUMENTED** |
| `customer` | `customer-guide-fa` | `customer-guide-en` | Verified (`IsAuthenticated` + `/dashboard`) | 5 files | **DOCUMENTED** |
| `Anonymous` | `general-user-guide-fa` | `general-user-guide-en` | Verified (`AllowAny`) | 14 files | **DOCUMENTED** |

---

## 2. Module, Page & Workflow Coverage

| Module / Capability | Pages & Endpoints | Documented In | Status |
|---|---|---|---|
| **Authentication & Sessions** | `/login`, `/register`, `/forgot-password`, `/auth/*` | `general-user-guide`, `workflows-guide` (`WF-01`) | **DOCUMENTED** *(Forgot-password Audit-Only limitation noted)* |
| **Customer Dashboard & Profile** | `/dashboard`, `/profile`, `/notifications`, `/calculations` | `general-user-guide`, `customer-guide` | **DOCUMENTED** |
| **User & Role Management** | `/admin/users`, `/api/v1/admin/users/**` | `super-admin-guide`, `admin-operations-guide` | **DOCUMENTED** |
| **Global Site Settings** | `/admin/settings`, `/api/v1/admin/site-config/` | `super-admin-guide`, `admin-operations-guide` | **DOCUMENTED** |
| **Products & Categories** | `/products/**`, `/admin/products/**`, `/downloads` | `product-manager-guide`, `workflows-guide` (`WF-03`) | **DOCUMENTED** *(Disabled `/admin/products/attributes` noted)* |
| **Articles, Services & Projects** | `/articles/**`, `/services/**`, `/projects/**`, `/admin/*` | `content-manager-guide`, `workflows-guide` (`WF-02`) | **DOCUMENTED** *(Authenticated GET draft-leak noted)* |
| **Homepage Studio & Preview** | `/admin/content/homepage`, `/preview/homepage` | `content-manager-guide`, `workflows-guide` (`WF-02`) | **DOCUMENTED** |
| **Media Library & Gallery** | `/admin/media`, `/admin/gallery`, `/gallery` | `website-admin-guide`, `content-manager-guide` | **DOCUMENTED** |
| **Contacts & Project Inquiries** | `/contact`, `/admin/contacts`, `/admin/inquiries` | `support-manager-guide`, `engineer-guide`, `workflows-guide` (`WF-04`) | **DOCUMENTED** |
| **SEO, GEO & Activity Log** | `/admin/seo`, `/admin/activity-log`, `/sitemap.xml`, `/robots.txt` | `seo-manager-guide`, `analyst-guide`, `workflows-guide` (`WF-05`) | **DOCUMENTED** |
| **Solar Calculator** | `/calculator`, `/api/v1/calculator/*` | `calculator-deferred-spec`, `workflows-guide` (`WF-06`) | **PARTIALLY DOCUMENTED / DEFERRED** *(Final engine PENDING CLIENT INPUT)* |
| **Backup & Recovery** | `docker-compose.prod.yml` | `technical-documentation` | **NOT DOCUMENTED AS VERIFIED (NOT IMPLEMENTED)** *(No scripts or restore tests exist)* |
