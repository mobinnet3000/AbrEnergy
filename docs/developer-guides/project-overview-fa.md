# نمای کلی پروژه ابر انرژی (Project Overview)

## ۱. معرفی پروژه
**ابر انرژی (AbarEnergy)** یک پلتفرم جامع مهندسی و محتوایی برای طراحی سیستم‌های برق خورشیدی مستقل از شبکه (Off-Grid)، مدیریت کاتالوگ محصولات و خدمات، پشتیبانی مشتریان و تحلیل داده‌های محاسبه‌گر (BI Analytics) است.

---

## ۲. ساختار مخزن (Repository Layout)
مخزن در شاخه `master` شامل دو برنامه اصلی و مجموعه مستندات است:
- `AbrEnergy/` — بک‌اند **Django + Django REST Framework** (۱۲ اپلیکیشن در `AbrEnergy/apps/`)
- `abr-energy-frontend/` — فرانت‌اند **Next.js 15 App Router** (React 19, TypeScript, Tailwind CSS v4)
- `docs/` — مستندات کاربری، مدیریتی، فنی، مراجع و گزارش‌های فازها

---

## ۳. پشته فناوری تاییدشده (Tech Stack)
- **Backend:** Python 3.12 (در Dockerfile) / Django + DRF، PostgreSQL 16، Redis 7، Celery + Celery Beat، Gunicorn، ReportLab، Pillow، `arabic-reshaper`، `python-bidi`، `jdatetime`، `openpyxl`، `bleach`.
- **Frontend:** Next.js `^15.5.21`، React `19.2.4`، TypeScript `5.6`، Tailwind CSS `^4`، `@tanstack/react-query`، `zustand`، `axios`، `react-hook-form`، `zod`، `recharts`، `framer-motion`، `@tiptap/react`، `three` / `@react-three/fiber` (در سایر بخش‌ها؛ ماشین‌حساب از SVG دو‌بعدی استفاده می‌کند).
- **تست و کیفیت:** `pytest` (بک‌اند)، `vitest` + `@testing-library/react` (واحد/یکپارچه فرانت‌اند)، `playwright` (E2E)، `eslint` و `tsc --noEmit`.

---

## ۴. پیوندهای سریع توسعه‌دهندگان
- [معماری سامانه](architecture-fa.md)
- [توسعه Backend](backend-development-fa.md)
- [توسعه Frontend](frontend-development-fa.md)
- [مرجع API](api-reference-fa.md)
- [استقرار و بازگشت (Deployment & Rollback)](deployment-and-rollback-fa.md)

---

## مستندات مرتبط
- [مرکز جامع مستندات سامانه ابر انرژی](../README.fa.md)
- [مرجع مسیرهای رابط کاربری (`Routes`)](../reference/routes-reference-fa.md)
- [مرجع محدودیت‌های شناخته‌شده و موارد معوق](../reference/known-limitations-and-deferred-items-fa.md)
