'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Home, Calculator, Package, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/i18n';
import { DEFAULT_LOGO_SRC, LOGO_HEIGHT, LOGO_WIDTH } from '@/components/layout/brand-logo';

const COPY = {
  fa: {
    badge: 'خطای ۴۰۴ — صفحه یافت نشد',
    title: 'مسیر مورد نظر در سامانه یافت نشد',
    description:
      'نشانی واردشده ممکن است تغییر کرده، حذف شده یا به‌اشتباه تایپ شده باشد. می‌توانید به صفحه اصلی بازگردید یا محاسبه‌گر خورشیدی را باز کنید.',
    home: 'بازگشت به صفحه اصلی',
    calculator: 'ماشین‌حساب خورشیدی',
    products: 'مشاهده محصولات',
  },
  en: {
    badge: '404 — Page Not Found',
    title: 'The requested page could not be found',
    description:
      'The link may be outdated, moved, or mistyped. Return to the homepage or jump directly into the solar calculator.',
    home: 'Back to Home',
    calculator: 'Solar Calculator',
    products: 'Browse Products',
  },
  ar: {
    badge: 'خطأ ٤٠٤ — الصفحة غير موجودة',
    title: 'تعذر العثور على الصفحة المطلوبة',
    description:
      'قد يكون الرابط قد تغيّر أو أُزيل أو كُتب بشكل غير صحيح. يمكنك العودة إلى الصفحة الرئيسية أو فتح حاسبة الطاقة الشمسية.',
    home: 'العودة إلى الرئيسية',
    calculator: 'حاسبة الطاقة الشمسية',
    products: 'استعراض المنتجات',
  },
} as const;

export function NotFoundView({ forcedLocale }: { forcedLocale?: 'fa' | 'en' | 'ar' }) {
  const ctx = useLocale();
  const locale = forcedLocale ?? ctx.locale ?? 'fa';
  const isRTL = locale === 'fa' || locale === 'ar';
  const copy = COPY[locale] ?? COPY.fa;
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;

  return (
    <section
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="not-found-page"
      className="relative flex min-h-[75vh] items-center justify-center overflow-hidden px-4 py-16"
    >
      {/* Subtle engineering background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 start-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#086634]/10 blur-3xl dark:bg-emerald-500/10"
      />

      <div className="relative z-10 mx-auto w-full max-w-xl rounded-3xl border border-[#086634]/15 bg-card p-8 text-center shadow-lg sm:p-10 dark:border-emerald-500/20">
        <div className="mx-auto mb-5 flex h-16 w-28 items-center justify-center rounded-2xl bg-white/95 p-2.5 shadow-xs ring-1 ring-[#086634]/15">
          <Image
            src={DEFAULT_LOGO_SRC}
            alt="AbarEnergy"
            width={LOGO_WIDTH}
            height={LOGO_HEIGHT}
            priority
            className="h-full w-full object-contain"
          />
        </div>

        <span className="inline-flex items-center rounded-full border border-[#086634]/20 bg-[#EAF4EE] px-3.5 py-1 text-xs font-semibold text-[#064B2B] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          {copy.badge}
        </span>

        <p
          aria-hidden="true"
          dir="ltr"
          className="mt-4 font-mono text-6xl font-extrabold tracking-tight text-[#086634] sm:text-7xl dark:text-emerald-400"
        >
          404
        </p>

        <h1 className="mt-3 font-heading text-xl font-bold text-foreground sm:text-2xl">
          {copy.title}
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {copy.description}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href={`/${locale}`}>
            <Button size="lg" className="gap-2 bg-[#086634] text-white hover:bg-[#064B2B] dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400">
              <BackArrow className="h-4 w-4" />
              <Home className="h-4 w-4" />
              <span>{copy.home}</span>
            </Button>
          </Link>

          <Link href={`/${locale}/calculator`}>
            <Button variant="outline" size="lg" className="gap-2 border-[#086634]/25 hover:bg-[#EAF4EE] dark:border-emerald-500/30">
              <Calculator className="h-4 w-4 text-[#086634] dark:text-emerald-400" />
              <span>{copy.calculator}</span>
            </Button>
          </Link>

          <Link href={`/${locale}/products`}>
            <Button variant="ghost" size="lg" className="gap-2">
              <Package className="h-4 w-4" />
              <span>{copy.products}</span>
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
