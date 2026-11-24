# ممیزی جامع و مستقل یکپارچگی گیت و مخزن (Git & Repository Integrity Audit)

**پروژه:** ابرانرژی (AbrEnergy)  
**فاز:** 12.35.3 — بازرسی نهایی گیت انتشار (Final Release Gate Audit)  
**تاریخ ارزیابی:** ۲۱ آبان ۱۴۰۵ (11 نوامبر 2026)  
**حوزه بازرسی:** ساختار شاخه‌ها، کامیت HEAD، مغایرت‌های شاخه‌های اصلی (`main` در برابر `master`)، فایل‌های ردگیری‌شده و رهاشده، و احراز حضور تغییرات فازهای 12.35.1 و 12.35.2  
**نتیجه ارزیابی:** **PASS WITH CLARIFICATION (تایید با تصحیح نام شاخه)**

---

## ۱. تعیین و بررسی وضعیت قطعی شاخه‌ها (Active Branch & Branch Hierarchy)

در گزارش‌های پیشین فازهای 12.35.1 و 12.35.2، ادعا شده بود که شاخه کاری فعلی `main` است. بازرسی عینی با دستورات استاندارد گیت عدم صحت این ادعا را اثبات کرد:

```bash
$ git branch -a
  backup/phase-12.29-local
* master
  remotes/origin/HEAD -> origin/master
  remotes/origin/master
```

### یافته‌های کلیدی:
1. **شاخه فعال واقعی:** شاخه فعال منحصراً **`master`** است.
2. **بررسی ریموت گیت (`origin`):**
   ```bash
   $ git ls-remote --heads origin
   161bec01a7759a7913d2c3c61c2e27a656166bbf    refs/heads/master
   ```
   بر روی سرور ریموت (`git@github.com:mobinnet3000/AbrEnergy.git`) هیچ شاخه‌ای به نام `main` وجود ندارد و تنها شاخه `refs/heads/master` مستقر است.
3. **ریشه مغایرت گزارش قبلی:** در گزارش فاز 12.35.2 عنوان شاخه به صورت فرضی یا بر اساس پیش‌فرض‌های ابزارهای مدرن گیت `main` درج شده بود، در حالی که مخزن از آغاز بر روی شاخه `master` راه‌اندازی شده و تمامی هماهنگی‌های ریموت بر روی `origin/master` قرار دارد.

---

## ۲. وضعیت کامیت HEAD و تاریخچه اخیر (HEAD Commit & Recent Git History)

- **شناسه کامل کامیت HEAD:** `161bec01a7759a7913d2c3c61c2e27a656166bbf`
- **وضعیت تطابق با ریموت:** شاخه محلی کاملاً به‌روز است (`Your branch is up to date with 'origin/master'`).
- **۵ کامیت اخیر ثبت‌شده در تاریخچه مخزن:**
  1. `161bec0` - `chore(branding): finalize brand favicon icons and remove next placeholders`
  2. `5cc1ec3` - `feat(phase-12.29): complete platform improvements, UI/UX, brand identity, CMS, security, SEO/GEO & multilingual readiness`
  3. `15a2fb0` - `12`
  4. `342d1da` - `HomePagePhase7Done`
  5. `905b502` - `fix(i18n): translate ALL remaining hardcoded English strings to Persian/Arabic/English translation keys`

---

## ۳. ممیزی تغییرات ردگیری‌شده (Tracked Modifications Inventory)

در درخت کاری (Working Tree) تعداد ۳۲ فایل ردگیری‌شده با تغییرات ذخیره‌شده از فازهای اخیر وجود دارند. این تغییرات بر اساس اصل ایمنی مطلق (Absolute Safety Rules) کاملاً دست‌نخورده حفظ شده‌اند:

### دسته‌بندی فایل‌های تغییریافته:
1. **سریالایزرهای بک‌اند جنگو:**
   - [article.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/articles/api/v1/serializers/article.py): اعتبارسنجی تگ‌ها و فیلدهای مقالات
   - [contact.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/contacts/api/v1/serializers/contact.py): بهینه‌سازی فرم‌های تماس
   - [products.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/products/api/v1/serializers/products.py): هندلینگ ایمن دسته‌بندی و ویژگی‌ها
   - [project.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/projects/api/v1/serializers/project.py): پشتیبانی از ترجمه‌ها
   - [service.py](file:///e:/Ilia%20Jamali/prog/abar/AbrEnergy/AbrEnergy/apps/services/api/v1/serializers/service.py): پشتیبانی از ترجمه‌ها
2. **رابط کاربری و کامپوننت‌های فرانت‌اند:**
   - مدیریت تم، لایه‌بندی و دسترسی‌ها در `src/app/[locale]/admin/layout.tsx` و `src/app/[locale]/dashboard/layout.tsx`
   - تصحیح تداخل لایه‌های Overlays/Select/Dialog در `src/components/ui/select.tsx`، `dialog.tsx`، `dropdown-menu.tsx` و `tooltip.tsx`
   - به‌روزرسانی استور احراز هویت Zustand در `src/stores/auth-store.ts` با پشتیبانی کامل از ذخیره‌سازی توکن، رفرش و رول‌های ۹ گانه
   - لیبل‌های چندزبانه در `src/lib/enum-labels.ts` و متادیتا در `src/lib/site-metadata.ts`
3. **دارایی‌های برند و آیکون‌ها:**
   - فاویکون و اپل‌آیکون‌های استاندارد در `public/` و `src/app/`
4. **مستندات و اسکریپت‌ها:**
   - دفترچه راهنمای عملیات و اسکریپت تولید docx

---

## ۴. ممیزی فایل‌های رهاشده و ایجادشده در فازهای اخیر (Untracked Files)

بررسی فایل‌های Untracked نشان می‌دهد تمام فایل‌های کلیدی فازهای ۱۲.۳۰ الی ۱۲.۳۵.۲ در مخزن حضور دارند:

1. **مایگریشن تغییر نقش‌های کاربری:**
   - `AbrEnergy/apps/users/migrations/0002_alter_user_role.py` (اعمال شده در دیتابیس؛ بدون اعمال مجدد دستوری)
2. **سوئیت آزمون‌های جامع امنیت و کارکرد بک‌اند:**
   - `AbrEnergy/apps/users/tests/test_phase12_35_functional_security_audit.py`
3. **سوئیت آزمون‌های سرتاسری مرورگر (Playwright E2E):**
   - `abr-energy-frontend/e2e/phase-12.35-admin-e2e.spec.ts`
   - `abr-energy-frontend/e2e/phase-12.35.2-real-crud.spec.ts`
   - `abr-energy-frontend/e2e/phase-12.35.3-browser-crud.spec.ts`
   - فایل‌های کمکی `auth-token.ts` و `test-helpers.ts`
4. **اسکریپت‌های ممیزی مستقل امنیتی:**
   - `scripts/inspect_db_isolation.py`
   - `scripts/audit_idor_scenarios.py`
   - `scripts/audit_xss_payloads.py`
   - `scripts/audit_file_upload_security.py`
   - `scripts/generate_api_role_inventory.py`
   - `scripts/generate_role_matrix.py`
5. **شواهد و گزارش‌های مستند فازها:**
   - دایرکتوری‌های `docs/reports/phase-12.30/` تا `phase-12.35.2/` و اسکرین‌شات‌های تصویری متناظر.

---

## ۵. نتیجه ممیزی یکپارچگی گیت

| شاخص ممیزی | وضعیت ثبت شده | ارزیابی عینی | نتیجه |
|---|---|---|:---:|
| نام شاخه فعال | در گزارش قبلی `main` درج شده بود | شاخه فعال واقعی `master` است | **تصحیح شد** |
| ارتباط با ریموت | ریموت `origin/master` تنظیم است | `git fetch/ls-remote` اتصال امن را تایید می‌کند | **PASS** |
| عدم نشت یا دستکاری ناخواسته | هیچ تغییر مخربی ایجاد نشده | دستورات reset یا clean اجرا نشد | **PASS** |
| حضور کدهای فازهای 12.35.1 و 12.35.2 | فایل‌ها در درخت کاری حضور دارند | بازرسی فایل‌ها صحت حضور را اثبات کرد | **PASS** |
