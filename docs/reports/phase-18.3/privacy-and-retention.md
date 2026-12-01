# گزارش حریم خصوصی، حذف حساب و نگهداری داده‌ها — فاز ۱۸.۳ (Privacy & Data Retention)

## ۱. حذف امن حساب کاربری (`DELETE /api/v1/users/me/`)
- **Endpoint**: `ProfileView` در `AbrEnergy/apps/users/api/v1/views/auth.py` به `RetrieveUpdateDestroyAPIView` ارتقا یافت.
- **تأیید هویت مجدد**: برای کاربران دارای رمز عبور، ارسال `password` معتبر در بدنه `DELETE` الزامی است.
- **محافظت آخرین سوپرادمین**: `check_last_super_admin_violation(user, is_deletion=True)` از حذف آخرین ادمین فعال جلوگیری می‌کند.
- **پاک‌سازی و ناشناس‌سازی اتمیک (`AbrEnergy/apps/users/privacy.py`)**:
  1. **EnergyCard**: ابطال تمام `EnergyCardShareToken`های فعال (`is_active=False, revoked_at=now`) و پاک‌سازی PII (`user=None, session_id=None, display_name="", phone_number="", phone_verified=False, phone_consent=False, sharing_consent=False, is_public=False, revoked_consent_at=now`).
  2. **CalculationHistory**: گسستن پیوند مالکیت (`user=None, session_id=None`).
  3. **UserAchievement & UserProgress & Notification**: حذف خودکار از طریق `on_delete=CASCADE`.
  4. **ActivityLog (`PRIV-04`)**: ناشناس‌سازی `object_repr="[deleted-user]"`, `ip_address=None`, `user_agent=""`, و جایگزینی کلیدهای PII (`email`, `full_name`, `phone_number`) با `"[redacted]"` در `changes`. همچنین در `auth.py` ثبت لاگ‌های جدید از درج ایمیل/نام خام کاربر خودداری می‌کند.
  5. **کوکی‌های احراز هویت**: پاک‌سازی `abarenergy_access_token` و `abarenergy_refresh_token` در پاسخ.

## ۲. سیاست نگهداری داده (Data Retention Policy)

> **اصل حاکم:** هیچ مدت نگهداری تأییدنشده‌ای به‌صورت خودکار فعال نشده است. ساختار Cleanup آماده است و صرفاً با پیکربندی صریح یا اجرای دستی فعال می‌شود.

| نوع داده | هدف نگهداری | مدت پیشنهادی (نیازمند تأیید مالک محصول) | روش حذف / پاک‌سازی | رفتار پس از حذف حساب |
|---|---|---|---|---|
| `EnergyCard` (کارت‌های ناشناس) | نمایش و دانلود کارت کاربر ناشناس | نامشخص (نیازمند تأیید مالک محصول) | `cleanup_expired_data --anon-session-days N --apply` | کارت‌های کاربر احرازشده ناشناس و توکن‌ها باطل می‌شوند |
| `Phone Number` (تأییدنشده روی `EnergyCard`) | پیگیری مشاوره در صورت رضایت صریح | نامشخص (نیازمند تأیید مالک محصول) | `cleanup_expired_data --unverified-phone-days N --apply` | بلافاصله به `""` پاک می‌شود |
| `CalculationHistory` | تاریخچه مهندسی کاربر | نامشخص (نیازمند تأیید مالک محصول) | گسستن از کاربر یا حذف رکوردهای ناشناس منقضی | `user=None, session_id=None` |
| `ActivityLog` | ممیزی امنیتی و عملیاتی | نامشخص (نیازمند تأیید مالک محصول) | `cleanup_expired_data --activity-log-days N --apply` | ردیف حفظ و PII آن `[redacted]` می‌شود |
| `Anonymous Session` (`UserProgress` / `UserAchievement`) | گیمیفیکیشن نشست ناشناس | نامشخص (نیازمند تأیید مالک محصول) | `cleanup_expired_data --anon-session-days N --apply` | با حذف کاربر احرازشده `CASCADE` حذف می‌شود |
| `EnergyCardShareToken` (باطل‌شده) | جلوگیری از استفاده مجدد و ممیزی | نامشخص (نیازمند تأیید مالک محصول) | `cleanup_expired_data --revoked-token-days N --apply` | فوراً باطل می‌شود |
| `Consent Records` (`*_consent_at`, `consent_version`, `revoked_consent_at`) | اثبات رضایت صریح و لغو آن | مطابق الزام قانونی | حفظ تاریخچه لغو بدون نگهداری شماره تماس پس از حذف | با حذف حساب، رضایت‌ها غیرفعال و زمان لغو ثبت می‌شود |

## ۳. کارت انرژی خصوصی بدون شماره موبایل و تفکیک رضایت‌ها (`PRIV-03`, `PRIV-05`)
- **دانلود PNG خصوصی بدون شماره تماس**: `EnergyCardDownloadSerializer` و `download_energy_card_png` و `EnergyCardModal.tsx` دیگر `phone_number` یا `phone_consent` را برای دانلود PNG خصوصی الزامی نمی‌کنند.
- **عدم نمایش Verified جعلی**: `phone_verified=False` در تمام مسیرها حفظ شده است.
- **نسخه‌بندی و لغو مستقل رضایت**: فیلدهای `consent_version` و `revoked_consent_at` به `EnergyCard` اضافه شدند؛ `revoke_energy_card` وضعیت `is_public=False`, `sharing_consent=False`, `revoked_consent_at=now` را ثبت کرده و `phone_consent` را دست‌نخورده نگه می‌دارد.
