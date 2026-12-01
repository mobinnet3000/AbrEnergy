# گزارش نهایی ممیزی مستقل امنیت احراز هویت (Phase 18.4.2.2.2.1)

**وضعیت نهایی ممیزی:** **`REJECTED`**

> **تذکر مهم:** این وضعیت به هیچ عنوان به معنای تأیید یا رد ۱۰۰ درصدی امنیت کل محصول نیست؛ بلکه نشان می‌دهد در Scope این ممیزی **۲ نقص امنیتی واقعی با شدت Medium** شناسایی شده است که پیش از پذیرش نهایی باید با تأیید مالک پروژه اصلاح شوند.

---

## ۱. خلاصه اجرایی

ممیزی مستقل و صرفاً خواندنی روی خروجی Phase 18.4.2.2.2 بدون تغییر هیچ فایل Source، تست، تنظیمات، Migration یا دیتابیس انجام شد. کنترل‌های اصلی زیرساختی (جلوگیری از Login/Register بدون CSRF، جداسازی AnonymousSession، ابطال فوری Access/Refresh Token با `token_version`، قفل‌گذاری همزمان PostgreSQL با `select_for_update()`، و عدم افشای JWT خام در JSON یا `localStorage`) با بررسی مستقیم کد و شواهد خام تأیید شدند. با این حال، دو نقص قابل اصلاح در پیاده‌سازی و یک شکاف در پوشش E2E/UX شناسایی شد.

---

## ۲. جدول خلاصه یافته‌ها

| شناسه | عنوان | شدت | وضعیت | فایل و خط |
| --- | --- | --- | --- | --- |
| `FIND-AUDIT-01` | عدم چرخش (Rotate) توکن CSRF پس از Login و Register | **Medium** | `FAIL` | `AbrEnergy/apps/users/api/v1/views/auth.py:172, 189` |
| `FIND-AUDIT-02` | عدم اجرای `AUTH_PASSWORD_VALIDATORS` در `ChangePasswordSerializer` و `RegisterSerializer` | **Medium** | `FAIL` | `AbrEnergy/apps/users/api/v1/serializers/auth.py:16-36` |
| `FIND-AUDIT-03` | Stub بودن Password Reset در Backend هم‌زمان با نمایش فرم و پیام موفقیت در Frontend | **Low** | `NOT IMPLEMENTED` | `AbrEnergy/apps/users/api/v1/views/auth.py:458-470`; `forgot-password/page.tsx:32-34` |
| `FIND-AUDIT-04` | شکاف‌های پوشش Playwright E2E (عدم تست ایزوله‌بودن کاربر B، دور زدن `authApi.changePassword` با `fetch`، زمان‌بندی اسکرین‌شات Login) | **Low** | `FAIL` | `abr-energy-frontend/e2e/phase-18-4-2-2-2-security-e2e.spec.ts:89-90, 121-135` |

---

## ۳. وضعیت بخش‌های ممیزی

1. **CSRF و تغییر وضعیت احراز هویت** (`csrf-and-session-fixation-audit.md`):
   - رد Login/Register بدون CSRF یا با CSRF نامعتبر (403) و عدم صدور Cookie/کاربر: `PASS`
   - دریافت CSRF با Access Token منقضی/باطل‌شده (`@authentication_classes([])` در `csrf_token_view`): `PASS`
   - چرخش CSRF Token پس از Login/Register: **`FAIL`** (`get_token(request)` به جای `rotate_token(request)`)
2. **Session Fixation و Anonymous Session** (`csrf-and-session-fixation-audit.md`):
   - ابطال سرور-ساید `AnonymousSession`، پاک‌کردن Cookie، `session.flush()`، عدم ادغام سوابق ناشناس، و مسدودشدن دسترسی به History / Energy Card / Gamification: `PASS`
3. **Token Version و ابطال توکن‌ها** (`token-version-and-revocation-audit.md`):
   - پوشش تمام مسیرهای صدور توکن (`CustomTokenObtainPairView`, `RegisterView`, `CookieTokenRefreshView`) و اجبار `CookieJWTAuthentication` در کل API: `PASS`
4. **Password Change و همزمانی** (`password-change-concurrency-audit.md`):
   - تراکنش اتمیک، `select_for_update()` روی PostgreSQL (`abrenv_test`)، پاک‌سازی Cookieها و `clearAuth()` در Frontend، عدم اثر روی کاربر B: `PASS`
   - اعتبارسنجی رمز جدید با `AUTH_PASSWORD_VALIDATORS`: **`FAIL`** (فقط `min_length=8` بررسی می‌شود)
5. **Password Reset** (`password-reset-audit.md`):
   - وضعیت Backend: `NOT IMPLEMENTED` (صریحاً Stub است و هیچ رمز یا `token_version` را تغییر نمی‌دهد؛ اما مسیر `/forgot-password` در Frontend فعال است).
6. **ممیزی Playwright** (`playwright-evidence-audit.md`):
   - ۱۱ مورد از ۱۲ سناریوی مرورگر با شواهد خام و Browser Context (`httpOnly=true`) تأیید شدند؛ سناریوی ۱۲ (کاربر B) در Playwright پوشش داده نشده و `e2e-login-dashboard.png` پیش از اتمام ریدایرکت ثبت شده است.
7. **Migration و سازگاری** (`migration-compatibility-audit.md`):
   - `0003_user_token_version.py` با `default=1` برای دیتابیس خالی و موجود PostgreSQL امن است: `PASS`
8. **Regression و شواهد خام** (`regression-and-test-evidence.md`):
   - Targeted Backend: `21 passed` (`EXIT_CODE=0`)
   - Full Backend Pytest: `521 passed` (`EXIT_CODE=0`)
   - Frontend Vitest: `117 files / 839 passed` (`EXIT_CODE=0`)
   - `tsc --noEmit`: `EXIT_CODE=0` | `eslint`: `0 errors, 53 warnings` (`EXIT_CODE=0`) | `next build`: `EXIT_CODE=0` | Playwright: `1 passed` (`EXIT_CODE=0`)

---

## ۴. اقدام بعدی

بر اساس قوانین ممیزی، هیچ کدی تغییر داده نشد. برای رفع `FIND-AUDIT-01` و `FIND-AUDIT-02` (و در صورت صلاحدید `FIND-AUDIT-03` و `FIND-AUDIT-04`)، منتظر تأیید مالک پروژه هستیم.
