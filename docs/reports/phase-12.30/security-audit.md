# Phase 12.30 Full-System Security Audit

**Assessment Date:** October 2026 / Phase 12.30  
**Scope:** Backend (Django 5.2 / DRF), Frontend (Next.js 15 App Router), Authentication, Authorization, Storage, Networking  
**Classification:** Evidence-Based Empirical Security Review  

---

## 1. Executive Summary

This security audit inspects 14 critical security vectors across the AbarEnergy codebase. Findings are classified based on concrete source inspection and automated integration test results. No claims of "100% unbreakable" are made; rather, strict boundary enforcements, known environmental limitations, and concrete configurations are documented.

---

## 2. 14-Vector Deep Security Inspection

### Vector 1: Authentication, JWT & Session Security
- **Mechanism:** `djangorestframework-simplejwt` with `AccessToken` (short-lived, 15m) and `RefreshToken` (7d).
- **Rotation:** Refresh token rotation is enabled with blacklisting on refresh and logout (`BLACKLIST_AFTER_ROTATION = True`).
- **Storage:** Frontend stores access tokens in memory / secure client session cookies.
- **Verification:** Tested in `AbrEnergy/apps/users/tests/test_auth_phase1.py` (6 passed).

### Vector 2: Authorization & Endpoint Direct Access
- **Policy:** Explicit permission classes defined on every view class: `IsAuthenticated`, `IsAdminUser`, or custom role classes. Default DRF permissions reject anonymous access where restricted.
- **Verification:** Direct unauthorized `GET /api/v1/admin/site-config/` returns HTTP 401 unauthenticated and HTTP 403 for unauthorized authenticated users.

### Vector 3: Role-Based Access Control (RBAC) & Sole Super-Admin Guard
- **Hierarchy:** 9 discrete roles (`super_admin`, `website_admin`, `content_manager`, `product_manager`, `support_manager`, `seo_manager`, `engineer`, `analyst`, `customer`).
- **Critical Guard:** `check_last_super_admin_violation` prevents demoting, deactivating, or deleting the last active `super_admin`, returning HTTP 400.
- **Verification:** Fully asserted in `AbrEnergy/apps/users/tests/test_phase12_28_rbac_comprehensive.py` (6 passed).

### Vector 4: Broken Object-Level Authorization (BOLA / IDOR)
- **Scoped Querysets:** User-owned resources (notifications, personal inquiries, saved calculation profiles) filter by `request.user` at the ORM layer (`Notification.objects.filter(recipient=request.user)`).
- **Verification:** Customer A cannot view or mark customer B's notification as read; attempts result in HTTP 404 (tested in `test_phase12_28_rbac_comprehensive.py`).

### Vector 5: Input Validation, XSS & SQL Injection
- **SQL Injection:** Django ORM uses parameterized SQL queries exclusively. Raw SQL queries (`raw()` or `extra()`) are absent from business logic.
- **XSS Prevention:**
  - Backend `_sanitize_text` strips HTML and script tags before persisting company settings.
  - React 19 JSX escapes strings by default; rich text rendering uses validated sanitize pipelines.
- **Verification:** Tested in `test_phase12_29_seo_security.py`.

### Vector 6: CSRF, CORS & Cookie Security
- **CORS:** Configured via `django-cors-headers`. Restricted to `CORS_ALLOWED_ORIGINS` in production settings. Wildcard `*` is prohibited in `production.py`.
- **Cookies:** Production settings enforce `SESSION_COOKIE_SECURE = True`, `CSRF_COOKIE_SECURE = True`, `SESSION_COOKIE_HTTPONLY = True`, and `SESSION_COOKIE_SAMESITE = 'Lax'`.

### Vector 7: Rate Limiting & Throttling
- **Throttles Configured:**
  - `AuthAnonRateThrottle`: 10 requests / minute on `/api/v1/users/auth/login/` and `/register/`.
  - `InquiryAnonRateThrottle`: 5 requests / minute on `/api/v1/contact/` and `/project-inquiry/`.
- **Cache Prerequisite:** See Vector 14 below regarding Redis requirement in multi-worker deployment.

### Vector 8: Request Size Limits & Pagination
- **Payload Limits:** `DATA_UPLOAD_MAX_MEMORY_SIZE = 10485760` (10MB) in Django settings.
- **Pagination:** Global `PageNumberPagination` with `PAGE_SIZE = 20` and max limit cap prevents memory exhaustion on large queries.

### Vector 9: Media & File Upload Security
- **File Validation:**
  - Images verified using Pillow (`Image.open`) to confirm valid image headers (blocks polyglot PHP/EXE scripts disguised as PNG).
  - PDFs checked for `%PDF-` magic bytes header.
  - Upload sizes capped at 10MB per file.
  - File names sanitized with `os.path.basename` and unique UUID hashes.
- **Verification:** Tested in `AbrEnergy/apps/media_manager/tests/test_phase9_5_media_library.py`.

### Vector 10: Secrets & Credential Management
- **Environment Variables:** All secrets (`SECRET_KEY`, database credentials, JWT signing keys) read via `os.environ` or `.env`.
- **Git Hygiene:** `.env` and `.env.local` files are ignored in `.gitignore`. No credentials committed to version control.

### Vector 11: Server-Side Request Forgery (SSRF)
- **Zero Outbound HTTP:** The backend server makes zero outbound HTTP requests to user-supplied URLs.
- **URL Validation:** `validate_map_url` validates map links on save, requiring `https://` scheme and blocking internal loopback, private IP ranges, and dangerous protocols (`javascript:`, `data:`, `file:`).

### Vector 12: Sensitive Data Exposure in Logs & API
- **Password Hashes:** User serializers use `write_only=True` for passwords. Passwords never appear in API responses or activity logs.
- **Masking:** Sensitive headers and authentication tokens are filtered from error log aggregators.

### Vector 13: Spam Defenses & Verification
- **Forms:** Contact and Inquiry forms implement client-side Persian digit normalization, rate limits, and server-side duplicate submission suppression within 60-second windows.

### Vector 14: Cache Backend Dependency (LocMemCache vs Redis)
- **Finding:** Development uses `django.core.cache.backends.locmem.LocMemCache`. This is acceptable for single-process testing.
- **Production Requirement:** In multi-worker production (e.g. Gunicorn/Uvicorn with 4+ workers), `LocMemCache` maintains isolated memory per worker, which dilutes rate limits.
- **Resolution:** `AbrEnergy/config/settings/production.py` is preconfigured to use Redis (`django_redis.cache.RedisCache`) via `REDIS_URL`. Redis MUST be running in the production environment.
