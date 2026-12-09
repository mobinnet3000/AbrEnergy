# وضعیت Backlog و محدوده انتشار (Post-v1 Backlog Reconciliation) — Phase 27

**تاریخ:** 2026-12-09 | **شاخه:** `master` | **Commit:** `9a67c67`

| شناسه | شرح مورد | دسته‌بندی نهایی فاز ۲۷ | شواهد و دلیل طبقه‌بندی |
|---|---|---|---|
| **`RG-01..RG-05` / فرمول‌ها و زون‌ها** | فرمول‌های مهندسی، مرزهای PSH (`5.5`, `6.0`, `6.5`)، رنگ‌ها، کاتالوگ و ماشین‌حساب | **`VERIFIED COMPLETE`** | تاییدشده در `services.py`، `psh_zones.py`، `psh-zones.ts`، ۶۶۰ تست `pytest`، ۸۸۵ تست `vitest` و E2E |
| **`HYG-01`** | ایزوله‌سازی `MEDIA_ROOT` تست برای توقف تولید ۱۳۵ فایل در `AbrEnergy/media/` | **`VERIFIED COMPLETE`** | اصلاح‌شده در `test.py` و `conftest.py`؛ پس از `pytest` فاز ۲۷ دقیقاً **۰ فایل** اضافه شد |
| **`UX-02`** | مخفی‌سازی دکمه‌های نوشتاری `/admin/seo` برای نقش `analyst` | **`VERIFIED COMPLETE`** | اصلاح‌شده در `admin-permissions.ts` و `seo/page.tsx`؛ تاییدشده در `vitest` و E2E (`06-admin-seo-analyst-readonly.png`) |
| **`UX-04`** | جداسازی و سلامت آرشیو مستندات قدیمی (`phase-12.36`) | **`VERIFIED COMPLETE`** | ۸۶ فایل + `README.md` در `docs/archive/legacy/phase-12.36/` |
| **`INF-01`**, **`INF-03`**, **`INF-04`** | راه‌اندازی، تطابق نسخه در Linux، رندر بصری PDF روی Linux، PostgreSQL/Redis/Nginx/HTTPS/Backup روی VPS واقعی | **`ACCEPTED V1 LIMITATION`** *(نیازمند اجرای مالک روی VPS)* | تمام بررسی‌های ممکن روی Windows و E2E ایزوله انجام شد؛ استقرار واقعی بر عهده مالک است (`vps-owner-handoff.md`) |
| **`INF-02`** | نبود `Dockerfile` برای Frontend | **`POST-V1`** | استقرار مستقیم با Node/systemd/Nginx بدون اجبار Docker است |
| **`FUNC-01`** | بازیابی رمز عبور ایمیلی (`POST /api/v1/auth/password-reset/` -> `501`) | **`POST-V1`** *(تصمیم مصوب مالک)* | بدون SMTP/OTP؛ صفحه `/forgot-password` کاربر را به پشتیبانی ارجاع می‌دهد |
| **`UX-01`** | متن‌های فارسی Hardcoded در `/admin/seo` | **`POST-V1`** | در تاییدیه مالک به Post-v1 منتقل شده است |
| **`UX-03`** | دکمه‌های UI برای حذف حساب و حذف رکورد تاریخچه | **`POST-V1`** | اندپوینت‌های Backend فعالند؛ UI در Post-v1 اضافه می‌شود |
| **`ACC-01`..`ACC-06`** | `UNAVAILABLE` بودن `failed_calculations`/`completion_rate` در `/admin/analytics`، سقف ۱۲ پنل ایزومتریک، قالب `en-US` دونات، غیرفعال‌بودن `attributes`، نام لاتین زون‌ها در عربی، و `UNAVAILABLE` بودن معادل بلوط زاگرس بدون منبع علمی `VERIFIED` | **`ACCEPTED V1 LIMITATION`** | مطابق تصمیمات قبلی مالک حفظ و در کد تایید شدند |
| **`ENH-01`..`ENH-04`** | فیلتر/صفحه‌بندی `activity-log`، OAuth واقعی GSC/GA4، UI `maintenance_mode`، به‌روزرسانی `role-matrix-en.md` | **`POST-V1`** | بهبودهای غیرمسدودکننده پس از v1 |

- **موارد `RELEASE BLOCKER` در کد:** **۰ مورد**.
