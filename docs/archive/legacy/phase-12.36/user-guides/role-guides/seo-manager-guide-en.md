# SEO Manager (`seo_manager`) User Guide

> [!NOTE]
> The **SEO Manager (`seo_manager`)** monitors technical SEO health and AI/GEO readiness, manages the tracked keyword repository, and identifies entities missing SEO metadata.

---

## 1. Role Introduction

### Purpose & Responsibilities
`seo_manager` equips SEO and growth specialists to audit indexable pages, sitemaps, structured data (`JSON-LD`), GEO readiness, and target keywords without exposing user administration or editorial write access.

### Key Deliverables
- Monitor the explainable SEO Health Score and deduction list in `/fa/admin/seo`.
- Create, filter, update, delete, and export `SeoKeyword` entries (`/api/v1/admin/seo/keywords/`).
- Audit GEO readiness and honest GSC/GA4 integration status.

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`; you land on `/fa/admin`.
2. **Dashboard Note:** `/api/v1/admin/dashboard/overview/` returns `403` for `seo_manager`; your primary workspace is **SEO Dashboard** at `/fa/admin/seo`.
3. **UI Mismatch Alert:** `admin/content/homepage` allows UI edits via `canManageHomepage`, but backend `HomepageAdminView` enforces `IsContentManager` and rejects saves with `403`. Coordinate homepage copy/SEO edits with `content_manager`.

![SEO Manager Dashboard](../assets/screenshots/seo_manager/dashboard/overview.png)

---

## 3. Complete Feature Inventory

`/fa/admin/seo` exposes 5 tabs:

| Tab / Feature | Actual Behavior | Backend Gate |
|---|---|---|
| **Overview** | Counts indexable pages, articles/products missing meta, `sitemap.xml` & `robots.txt` status, JSON-LD types | `IsSeoAccess` (Read) |
| **Keywords** | Add keyword, filter by `locale`, `search_intent`, `priority`, delete, and **Export CSV** | `IsSeoAccess` (Full + Export) |
| **Integrations** | Honest status for GSC & GA4 (`is_connected: false` when credentials are unconfigured; never fabricated) | `IsSeoAccess` |
| **GEO Readiness** | Compliance indicators for Schema.org types, `canonical`, `hreflang`, and AI crawler accessibility | `IsSeoAccess` |
| **Health Score** | Deterministic 0–100 score, grade (`A/B/C`), and actionable deduction list | `IsSeoAccess` |

![SEO Overview Tab](../assets/screenshots/seo_manager/seo/seo-overview.png)

![SEO Keywords Tab](../assets/screenshots/seo_manager/seo/seo-keywords.png)

![SEO GEO Readiness Tab](../assets/screenshots/seo_manager/seo/seo-geo.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Adding Tracked Keywords & Exporting CSV
1. **Objective:** Register a high-priority commercial keyword and export the list for content writers.
2. **Navigation Path:** `/fa/admin` → Content section → **SEO Dashboard** (`/fa/admin/seo`) → **Keywords** tab.
3. **Steps:** Click **Add Keyword**, fill keyword, locale (`fa`), target country (`IR`), target page (`/products`), search intent (`commercial`), priority (`high`), and save. Click **Export CSV** to download `abarenergy-seo-keywords.csv`.
4. **Verification:** Keyword appears in the table and CSV opens cleanly in Excel with UTF-8 BOM.

### Tutorial 2: Auditing & Escalating Missing SEO Metadata
1. Check **Health** / **Overview** deductions (missing `default_meta_title`, missing `logo`, or articles/products lacking SEO fields).
2. Escalate Site Settings issues to `super_admin`, article issues to `content_manager`, and product issues to `product_manager`.

---

## 5. Daily Checklist
- [ ] Review SEO Health Score and missing-metadata counts in `/fa/admin/seo`.
- [ ] Update tracked keywords and priorities for active campaigns.
- [ ] Verify `/sitemap.xml` and `/robots.txt` after major catalog/article releases.

---

## 6. Restrictions & Boundaries
- **Direct Edits to Articles, Products, Homepage Studio, Site Settings:** Blocked (`403 Forbidden`). `seo_manager` is not in `IsContentManager` or `IsProductManager`.
- **Live Google Rank Metrics:** GSC/GA4 metrics require external Google API credentials (`is_connected: false` until configured).

---

## 7. Troubleshooting
- **HTTP 403 saving Homepage Studio:** Expected backend behavior (`IsContentManager`). Request `content_manager` to apply homepage updates.
- **No GSC clicks/impressions shown:** Expected when `GSC` credentials are not provisioned; the platform intentionally refuses to fabricate SEO telemetry.

---

## 8. Role-Specific FAQ
1. **How is the SEO Health Score calculated?** Starts at 100: -10 if default site meta title/description is empty, -5 if company logo is missing, and -2 per missing article/product SEO meta (capped at -20).
2. **Does CSV export preserve Persian characters?** Yes, `SeoKeywordExportView` prepends a UTF-8 BOM (`\ufeff`).
