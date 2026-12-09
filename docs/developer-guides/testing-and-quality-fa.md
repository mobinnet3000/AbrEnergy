# راهنمای تست و تضمین کیفیت (Testing & Quality)

## ۱. تست‌های Backend (`pytest`)
تنظیمات در `AbrEnergy/pytest.ini` (`DJANGO_SETTINGS_MODULE = config.settings.test`, `testpaths = apps/`, `addopts = --reuse-db --nomigrations -v`).
پیش‌نیاز: اجرای سرویس PostgreSQL محلی (یا تنظیم متغیرهای `TEST_DB_NAME`, `DB_USER`, `DB_PASSWORD`).

```powershell
# در مسیر AbrEnergy/
python manage.py check
python manage.py makemigrations --check --dry-run
python -m pytest -q
```
*آخرین وضعیت تاییدشده در فاز ۲۳.۵ (محیط Windows): `660 passed, 1 warning`.*

---

## ۲. تست‌های واحد، نوع و Lint فرانت‌اند (`Vitest`, `TypeScript`, `ESLint`)
تنظیمات در `abr-energy-frontend/vitest.config.ts` (`environment: 'jsdom'`, `include: ['src/**/*.test.{ts,tsx}']`).

```powershell
# در مسیر abr-energy-frontend/
npx tsc --noEmit
npm run lint
npm test -- --run --maxWorkers=2
npm run build
```
*آخرین وضعیت تاییدشده در فاز ۲۳.۵ (محیط Windows): `tsc` با ۰ خطا، `lint` با ۰ خطا (`54` هشدار)، `vitest` با `126 files / 883 tests passed` و `next build` موفق.*

---

## ۳. تست‌های End-to-End (`Playwright`)
تنظیمات در `abr-energy-frontend/playwright.config.ts` (`testDir: './e2e'`, ۵ پروفایل اندازه صفحه شامل `desktop` 1440×900 تا `small-mobile` 360×800، و اجرای خودکار یا استفاده مجدد از `npx next start -p ${PORT}`).
پیش‌نیاز: اجرای هم‌زمان سرور Backend روی پورت `8000` و بیلد Frontend.

```powershell
# در مسیر abr-energy-frontend/
npx playwright test
```

---

## ۴. هشدار مهم
موفقیت تست‌های محلی Windows **به معنای آمادگی کامل Production نیست**. تست ساخت کانتینر Linux، رندر PDF در Linux و استقرار Production همچنان `NOT VERIFIED` هستند.

---

## مستندات مرتبط
- [مرجع قواعد تجاری و مهندسی](../reference/business-rules-reference-fa.md)
- [مرجع محدودیت‌های شناخته‌شده و موارد معوق](../reference/known-limitations-and-deferred-items-fa.md)
- [گزارش نهایی Release Gate (فاز ۲۳.۵)](../reports/phase-23.5/release-gate.md)
