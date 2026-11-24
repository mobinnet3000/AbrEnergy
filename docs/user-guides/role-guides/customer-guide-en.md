# Customer (`customer`) User Guide

> [!NOTE]
> **Customer (`customer`)** is the default role assigned to all users registering on AbrEnergy, granting access to all public pages and the personal User Dashboard (`/fa/dashboard`).

---

## 1. Role Introduction

### Purpose & Responsibilities
`customer` serves prospective buyers, project owners, and visitors who register to save solar calculator runs, receive notifications, and manage their profile.

### Capabilities
- Browse products, download PDF datasheets, read articles, and view services/projects/gallery.
- Submit contact, consultation, or design requests.
- Run preliminary calculations saved automatically to their account.
- Manage profile, notifications, and calculation history in `/fa/dashboard`.

---

## 2. First Login & Orientation

1. Register at `/fa/register` or sign in at `/fa/login`.
2. **Landing Page:** Redirected to **`/fa/dashboard`**.
3. **Dashboard Sidebar:** **Profile** (`/fa/dashboard/profile`), **Notifications** (`/fa/dashboard/notifications`), **Calculations** (`/fa/dashboard/calculations`), **Back to Site**, and **Logout**.

![Customer Dashboard Overview](../assets/screenshots/customer/dashboard/overview.png)

![Customer Dashboard Mobile](../assets/screenshots/customer/dashboard/mobile-overview.png)

---

## 3. Complete Feature Inventory

| Section | Route | Capabilities | Restrictions |
|---|---|---|---|
| **Dashboard Overview** | `/fa/dashboard` | Profile summary, saved calculations count, up to 10 recent runs | Blocked from `/fa/admin` |
| **My Profile** | `/fa/dashboard/profile` | Update `full_name`, `phone_number` (`09xxxxxxxxx`), and `bio` | Email and `role` cannot be changed (self-escalation ignored by serializer) |
| **Notifications** | `/fa/dashboard/notifications` | View notifications, mark read, mark all read, delete | Strictly isolated to own `recipient` (`IDOR-protected`) |
| **Calculation History** | `/fa/dashboard/calculations` | Table of saved calculations (city, system type, consumption, cost, ROI, date) | Own calculations only |
| **Calculator & Contact** | `/fa/calculator`, `/fa/contact` | Run preliminary estimates and submit inquiries | Calculator formulas are preliminary (`PENDING CLIENT INPUT`) |

![Customer Profile](../assets/screenshots/customer/dashboard/profile.png)

![Customer Notifications](../assets/screenshots/customer/dashboard/notifications.png)

![Customer Calculations History](../assets/screenshots/customer/dashboard/calculations.png)

---

## 4. Step-by-Step Practical Tutorials

### Tutorial 1: Updating Your Profile
1. **Objective:** Add a valid contact phone number and bio.
2. **Navigation Path:** `/fa/dashboard` → **Profile** (`/fa/dashboard/profile`).
3. **Steps:** Enter full name, phone number (`09xxxxxxxxx`), and bio, then click **Save Changes**.
4. **Verification:** Confirmation toast appears and updated fields persist on page reload.

### Tutorial 2: Saving & Reviewing a Solar Calculation
1. While signed in, open `/fa/calculator`, enter inputs, and click **Calculate**.
2. Open `/fa/dashboard/calculations` to inspect your newly saved record.

---

## 5. User Checklist
- [ ] Keep your full name and `09xxxxxxxxx` phone number updated in `/fa/dashboard/profile`.
- [ ] Check `/fa/dashboard/notifications` for updates.

---

## 6. Restrictions & Boundaries
- **Admin Shell Blocked:** Navigating to `/fa/admin` redirects `customer` back to `/fa/dashboard`; admin APIs enforce `403 Forbidden`.
- **Cross-User Isolation:** Querying another user's notification or calculation returns `404 Not Found`.

---

## 7. Troubleshooting
- **Phone validation error:** If provided, phone numbers must match the Iranian mobile regex `^09\d{9}$`.
- **`$` symbol in Calculation History table:** Known UI formatting bug in `/dashboard/calculations`; values are stored in **IRR** on the backend.

---

## 8. Role-Specific FAQ
1. **Are anonymous calculations linked to my account automatically?** No, guest runs are keyed by `X-Session-ID`. Sign in before running calculations to link them to your account.
2. **How do I reset a forgotten password?** `/fa/forgot-password` currently logs an audit request without sending an email; contact support/admin for assistance.
