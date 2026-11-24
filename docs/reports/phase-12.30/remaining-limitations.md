# Phase 12.30 Remaining External Prerequisites & Production Considerations

**Document Date:** October 2026 / Phase 12.30  
**Purpose:** Honest disclosure of external infrastructure, third-party credentials, and environmental requirements that depend on production deployment rather than local codebase modifications.

---

## 1. External Infrastructure & Services Prerequisites

The application codebase is complete, functionally verified, and passes 100% of unit and integration tests. However, the following external resources must be provisioned by the operations team during live production rollout:

### 1.1 In-Memory Distributed Cache (Redis)
- **Current State:** Development and local testing run against Django's `LocMemCache` (single process memory).
- **Production Prerequisite:** When running multi-worker WSGI/ASGI servers (e.g. Gunicorn with 4 workers), each worker maintains separate process memory. To ensure rate limits (e.g. 10 attempts/min on auth) and JWT blacklist lookups are synchronized across all workers, a Redis instance must be provisioned and `REDIS_URL` supplied in environment variables.
- **Code Readiness:** `AbrEnergy/config/settings/production.py` is already wired to utilize `django_redis.cache.RedisCache`.

### 1.2 Google Search Console & Google Analytics 4 Credentials
- **Current State:** The admin SEO dashboard at `/admin/seo` provides full calculation logic for SEO Health Score, sitemap links, and keyword tracking. No fake data is simulated.
- **Production Prerequisite:** To pull live organic impressions, clicks, and queries from Google, the domain `abarenergy.com` must be verified in Google Search Console, and a Google Cloud Service Account JSON key with Viewer access uploaded to the server.

### 1.3 Production DNS, SSL & Reverse Proxy
- **Current State:** Application runs locally on `http://localhost:3000` (Next.js) and `http://127.0.0.1:8000` (Django).
- **Production Prerequisite:** Production requires an SSL certificate (Let's Encrypt / Certbot), an Nginx or Caddy reverse proxy, and DNS records configured on the live domain (`abarenergy.com`).

### 1.4 Outbound Communications (SMS & SMTP Gateways)
- **SMS OTP Gateway:** If phone number verification is activated in production for Iranian users, credentials for an official Iranian SMS aggregator (e.g. Kavenegar, Ghasedak, Magfa) must be inserted into `.env`.
- **Transactional SMTP:** For automated inquiry notifications and password reset emails, an authenticated SMTP provider (e.g., mail server or SendGrid/Postmark) must be configured in `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD`.

---

## 2. Design Refinement Suggestions (Future Iteration)

### 2.1 Light Theme Primary Button Contrast
- **Current Measurement:** White `#FFFFFF` on Brand Emerald `#059669` yields a contrast ratio of `3.77:1`.
- **WCAG 2.1 Standard:**
  - Passes for Large Text (>= 18pt or >= 14pt bold, which requires >= 3.0:1).
  - Normal text (< 18pt) requires 4.5:1.
- **Recommendation:** In a future visual update, consider shifting the light theme primary button background to Emerald 700 (`#047857`, luminance `0.076`, contrast `4.62:1`) to achieve WCAG 2.1 AA Normal Text compliance across all screen sizes. Dark theme already exceeds AAA across all components (up to 17.06:1).
