# Findings Resolution — Phase 18.4.2.2.2.2

| Finding ID | Severity | Original Status | Resolution Status | Verification |
| --- | --- | --- | --- | --- |
| `FIND-AUDIT-01` | Medium | `FAIL` | **RESOLVED (`PASS`)** | `rotate_token(request)` added to Login & Register; verified secret rotation + old CSRF rejection (`403`) in pytest & Playwright. |
| `FIND-AUDIT-02` | Medium | `FAIL` | **RESOLVED (`PASS`)** | `validate_password()` integrated into `RegisterSerializer` & `ChangePasswordSerializer`; verified with short/common/numeric passwords (`400`) & unchanged `token_version`. |
| `FIND-AUDIT-03` | Low | `NOT IMPLEMENTED` | **RESOLVED (`NOT IMPLEMENTED` / Honest UX)** | Backend stub returns `501 Not Implemented`; `/login` link disabled; `/forgot-password` shows unavailable notice without fake success. |
| `FIND-AUDIT-04` | Low | `FAIL` (Test Gap) | **RESOLVED (`PASS`)** | Playwright uses real UI `/fa/dashboard/profile` (`authApi.changePassword`), tests independent User A & User B contexts, checks CSRF rotation, `httpOnly`, and awaits navigation before screenshots. |
