# ممیزی مایگریشن‌ها و آمادگی Production — فاز ۱۸.۲ (Migration Audit)

این سند وضعیت مایگریشن‌های مرتبط با فازهای ۱۸ و ۱۸.۱ را بدون هیچ‌گونه تغییر در دیتابیس اصلی بررسی می‌کند.

---

## ۱. فهرست و ترتیب مایگریشن‌های `calculator`

بررسی خروجی `python manage.py showmigrations calculator`:
- `0001_initial` تا `0006_solarpanel` (فازهای پیشین — `[X]` اعمال‌شده)
- `0007_achievement_energycard_energycardsharetoken_and_more` (`[X]` اعمال‌شده) — ایجاد جداول `Achievement`, `EnergyCard`, `EnergyCardShareToken`, `UserAchievement`, `UserProgress` به همراه ایندکس‌ها و `UniqueConstraint`ها.
- `0008_energycardsharetoken_token_hash` (`[X]` اعمال‌شده) — وابسته به `0007`:
  1. `AddField`: افزودن `token_hash = CharField(max_length=64, null=True)` به `EnergyCardShareToken`.
  2. `RunPython`: اجرای `hash_existing_tokens_and_update_achievement` (هش کردن `token` به SHA-256 و به‌روزرسانی عنوان دستاورد `energy_card_shared` به «انتشار کارت عمومی»).
  3. `RemoveField`: حذف ستون خام `token` از `EnergyCardShareToken`.
  4. `AlterField`: تغییر `token_hash` به `CharField(db_index=True, max_length=64, unique=True)`.

---

## ۲. نتیجه آزمایش ایزوله (Temporary SQLite DB)

برای بررسی رفتار واقعی `0007` و `0008` بدون لمس دیتابیس اصلی، آزمایش روی یک دیتابیس موقت SQLite در مسیر `%TEMP%\abarenergy_mig_audit.sqlite3` انجام شد (`evidence/migration-isolated-check.log`):

1. **دیتابیس تازه (`0001 -> 0007 -> 0008`)**: تمام مایگریشن‌ها بدون خطا اعمال شدند.
2. **دیتابیس دارای داده قبلی (`0007` با توکن خام -> `0008`)**:
   - یک رکورد نمونه با مقدار خام در جدول `calculator_energycardsharetoken` درج شد (`cols_0007`: `['id', 'token', 'is_active', 'revoked_at', 'last_accessed_at', 'created_at', 'card_id']`).
   - پس از اجرای `0008`: ستون `token` حذف شد (`cols_0008`: `['id', 'is_active', 'revoked_at', 'last_accessed_at', 'created_at', 'card_id', 'token_hash']`) و `hash_match: True` تأیید کرد که `token_hash` دقیقاً برابر با SHA-256 مقدار قبلی است.
3. **آزمایش بازگشت (`0008 -> 0007`)**:
   - دستور `migrate calculator 0007` از نظر فنی بدون خطا اجرا شد (`rollback_0008_to_0007: succeeded`).
   - **ریسک بحرانی Rollback (`MIG-01` | سطح: `High` | وضعیت: `Technical Gap`)**:
     - به دلیل استفاده از `migrations.RunPython(..., migrations.RunPython.noop)` و `RemoveField(name="token")`، **تبدیل توکن خام به هش یک‌طرفه و برگشت‌ناپذیر است**.
     - در صورت Rollback به `0007`، ستون `token` با `default=generate_share_token` بازسازی می‌شود که **توکن‌های تصادفی جدید می‌سازد و لینک‌های عمومی قبلی را بازنمی‌گرداند**.
     - همچنین در `0008`، برای یک رکورد با `token=""` مشکلی نیست، اما اگر بیش از یک رکورد با مقدار خالی یا تکراری در `token` وجود داشته باشد، مرحله `AlterField(unique=True)` روی `token_hash` با خطا متوقف می‌شود (در حال حاضر `0007` روی `token` قید `unique=True` داشته است که این ریسک را کاهش می‌دهد).

---

## ۳. وضعیت Development در برابر Production و ریسک‌های استقرار

- **شواهد محیط Development (`Verified`)**:
  - تغییرات کد فازهای ۱۵ تا ۱۸.۱ هنوز Commit نشده‌اند (`git status` دارای ۳۴ فایل Modified و ده‌ها فایل Untracked است).
  - در دیتابیس محلی، مایگریشن‌های `0001` تا `0008` اعمال شده‌اند.
- **وضعیت محیط Production (`Not Verified`)**:
  - به محیط سرور Production دسترسی مستقیم وجود ندارد؛ بنابراین وضعیت واقعی جدول `django_migrations` و داده‌های Production در این ممیزی قابل مشاهده نیست.
  - **توصیه حیاتی پیش از استقرار Production (`MIG-02` | سطح: `High`)**:
    1. تهیه بکاپ کامل دیتابیس Production پیش از اجرای `0007` و `0008`.
    2. اطلاع‌رسانی به مالکان کارت‌های منتشرشده قبلی (در صورت وجود رکورد در `0007`) که پس از `0008` امکان بازیابی لینک خام قدیمی از دیتابیس وجود نخواهد داشت.
    3. اجرای `migrate` در بازه نگهداری و بررسی سلامت `RedisCache` برای Rate Limiting در `production.py`.
