# Product Manager (`product_manager`) User Guide

> [!NOTE]
> The **Product Manager (`product_manager`)** specializes in managing the product catalog, hierarchical product categories, technical specifications, pricing display modes, and downloadable PDF datasheets.

---

## 1. Role Introduction

### Purpose & Responsibilities
`product_manager` enables commercial and product engineering teams to maintain accurate product specs, pricing modes, and PDF documentation without exposure to editorial articles, user accounts, or system configuration.

### Key Deliverables
- Create, edit, duplicate, publish, and archive products (`IsProductManager`).
- Maintain the hierarchical `ProductCategory` tree and sort order.
- Configure `ProductSpecification`, `ProductAttributeValue`, and `ProductPrice` display modes (`contact`, `regular`, `discounted`, `hidden`).
- Attach `ProductDocument` PDFs (surfaced automatically on `/fa/downloads`).

---

## 2. First Login & Orientation

1. Sign in at `/fa/login`; you are redirected to `/fa/admin`.
2. **Dashboard Note:** Aggregate overview cards (`/api/v1/admin/dashboard/overview/`) return `403` for `product_manager` (gated to `IsContentManager | IsSupportManager`), while **Recent Products** and direct links to `/fa/admin/products` and `/fa/admin/products/categories` work normally.

![Product Manager Dashboard](../assets/screenshots/product_manager/dashboard/overview.png)

---

## 3. Complete Feature Inventory

| Module | Route / API | Allowed Actions | Restrictions |
|---|---|---|---|
| **Products List** | `/fa/admin/products` (`IsProductManager`) | Create, edit, duplicate, change status (`draft`, `published`, `archived`), delete | Standalone `/media/` picker list returns `403` |
| **Product Editor** | `/fa/admin/products/new`, `/[id]/edit` | Multilingual translations, unique SKU, pricing, specs, images, PDFs, SEO | Upload/attach assets via product form endpoints |
| **Product Categories** | `/fa/admin/products/categories` | Create, edit, duplicate, delete, parent/child tree | Category cannot be its own parent |
| **Attribute Definitions** | `API: /admin/product-categories/attributes/` | List and create attribute definitions (`text`, `number`, `boolean`, `select`) | Sidebar link `/admin/products/attributes` is `disabled` in UI |

![Products List](../assets/screenshots/product_manager/products/products-list.png)

![Product Categories List](../assets/screenshots/product_manager/categories/categories-list.png)

![Create Product Form](../assets/screenshots/product_manager/products/product-create.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Creating & Publishing a Product with Technical Specs & PDF
1. **Objective:** Add a new solar product and publish it to `/fa/products`.
2. **Prerequisites:** Unique SKU, product image, and PDF catalog/datasheet.
3. **Navigation Path:** Sidebar → **Products** → **All Products** → **New Product** (`/fa/admin/products/new`).
4. **Steps:** Enter unique SKU, select category, set status (`published`) and visibility (`public`), fill translations, set pricing mode (`contact`/`regular`/`discounted`/`hidden`), add specifications and PDF document, and save.
5. **Verification:** Confirm product appears on `/fa/products` and its PDF appears on `/fa/downloads`.
6. **Common Mistakes:** Duplicate SKU causes HTTP 400. Changing a published slug automatically records a `SlugHistory` entry for HTTP 308 redirects.

### Tutorial 2: Duplicating an Existing Product
1. In `/fa/admin/products`, open the row action menu and click **Duplicate**.
2. A draft copy with a new SKU is created for rapid editing.

---

## 5. Daily Checklist
- [ ] Review `draft` products for missing cover images, PDFs, or `seo_title`.
- [ ] Verify active pricing display modes and discount schedules.
- [ ] Audit inactive or empty product categories.

---

## 6. Restrictions & Boundaries
- **Articles, Services, Projects & Homepage Studio:** Write operations return `403 Forbidden`. *(Note: Dashboard Quick Actions mistakenly display content write buttons for `product_manager` due to a UI guard bug, but backend blocks them).*
- **Standalone Media Library (`/api/v1/media/upload/`):** Blocked (`403 Forbidden` — `IsContentManager` only).
- **Contacts, Inquiries, SEO, Users, Site Settings:** Blocked (`403 Forbidden`).

---

## 7. Troubleshooting
- **403 on Dashboard Overview or Media Picker:** Expected backend gate; use product-level fields or ask `content_manager` to upload shared media.
- **"Attributes" sidebar item disabled:** Intentionally marked `disabled: true` in `navigation.ts`.

---

## 8. Role-Specific FAQ
1. **How do PDFs appear on `/fa/downloads`?** Any active `ProductDocument` attached to a `published` + `public` + `is_active` product is automatically listed there.
2. **Why can't I edit articles?** Editorial modules require `content_manager`, `website_admin`, or `super_admin`.
