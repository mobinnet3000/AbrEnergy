# AbrEnergy General User Guide

> [!NOTE]
> This guide is written for general visitors and registered customers of the AbrEnergy platform. All instructions reflect the actual implemented features of the live application.

---

## 1. Introduction to AbrEnergy

**AbrEnergy** is a commercial solar energy platform presenting solar products, engineering services, completed projects, educational articles, and technical documentation. As a visitor or registered user, you can:
- Browse the solar product catalog and download official PDF datasheets and catalogs.
- Explore engineering services, completed solar projects, and the image gallery.
- Read technical articles and guides.
- Run preliminary estimates in the **Solar Calculator** (note: final client calculation formulas are pending client input).
- Submit contact, consultation, or design requests via the contact form.
- Register and sign in to your **User Dashboard (`/fa/dashboard`)** to manage your profile, notifications, and saved calculation history.

![AbrEnergy Desktop Homepage](assets/screenshots/general/public/home-desktop.png)

---

## 2. Registration, Login, Password Reset & Logout

### 2.1 Creating an Account (`/fa/register`)
1. Click **Login** in the top navigation bar and choose **Register** (or navigate to `/fa/register`).
2. Fill in:
   - **Full Name** (minimum 2 characters)
   - **Email** (valid, unique email address)
   - **Password** (minimum 8 characters)
   - **Confirm Password** (must match password)
3. Upon successful registration, your account is assigned the `customer` role, JWT tokens are issued, and you are redirected to `/fa/dashboard`.

![User Registration Page](assets/screenshots/general/auth/register-desktop.png)

### 2.2 Signing In (`/fa/login`)
1. Enter your registered email and password.
2. After login:
   - Standard users (`customer`) are redirected to `/fa/dashboard`.
   - Staff roles (8 internal roles) are redirected to `/fa/admin`.
3. Sessions use JWT tokens (default access token lifetime: **15 minutes**; refresh token lifetime: **7 days**) with automatic silent refresh.

![Login Page](assets/screenshots/general/auth/login-desktop.png)

### 2.3 Password Reset (`/fa/forgot-password`)
- Click Forgot Password on the login screen, enter your email, and submit.
> [!WARNING]
> **Implemented Limitation:** The backend endpoint `/api/v1/auth/password-reset/` logs a `password_reset_request` entry in `ActivityLog` and returns a generic confirmation message, but automated email delivery and token-based reset confirmation are not implemented yet. Contact your `super_admin` for manual password assistance.

![Forgot Password Page](assets/screenshots/general/auth/forgot-password-desktop.png)

### 2.4 Signing Out
- Click **Logout** in the sidebar of `/fa/dashboard` or `/fa/admin`. Your refresh token is blacklisted on the server and local tokens are cleared.

---

## 3. Navigation, Menus, Theme & Localization

- **Top Header Navigation:** Provides access to Home, Products (with dynamic category submenus), Services, Projects, Articles, Gallery, Downloads, Calculator, and Contact.
- **Theme Toggle:** Switch between Light and Dark modes using the Sun/Moon icon in the header.
- **Language:** Currently, `activeLocales` is configured to Persian (`fa`, RTL) only.
- **Mobile Layout:** On smaller viewports, the header collapses into a responsive mobile drawer.

![Mobile Homepage View](assets/screenshots/general/public/home-mobile.png)

---

## 4. Public Pages & Features

| Section | Route | Capabilities Available to Users |
|---|---|---|
| **Homepage** | `/fa` | Brand showcase, featured products, categories, services, calculator teaser, projects, articles, contact CTA |
| **Product Catalog** | `/fa/products` | Browse published products, filter by category (`/fa/products/category/[slug]`), view specs, price mode, and PDFs |
| **Services** | `/fa/services` | Browse active engineering services and open service details (`/fa/services/[slug]`) |
| **Projects** | `/fa/projects` | View project portfolio, type (`on_grid`, `off_grid`, `hybrid`, `large_scale`), capacity (kW), completion %, and images |
| **Articles** | `/fa/articles` | Read published articles, table of contents, tags, and search |
| **Gallery** | `/fa/gallery` | Browse active project/equipment images with category filtering |
| **Downloads** | `/fa/downloads` | Search and filter technical PDF documents (solar packages, modular supports) and download directly |
| **Solar Calculator** | `/fa/calculator` | Preliminary sizing estimate by consumption, city, irradiation, battery & system type *(final formulas pending client input)* |
| **Contact Us** | `/fa/contact` | View official company contact details (when configured in Site Settings) and submit contact/consultation requests |

![Product Catalog Page](assets/screenshots/general/public/products-desktop.png)

![Downloads Center Page](assets/screenshots/general/public/downloads-desktop.png)

![Contact Us Page](assets/screenshots/general/public/contact-desktop.png)

---

## 5. User Dashboard (`/fa/dashboard`)

Once signed in, your dashboard provides:

1. **Dashboard Overview (`/fa/dashboard`):**
   - Profile summary card, notifications shortcut, total saved calculations count, and up to 10 recent calculations.
2. **Profile Management (`/fa/dashboard/profile`):**
   - Update **Full Name**, **Phone Number** (`09xxxxxxxxx` format if provided), and **Biography**.
   - Note: Email and role cannot be changed from this page.
3. **Personal Notifications (`/fa/dashboard/notifications`):**
   - View notifications, mark individual items as read, mark all as read, or delete notifications.
4. **Calculation History (`/fa/dashboard/calculations`):**
   - View saved calculations with city, system type, daily consumption (`kWh`), estimated cost, ROI years, and date.

![Customer Dashboard Overview](assets/screenshots/customer/dashboard/overview.png)

![Customer Profile Page](assets/screenshots/customer/dashboard/profile.png)

![Customer Calculation History Page](assets/screenshots/customer/dashboard/calculations.png)

---

## 6. Search, Filtering, Forms & Validation

- **Search & Filtering:** Pages like `/fa/downloads` filter results dynamically and sync filter state to URL query parameters.
- **Contact Form (`/fa/contact`):**
  - Persian/Arabic digits in phone numbers are automatically normalized; valid phone numbers must contain 7–15 digits.
  - Email must be valid, and message must be at least 5 characters.
  - Guest submissions are rate-limited to **5 requests per minute**.

---

## 7. Common Errors & Support

| Issue | Likely Cause | Resolution |
|---|---|---|
| **Login fails (401)** | Incorrect email/password or deactivated account. | Verify credentials; contact system admin if account is inactive. |
| **Too Many Requests (429)** | Rate limit triggered (10 auth attempts/min or 5 contact submissions/min). | Wait a few minutes and retry. |
| **No phone/address shown on Contact page** | `super_admin` has not populated contact fields in Site Settings. | Use the online contact form on `/fa/contact`. |
| **Calculator accuracy questions** | Official client calculation formulas have not been provided yet. | Treat current outputs as preliminary and submit a consultation request for engineered sizing. |

**Implemented Support Channel:** Use the online **Contact Us (`/fa/contact`)** form, which creates a tracked `ContactRequest` in the admin support queue.
