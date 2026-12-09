# گزارش ممیزی لینک‌های مستندات — Phase 24.2

**تاریخ:** 2026-12-08  
**محدوده بررسی:** تمام ۱۲ فایل Markdown ایجادشده در `docs/user-guides/roles/` و گزارش‌های `docs/reports/phase-24.2/`.

---

## ۱. روش بررسی
تمام لینک‌های نسبی Markdown با الگوی `[label](target)` در فایل‌های `docs/user-guides/roles/*.md` به‌صورت خودکار استخراج و وجود فایل مقصد روی دیسک بررسی شد.

## ۲. نتایج بررسی

| فایل مبدا | لینک‌های نسبی بررسی‌شده | وضعیت |
|---|---|---|
| `docs/user-guides/roles/README.fa.md` | هر ۱۰ راهنمای نقش، `role-access-summary-fa.md` و `../role-matrix-fa.md` | تمام لینک‌ها معتبر (`OK`) |
| `docs/user-guides/roles/role-access-summary-fa.md` | `README.fa.md`، `../role-matrix-fa.md` و هر ۱۰ راهنمای نقش | تمام لینک‌ها معتبر (`OK`) |
| `docs/user-guides/roles/super-admin-fa.md` | `role-access-summary-fa.md`، `../role-matrix-fa.md` | معتبر (`OK`) |
| `docs/user-guides/roles/website-admin-fa.md` | `role-access-summary-fa.md` | معتبر (`OK`) |
| سایر ۸ راهنمای نقش (`content-manager-fa.md` تا `anonymous-user-fa.md`) | بدون لینک شکسته | معتبر (`OK`) |

## ۳. جمع‌بندی
- تعداد لینک‌های شکسته یافت‌شده: **۰**
- تمام مسیرهای ارجاعی درون‌متنی اپلیکیشن (مانند `/[locale]/admin/analytics` و `/[locale]/calculator/results/[id]`) با ساختار واقعی App Router در `abr-energy-frontend/src/app/[locale]/` تطبیق داده شدند.
