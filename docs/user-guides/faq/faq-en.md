# AbrEnergy FAQ & Troubleshooting Knowledge Base

This knowledge base addresses common issues across general users, administrators, content/product/support/SEO managers, engineers, analysts, and technical support.

---

## 1. Issue Classification Legend

| Tag | Meaning |
|---|---|
| **[User-Resolvable]** | Can be resolved directly by the user or operator. |
| **[Requires Another Role]** | Intentional RBAC boundary; escalate to an authorized role. |
| **[Requires Developer Intervention]** | Architectural limitation, UI/UX bug, or server configuration item. |

---

## 2. Authentication, Login & Permission Issues

### 1. Login fails with invalid credentials error
- **Type:** [User-Resolvable] / [Requires Another Role]
- **Cause:** Wrong email/password, or account deactivated (`is_active=False`) by `super_admin`.
- **Resolution:** Check keyboard layout and caps lock. If deactivated, ask `super_admin` to reactivate the user in `/fa/admin/users`.

### 2. Submitted "Forgot Password" but received no email
- **Type:** [Requires Another Role] / [Requires Developer Intervention]
- **Cause:** `password_reset_request` (`/api/v1/auth/password-reset/`) currently only records an `ActivityLog` entry and returns a generic message; automated email reset tokens are not implemented.
- **Resolution:** Contact `super_admin` for manual password assistance.

### 3. HTTP 429 (Too Many Requests) on login or contact form
- **Type:** [User-Resolvable]
- **Cause:** DRF throttling triggered (`auth_anon`: 10/minute; `inquiry_anon`: 5/minute).
- **Resolution:** Wait 1–2 minutes and retry.

### 4. Users or Site Settings menus are missing from my Admin sidebar
- **Type:** [Requires Another Role]
- **Cause:** Both routes are gated exclusively to `super_admin` (`roles: ['super_admin']` and `IsSuperAdmin`).
- **Resolution:** Escalate user or site-config changes to `super_admin`.

### 5. Clicking a visible sidebar item returns 403 Permission Denied
- **Type:** [Requires Another Role] / [Requires Developer Intervention]
- **Cause:** Most entries in `navigation.ts` omit `roles` arrays, while backend permissions strictly enforce access (e.g., `content_manager` on `/admin/gallery` or `product_manager` on `/admin/articles`).
- **Resolution:** Hand off the task to an authorized role (`website_admin` or `super_admin`).

---

## 3. Forms, File Uploads & Validation

### 6. Image or PDF upload fails
- **Type:** [User-Resolvable]
- **Likely Causes:**
  1. `.svg` or unsupported extension (only `jpg, jpeg, png, webp, pdf` are allowed; `.svg` is blocked to prevent Stored XSS).
  2. File exceeds size limits (5 MB for brand logo/favicon, 10 MB for media images, 25 MB for PDFs).
  3. Corrupted file or invalid magic bytes (`%PDF-` header / Pillow image verification failed).
- **Resolution:** Convert to valid `PNG/WEBP/JPEG` or `PDF` within size limits and retry.

### 7. Profile phone number update rejected
- **Type:** [User-Resolvable]
- **Cause:** `User.phone_number` validates against `^09\d{9}$`.
- **Resolution:** Enter an 11-digit Iranian mobile number using ASCII digits starting with `09` (no spaces or dashes).

### 8. `seo_manager` gets 403 when saving in Homepage Studio
- **Type:** [Requires Another Role] / [Requires Developer Intervention]
- **Cause:** UI guard `canManageHomepage` permits `seo_manager`, but backend `HomepageAdminView` enforces `IsContentManager`.
- **Resolution:** Ask `content_manager` or `website_admin` to apply homepage edits.

### 9. Cannot deactivate or demote a Super Admin
- **Type:** [User-Resolvable] (Safety Guard)
- **Cause:** Last Active Super Admin protection blocks leaving zero active `super_admin` accounts.
- **Resolution:** Promote or create a second active `super_admin` first.

---

## 4. Catalog, Downloads & Calculator

### 10. Newly created product does not appear on `/fa/products`
- **Type:** [User-Resolvable]
- **Cause:** Public visibility requires ALL three flags: `status = "published"`, `visibility = "public"`, and `is_active = True`.
- **Resolution:** Edit the product and verify all three attributes.

### 11. Uploaded PDF is missing from `/fa/downloads`
- **Type:** [User-Resolvable]
- **Cause:** `/fa/downloads` lists only active `ProductDocument` rows attached to publicly visible products, not standalone Media Library PDFs.
- **Resolution:** Attach the PDF as a `ProductDocument` on a published, public, active product.

### 12. `$` currency symbol appears in `/fa/dashboard/calculations`
- **Type:** [Requires Developer Intervention]
- **Cause:** Frontend `costFormat` formats `estimated_cost` as `USD`, whereas backend calculates and stores `IRR`.
- **Resolution:** Logged in UI/UX findings; interpret stored values as IRR until frontend formatting is updated.

### 13. Are `/fa/calculator` outputs final engineered values?
- **Type:** [Requires Developer Intervention / Pending Client Input]
- **Answer:** **No.** The calculator currently runs a preliminary placeholder `calculate_off_grid` function. Official client formulas, unit costs, and rules are **PENDING CLIENT INPUT**.
