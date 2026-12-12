# Phase 28 — Release Gate

## Acceptance Criteria Checklist

1. **Performance bottleneck identified & measurable improvement achieved:** PASS (DCL reduced 93–97%, LCP reduced to 104–352ms locally, backend public cache hits at 0 SQL queries / < 1.2ms, Results First Load JS reduced by 104 kB).
2. **No security controls weakened:** PASS (Auth, RBAC, CSRF, HttpOnly cookies, ownership isolation, and rate limiting preserved; personal/session data excluded from public cache).
3. **Isometric visualization on Results page:** PASS (`results-isometric-section` dynamically rendered from calculation appliances).
4. **Rooftop solar panels bucketed (2, 4, 8, 12) at ~30° apparent tilt:** PASS (verified in unit tests and Playwright E2E).
5. **Real panel count preserved in backend & hidden in public text outputs:** PASS.
6. **Isometric visualization included at end of PDF:** PASS (vector ReportLab `Drawing` on Page 2).
7. **PDF RTL, fonts, pagination, logo, and `site_url`:** PASS on Windows (`fa`, `en`, `ar` verified).
8. **No internal formulas (`0.76`, `1.25`) or debug tokens in public outputs:** PASS.
9. **Environmental data consistent with source & framed as estimate:** PASS (Ember/OWID 2025 + US EPA across Results, PDF, Energy Card).
10. **Energy Card has logo, brand, `site_url`, local QR code:** PASS.
11. **Raw PSH hidden in public outputs (zone classification only):** PASS.
12. **Multilingual (`fa`, `en`, `ar`) verified:** PASS.
13. **All tests executed & documented:** PASS (686 pytest, 892 Vitest, `tsc --noEmit`, `next build`, Playwright E2E).
14. **No unintended Git/Media/DB changes:** PASS (`git status` clean of commits/resets; production DB untouched).

## Known Environment Limitations
- PDF rendering and font resolution were verified on **Windows**; **Linux/Docker** production container verification and real **VPS** network TTFB / interactive INP remain `NOT MEASURED` locally.

## Final Verdict

**`PASS WITH LIMITATIONS — OWNER ACTION REQUIRED`**

*(All Phase 28 engineering, performance, visual, and automated regression criteria passed locally; owner verification on the Linux/VPS production environment is recommended before final deploy.)*
