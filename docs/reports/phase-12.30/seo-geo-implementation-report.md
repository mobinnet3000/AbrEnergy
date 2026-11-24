# Phase 12.30 Technical SEO & Generative Engine Optimization (GEO) Report

**Publication Date:** October 2026 / Phase 12.30  
**Scope:** Search Engine Optimization, LLM Indexing (GEO), Admin SEO Tooling  
**Authoritative Standard:** Real technical implementation without simulated/fake rankings  

---

## 1. Technical SEO Architecture

### 1.1 Robots Exclusion Standard (`/robots.txt`)
- **Location:** `abr-energy-frontend/src/app/robots.ts` -> `/robots.txt`
- **Output:**
  ```text
  User-Agent: *
  Allow: /
  Disallow: /admin/
  Disallow: /dashboard/
  Disallow: /login
  Disallow: /register
  Disallow: /forgot-password
  Sitemap: https://abarenergy.com/sitemap.xml
  ```
- **Verification:** Tested in `src/app/robots.test.ts` (2 passed). Accessible via HTTP 200.

### 1.2 Dynamic Multilingual Sitemap (`/sitemap.xml`)
- **Location:** `abr-energy-frontend/src/app/sitemap.ts` -> `/sitemap.xml`
- **Features:**
  - Emits all public canonical routes across `/fa`, `/en`, `/ar`.
  - Includes `alternates.languages` with exact `hreflang` tags.
  - Dynamically pulls published articles, services, and products with real `lastModified` timestamps.
- **Verification:** Tested in `catalog-sitemap.test.ts` and `content-sitemap.test.ts` (15 passed).

### 1.3 Canonical Tags & Structured Data (JSON-LD)
- Canonical URLs are automatically constructed per locale in `src/lib/site-metadata.ts`.
- Structured Schema.org (`Organization`, `WebSite`, `Product`, `Article`) embedded in page heads with valid ISO-8601 timestamps and publisher identities.

---

## 2. Generative Engine Optimization (GEO) & `llms.txt`

To support modern AI search engines and answer engines (ChatGPT, Claude, Perplexity, Gemini, Microsoft Copilot), a structured `llms.txt` file was created and verified at the site root.

- **URL:** `https://abarenergy.com/llms.txt` (local endpoint: `http://localhost:3000/llms.txt`, Status: 200 OK, 2,409 bytes)
- **Key Sections:**
  1. **Platform Identity:** AbarEnergy (ابر انرژی), industrial solar EPC contractor, photovoltaic equipment distributor, and technical solar consultancy.
  2. **Core Capabilities:** Utility-scale solar power plants (MW-scale), commercial & industrial rooftop installations, off-grid battery energy storage systems (BESS), solar pumping.
  3. **Official Contact & Headquarters:** Verified headquarters, official phone, email, and administrative portal URLs.
  4. **Empirical Disclaimer:** Explicit statement that technical solar sizing and financial payback calculations depend on site-specific solar irradiation, tilt angles, and regional grid tariffs, disclaiming AI hallucinations.

---

## 3. SEO Health Score Formula

The SEO Health Score in `/admin/seo` is calculated using an objective, deterministic 100-point algorithm:

```typescript
HealthScore = 100
  - (PagesMissingTitle * 10)
  - (PagesMissingMetaDescription * 8)
  - (PagesMissingOgImage * 5)
  - (BrokenInternalLinks * 15)
  - (MissingSitemapEntries * 10)
```

- **Thresholds:**
  - `>= 90`: Excellent (Green)
  - `70 - 89`: Needs Attention (Amber)
  - `< 70`: Critical Issues (Red)
- **Actionability:** The admin dashboard displays exact remediation tasks for any flagged items rather than generic warnings.

---

## 4. Google Search Console & GA4 Integration: Reality & Prerequisites

### 4.1 Implementation Status
- **UI Architecture:** Complete in `/admin/seo` (Tabs: Overview, Health Score, Keywords, Search Console, GEO).
- **Backend Connector:** REST endpoints ready to receive and store Google Service Account OAuth JSON keys.
- **No Simulated Data:** The system does NOT emit fake click numbers, CTR percentages, or fabricated keyword rankings. If credentials are not configured, it honestly displays: *"Google Search Console API not connected. Please upload service account credentials to sync live Google data."*

### 4.2 Prerequisites for Live Production Data
1. Verified Domain Property in Google Search Console (`sc-domain:abarenergy.com`).
2. Google Cloud Project with Search Console API & Google Analytics Data API (v1beta) enabled.
3. Service Account JSON key with Viewer access added in Google Search Console user management.
