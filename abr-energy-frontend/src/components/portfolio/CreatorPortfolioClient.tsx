'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sparkles, Compass, Code2, Sun } from 'lucide-react';
import { useLocale } from '@/i18n';
import { isPortfolioUnlocked } from '@/lib/creator-easter-egg';
import { cn } from '@/lib/utils';

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  {
    key: 'instagram',
    href: 'https://www.instagram.com/iliajey/',
    handle: '@iliajey',
    icon: InstagramIcon,
    accent: 'hover:border-pink-500/40 hover:bg-pink-500/10 hover:text-pink-600 dark:hover:text-pink-400',
  },
  {
    key: 'github',
    href: 'https://github.com/iliajey',
    handle: '@iliajey',
    icon: GithubIcon,
    accent: 'hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-[#086634] dark:hover:text-emerald-400',
  },
  {
    key: 'linkedin',
    href: 'https://www.linkedin.com/in/ilia-jamali-579878232/',
    handle: 'Ilia Jamali',
    icon: LinkedinIcon,
    accent: 'hover:border-sky-500/40 hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-sky-400',
  },
] as const;

export function CreatorPortfolioClient() {
  const { t, locale, isRTL } = useLocale();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const authorized = isPortfolioUnlocked();

  useEffect(() => {
    if (!authorized) {
      router.replace(`/${locale}`);
    }
  }, [authorized, locale, router]);

  if (!authorized) {
    return null;
  }

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const fadeUp = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="hidden-portfolio-page"
      className="relative min-h-screen overflow-hidden bg-[#060A08] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200"
    >
      {/* Subtle architectural ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 start-1/4 h-[480px] w-[480px] rounded-full bg-[#086634]/20 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 end-1/5 h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(16,185,129,0.08)_1px,transparent_1px)] [background-size:28px_28px] opacity-40"
      />

      {/* Top minimal bar */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-emerald-400/40 hover:bg-emerald-500/10 hover:text-emerald-300"
        >
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('portfolio.back_home')}</span>
        </Link>

        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('portfolio.eyebrow')}</span>
        </span>
      </header>

      {/* Main Editorial Hero */}
      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-20 pt-6 md:pt-12">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Portrait Frame */}
          <motion.div
            {...fadeUp}
            className="lg:col-span-5"
          >
            <div className="relative mx-auto max-w-[380px]">
              {/* Subtle precision corner accents */}
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-[#086634]/45 via-emerald-400/15 to-transparent opacity-70 blur-xl"
              />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-emerald-400/25 bg-[#0C1410] p-2.5 shadow-[0_30px_80px_-20px_rgba(8,102,52,0.55)]">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.25rem] bg-[#0B120E]">
                  <img
                    src="/images/creator/ilia-jamali.jfif"
                    alt={t('portfolio.image_alt')}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.02]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#060A08]/80 via-[#060A08]/20 to-transparent"
                  />
                </div>
                <div className="flex items-center justify-between px-3 pb-1 pt-3 text-[11px] font-mono tracking-wider text-emerald-300/80">
                  <span>AbarEnergy</span>
                  <span dir="ltr">@iliajey</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Identity & Craft */}
          <motion.div
            {...(prefersReducedMotion
              ? {}
              : {
                  initial: { opacity: 0, y: 20 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] as const },
                })}
            className="space-y-8 lg:col-span-7"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>{t('portfolio.eyebrow')}</span>
              </div>

              <h1
                dir="ltr"
                className={cn(
                  'font-heading text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl',
                  isRTL ? 'text-right' : 'text-left',
                )}
              >
                <span className="bg-gradient-to-r from-white via-emerald-100 to-emerald-400 bg-clip-text text-transparent">
                  {t('portfolio.name')}
                </span>
              </h1>

              <p className="text-lg font-medium leading-relaxed text-emerald-100/95 sm:text-xl">
                {t('portfolio.headline')}
              </p>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
                {t('portfolio.subline')}
              </p>
            </div>

            {/* Craft Highlights (strictly about this platform, no invented credentials) */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                {t('portfolio.craft_title')}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm transition-colors hover:border-emerald-400/30">
                  <Compass className="mb-2.5 h-5 w-5 text-emerald-400" aria-hidden="true" />
                  <p className="text-xs font-medium leading-relaxed text-slate-200">
                    {t('portfolio.craft_architecture')}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm transition-colors hover:border-emerald-400/30">
                  <Code2 className="mb-2.5 h-5 w-5 text-emerald-400" aria-hidden="true" />
                  <p className="text-xs font-medium leading-relaxed text-slate-200">
                    {t('portfolio.craft_engineering')}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm transition-colors hover:border-emerald-400/30">
                  <Sun className="mb-2.5 h-5 w-5 text-emerald-400" aria-hidden="true" />
                  <p className="text-xs font-medium leading-relaxed text-slate-200">
                    {t('portfolio.craft_solar_ui')}
                  </p>
                </div>
              </div>
            </div>

            {/* Social Links */}
            <div className="space-y-3 pt-1">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                {t('portfolio.connect_title')}
              </h2>
              <div className="flex flex-wrap gap-3">
                {SOCIAL_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.key}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`portfolio-social-${item.key}`}
                      className={cn(
                        'group inline-flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-medium text-slate-100 backdrop-blur-sm transition-all duration-200',
                        item.accent,
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                      <span>{t(`portfolio.${item.key}`)}</span>
                      <span dir="ltr" className="font-mono text-xs text-slate-400 group-hover:text-current">
                        {item.handle}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
