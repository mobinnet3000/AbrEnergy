# ممیزی حریم خصوصی و اطلاعات شخصی — فاز ۱۸.۲ (Privacy, Consent, Retention & Account Deletion Audit)

این سند وضعیت واقعی حریم خصوصی، رضایت کاربر، نگهداری داده، حذف حساب و خروجی PNG در پروژه **AbarEnergy** را مستند می‌کند.

---

## ۱. شماره موبایل، ایمیل و وضعیت تایید (`phone_verified`)

- **عدم تایید واقعی شماره موبایل (`Verified`)**: هیچ سرویس‌دهنده پیامکی یا جریان OTP در پروژه پیاده‌سازی نشده است (ر.ک. `engineering-decisions.md`).
- **مدیریت `phone_verified=False` (`Verified`)**:
  - در مدل `EnergyCard` (`AbrEnergy/apps/calculator/models.py`، خط ۴۴۴) مقدار پیش‌فرض `False` است.
  - در `publish_energy_card` (`energy_card.py`، خط ۱۹۰) و `download_energy_card_png` (خط ۳۳۸) به صراحت `card.phone_verified = False` ست می‌شود.
  - در `EnergyCardAdmin` (`AbrEnergy/apps/calculator/admin.py`، خط ۱۲۲) `phone_verified` در `readonly_fields` قرار دارد.
  - در رابط کاربری (`EnergyCardModal.tsx` و ترجمه‌های `fa.json`) عدم تایید پیامکی اطلاع‌رسانی شده است.
- **عدم افشا در API عمومی و ActivityLog (`Verified`)**:
  - `PublicEnergyCardSerializer` (`serializers/energy_card.py`، خطوط ۱۱۲–۱۴۳) شامل `phone_number`, `email`, `user`, `session_id`, `id`, `calculation` و `appliances` نیست.
  - `EnergyCardOwnerSerializer` (خطوط ۶۶–۱۰۳) فقط `phone_collected: bool` و `phone_verified: bool` را برمی‌گرداند و شماره خام را بازنمی‌گرداند.
  - `log_activity` در `energy_card.py` (خطوط ۲۲۰، ۲۶۱، ۳۰۴) شماره موبایل را در `ActivityLog` ثبت نمی‌کند.
- **نکته درباره `ActivityLog` در ماژول کاربران (`Technical Gap` — شناسه `PRIV-04`)**: در `AbrEnergy/apps/users/api/v1/views/auth.py` (خطوط ۱۵۸–۱۵۹، ۱۹۱، ۲۰۷) هنگام ایجاد، ویرایش یا حذف `User` توسط ادمین، فیلدهای `object_repr` و `changes` در `ActivityLog` می‌توانند شامل `email` و `full_name` کاربر باشند که پس از حذف کاربر نیز با `user=SET_NULL` باقی می‌مانند.

---

## ۲. رضایت کاربر (Consent)

- **تفکیک رضایت‌ها (`Verified`)**:
  - `phone_consent` + `phone_consent_at` و `sharing_consent` + `sharing_consent_at` به صورت جداگانه در `EnergyCard` (`models.py`، خطوط ۴۴۸–۴۵۱) ذخیره می‌شوند.
  - **اجرای سمت سرور (`Verified`)**: `EnergyCardPublishSerializer` (خطوط ۳۳–۴۱) هر دو رضایت را اجباری می‌کند و `EnergyCardDownloadSerializer` (خطوط ۵۳–۵۶) فقط `phone_consent=True` را اجباری می‌کند (در نتیجه دانلود PNG خصوصی بدون انتشار عمومی و بدون `sharing_consent` ممکن است).
  - ساخت کارت خصوصی (`POST /cards/`) بدون نیاز به شماره تماس و بدون `is_public=True` انجام می‌شود (`Verified`).
  - امکان لغو رضایت انتشار عمومی (`POST /cards/<id>/revoke/`) وجود دارد که `is_public=False` و توکن‌ها را باطل می‌کند (`Verified`).
- **نقص در ثبت نسخه/متن رضایت (`Technical Gap` — شناسه `PRIV-03` | سطح: `Low`)**: زمان (`*_consent_at`) و نوع (`phone_consent`, `sharing_consent`) ذخیره می‌شوند، اما **نسخه متن رضایت‌نامه (`consent_version`)** در مدل ذخیره نمی‌شود. همچنین در `revoke_energy_card` (خط ۲۵۱)، `is_public=False` می‌شود ولی `sharing_consent` به `False` برگردانده نمی‌شود و `revoked_consent_at` روی کارت ثبت نمی‌شود (هرچند `public_energy_card_detail` به `card__is_public=True` هم چک می‌کند و دسترسی عمومی بسته می‌شود).

---

## ۳. نگهداری داده (Data Retention)

بررسی وضعیت فعلی نگهداری داده‌ها در مدل‌های پروژه نشان می‌دهد **هیچ سیاست انقضا (TTL) یا پاک‌سازی خودکار (Scheduled Purge)** در کد یا Celery Beat برای داده‌های شخصی و نشست‌ها پیاده‌سازی نشده است (`Product Decision` — شناسه `PRIV-01` | سطح: `High`):

| نوع داده | مدل و محل | تاریخ انقضا / TTL | حذف خودکار | وضعیت پس از حذف `User` | نگهداری داده غیرضروری؟ |
|---|---|---|---|---|---|
| Energy Card (`phone_number` و مشخصات) | `EnergyCard` | ندارد | ندارد | **`on_delete=SET_NULL`** (شماره موبایل و کارت در DB باقی می‌ماند!) | بله (در نبود سیاست Retention) |
| Calculation History | `CalculationHistory` | ندارد | ندارد | `on_delete=SET_NULL` (باقی می‌ماند) | خیر (در صورت جداسازی از PII) |
| Share Token | `EnergyCardShareToken` | ندارد (`expires_at` ندارد) | ندارد | وابسته به `EnergyCard` (`CASCADE`) | توکن‌های باطل‌شده بدون Purge می‌مانند |
| Session Data (`session_id`) | `EnergyCard`, `CalculationHistory`, `UserProgress`, `UserAchievement` | ندارد | ندارد | رکوردهای ناشناس (`user=None`) برای همیشه می‌مانند | بله |
| Activity Log | `ActivityLog` | ندارد | ندارد | `on_delete=SET_NULL` (`object_repr` ممکن است ایمیل/نام داشته باشد) | در صورت ماندن ایمیل در `object_repr` |
| User Progress | `UserProgress` | ندارد | ندارد | `on_delete=CASCADE` (حذف می‌شود) | رکوردهای ناشناس بدون TTL |
| User Achievement | `UserAchievement` | ندارد | ندارد | `on_delete=CASCADE` (حذف می‌شود) | رکوردهای ناشناس بدون TTL |
| Phone & Email (`User`) | `User` (`apps/users/models.py`) | ندارد | ندارد | با حذف `User` حذف می‌شوند، مگر کپی در `EnergyCard` یا `ActivityLog` | نیاز به جریان حذف کامل |
| Backupهای دیتابیس | زیرساخت سرور | وابسته به سیاست زیرساخت (`Not Verified`) | نامشخص | داده‌های حذف‌شده تا چرخه انقضای بکاپ باقی می‌مانند | نیازمند سیاست بکاپ |

---

## ۴. حذف حساب کاربری و داده‌های وابسته (Account Deletion)

- **نبود Endpoint حذف خودکاربر (`Technical Gap` / `Product Decision` — شناسه `PRIV-02` | سطح: `High`)**:
  - `ProfileView` (`AbrEnergy/apps/users/api/v1/views/auth.py`، خط ۱۲۹) یک `RetrieveUpdateAPIView` است و متد `DELETE` ندارد. هیچ Endpointی برای حذف حساب توسط خود کاربر یا حذف شماره موبایل ثبت‌شده روی `EnergyCard` توسط مالک وجود ندارد (فقط سوپرادمین در `UserDetailView` می‌تواند `User` را حذف کند).
- **فهرست روابط ForeignKey به `users.User` در کل مخزن**:
  - `on_delete=CASCADE`: `UserAchievement.user`, `UserProgress.user`, `Notification.user`
  - `on_delete=SET_NULL`: `EnergyCard.user` (حاوی `phone_number`!), `CalculationHistory.user`, `ActivityLog.user` (حاوی `object_repr`!), `Article.author`, `ContactMessage.assigned_to`, `ProjectInquiry.assigned_to`, `GalleryItem.uploaded_by`, `MediaAsset.uploaded_by`, `Notification.created_by`.
  - داده‌های بدون FK به `User`: `ContactMessage` و `ProjectInquiry` (که ممکن است ایمیل یا شماره تماس کاربر را داشته باشند).

### طرح پیشنهادی برای حذف کامل / Anonymization (صرفاً پیشنهادی — اجرا نشده):
1. افزودن Endpoint احرازشده `DELETE /api/v1/users/me/` (با تایید رمز عبور یا احراز هویت مجدد) و `DELETE /api/v1/calculator/cards/<id>/` (برای مالک کارت).
2. هنگام حذف حساب کاربر در یک `transaction.atomic()`:
   - پاک‌سازی یا ناشناس‌سازی `EnergyCard`های مرتبط (`phone_number=""`, `phone_verified=False`, `display_name=""`, `is_public=False`, ابطال `EnergyCardShareToken`ها، و یا حذف کامل کارت).
   - گسستن یا ناشناس‌سازی `CalculationHistory` (`user=None, session_id=None`).
   - پاک‌سازی PII از `ActivityLog.object_repr` و `changes` برای لاگ‌های مرتبط با آن `User` (با حفظ ردیف لاگ بدون PII برای ممیزی امنیتی، در صورت تایید حقوقی).
   - ابطال توکن‌های JWT در حال استفاده (`Blacklist`).

---

## ۵. حریم خصوصی PNG (`PNG Privacy`)

- **عدم ذخیره فایل روی دیسک و نبود URL عمومی قابل حدس (`Verified`)**: `download_energy_card_png` (`energy_card.py`، خطوط ۳۴۹–۳۵۲) تصویر را در حافظه (`io.BytesIO`) تولید کرده و مستقیم با `HttpResponse(png_bytes, content_type="image/png")` برمی‌گرداند. هیچ فایلی در `MEDIA_ROOT` ذخیره نمی‌شود.
- **عدم وجود Metadata یا اطلاعات حساس در تصویر (`Verified`)**: `render_energy_card_png` (`AbrEnergy/apps/calculator/card_image.py`) یک تصویر جدید با `Image.new("RGB", ...)` ساخته و فقط فیلدهای مهندسی عمومی و نام نمایشی (و در صورت ارسال `share_token` فعال، مسیر `/energy-card/<token>`) را رسم می‌کند؛ `phone_number`، `email`، `id` و `session_id` هرگز رندر نمی‌شوند.
- **الزام شماره موبایل برای دانلود PNG خصوصی (`Verified` از نظر اجرا / `Product Decision`)**: ارسال `phone_number` و `phone_consent=True` در `EnergyCardDownloadSerializer` (`serializers/energy_card.py`، خطوط ۴۴–۵۶) در Backend اجباری شده است، اگرچه از نظر فنی `render_energy_card_png` به شماره موبایل نیازی ندارد (این محدودیت یک گیت تجاری جذب سرنخ / Lead Capture است و نیازمند تایید نهایی کارفرماست).

---

## ۶. فهرست خلاصه یافته‌های حریم خصوصی

| شناسه | عنوان | اهمیت | وضعیت | محل دقیق |
|---|---|---|---|---|
| `PRIV-01` | نبود سیاست و مکانیزم خودکار Data Retention / TTL برای شماره تماس و داده‌های نشست | High | Product Decision | `EnergyCard`, `CalculationHistory`, `UserProgress` |
| `PRIV-02` | نبود Endpoint حذف خودکاربر حساب (`DELETE /users/me/`) و ماندن `EnergyCard.phone_number` با `SET_NULL` پس از حذف کاربر | High | Technical Gap / Product Decision | `AbrEnergy/apps/users/api/v1/views/auth.py:129`, `models.py:410` |
| `PRIV-03` | ذخیره نشدن `consent_version` و باقی ماندن `sharing_consent=True` پس از `revoke` | Low | Technical Gap | `AbrEnergy/apps/calculator/models.py:448-451`, `energy_card.py:251` |
| `PRIV-04` | ثبت `email` و `full_name` در `ActivityLog.object_repr` / `changes` که پس از حذف `User` باقی می‌مانند | Medium | Technical Gap | `AbrEnergy/apps/users/api/v1/views/auth.py:158-159,191,207` |
| `PRIV-05` | اجباری بودن شماره موبایل برای دانلود PNG خصوصی به عنوان گیت تجاری | Medium | Product Decision | `AbrEnergy/apps/calculator/api/v1/serializers/energy_card.py:44-56` |
