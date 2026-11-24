# Phase 12.30 Multilingual Readiness & Parity Report

**Publication Date:** October 2026 / Phase 12.30  
**Languages Evaluated:**
- **Persian (`fa`):** Primary Language / Right-to-Left (RTL) / Default Locale
- **English (`en`):** International / Left-to-Right (LTR)
- **Arabic (`ar`):** Regional / Right-to-Left (RTL)

---

## 1. Localization Architecture

The platform uses `next-intl` integrated with Next.js App Router dynamic route parameter `[locale]`.

- **Middleware:** `src/middleware.ts` inspects incoming request paths and browser `Accept-Language` headers, redirecting `/` to `/{defaultLocale}` (`/fa`).
- **HTML Shell:** `src/app/[locale]/layout.tsx` dynamically sets `<html lang="{locale}" dir="{dir}">` where `dir="rtl"` for `fa` and `ar`, and `dir="ltr"` for `en`.
- **Typography:**
  - RTL (`fa`, `ar`): Font family `Vazirmatn`, sans-serif with proper Arabic/Persian glyph shaping and Persian numeral formatting.
  - LTR (`en`): Font family `Inter`, sans-serif with Western numeral formatting.

---

## 2. Route Tree Parity Matrix

All primary public and administrative routes are fully accessible in all 3 locales:

| Route Path | Persian (`fa`) | English (`en`) | Arabic (`ar`) | Functionality |
| :--- | :---: | :---: | :---: | :--- |
| `/[locale]/` | 200 OK | 200 OK | 200 OK | Homepage with hero, services, featured products, calculators |
| `/[locale]/products` | 200 OK | 200 OK | 200 OK | Industrial product catalog with category filters & search |
| `/[locale]/products/[slug]` | 200 OK | 200 OK | 200 OK | Product detail, technical specifications, datasheet downloads |
| `/[locale]/services` | 200 OK | 200 OK | 200 OK | EPC solar services, rooftop solar, solar pumping |
| `/[locale]/services/[slug]` | 200 OK | 200 OK | 200 OK | Detailed service methodology and project scope |
| `/[locale]/projects` | 200 OK | 200 OK | 200 OK | Portfolio of executed solar power plant installations |
| `/[locale]/articles` | 200 OK | 200 OK | 200 OK | Technical knowledge base and solar energy guides |
| `/[locale]/calculator` | 200 OK | 200 OK | 200 OK | On-grid & off-grid solar capacity calculator |
| `/[locale]/contact` | 200 OK | 200 OK | 200 OK | Contact form, official company address, phone, live map |
| `/[locale]/login` | 200 OK | 200 OK | 200 OK | JWT authentication login page |
| `/[locale]/register` | 200 OK | 200 OK | 200 OK | Customer registration |
| `/[locale]/dashboard` | 200 OK | 200 OK | 200 OK | Customer private portal (inquiries & calculation history) |
| `/[locale]/admin/*` | 200 OK | 200 OK | 200 OK | Comprehensive administrative backoffice (8 modules) |

---

## 3. CMS Multilingual Data Schema

In Django backend, all CMS content models implement multi-locale database fields:

- **Articles (`Article`):**
  - `title`, `title_en`, `title_ar`
  - `slug`, `slug_en`, `slug_ar`
  - `summary`, `summary_en`, `summary_ar`
  - `content`, `content_en`, `content_ar`
- **Services (`Service`):**
  - `title`, `title_en`, `title_ar`
  - `short_description`, `short_description_en`, `short_description_ar`
  - `description`, `description_en`, `description_ar`
- **Company Settings (`SiteSettings`):**
  - `company_name`, `company_name_en`, `company_name_ar`
  - `address`, `address_en`, `address_ar`
  - `city`, `city_en`, `city_ar`
  - `province`, `province_en`, `province_ar`

---

## 4. Enum Localization (`ENUM_DICTIONARY`)

All backend model choices are mapped to 3-language translations in `src/lib/enum-labels.ts`:
- **Project Types:** Residential, Commercial, Industrial, Agricultural.
- **Inquiry Statuses:** New, Pending Review, Contacted, In Progress, Completed, Cancelled.
- **Publication Statuses:** Draft, Published, Archived.
- **Roles:** Super Admin, Website Admin, Content Manager, Product Manager, Support Manager, SEO Manager, Engineer, Analyst, Customer.
- **Discount Types:** Percentage, Fixed.
- **Document Types:** Datasheet, Manual, Certificate, Catalog, Other.
- **SEO Robots Directives:** Index & Follow, Noindex & Follow, Index & Nofollow, Noindex & Nofollow.
- **Fallback Guarantee:** Any unrecognized or custom string invokes `getUnknownOptionFallback()`, preventing technical code leakage in user-facing UI.
