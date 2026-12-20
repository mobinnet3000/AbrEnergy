'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogIn, User, Calculator } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useLocale, localeNames, activeLocales } from '@/i18n';
import { localizeHref } from '@/i18n/localized-link';
import type { Locale } from '@/i18n';
import { cn } from '@/lib/utils';
import { BrandLogo } from '@/components/layout/brand-logo';
import { DesktopNav, MobileNav } from '@/components/layout/header-nav';
import { LocaleSwitcherMenu, ThemeToggleButton } from '@/components/layout/shell-controls';
import { canAccessAdminShell } from '@/lib/admin-permissions';
import { resetHomeNavClicks } from '@/lib/creator-easter-egg';

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();
  const { locale, setLocale, t, isRTL } = useLocale();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    resetHomeNavClicks();
  }, [locale]);

  useEffect(() => {
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) {
        resetHomeNavClicks();
        return;
      }
      if (
        target.closest('[data-home-nav-link="true"]') ||
        target.closest('[data-testid="mobile-menu-toggle"]')
      ) {
        return;
      }
      resetHomeNavClicks();
    };
    document.addEventListener('click', onGlobalClick, true);
    return () => document.removeEventListener('click', onGlobalClick, true);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/' || pathname === `/${locale}`;
    return pathname.startsWith(`/${locale}${href}`) || pathname.startsWith(href);
  };

  return (
    <>
      <header
        data-testid="site-header"
        className={cn(
          'fixed top-0 inset-x-0 z-40 border-b border-[#086634]/12 bg-card/95 backdrop-blur-xl transition-all duration-200 dark:border-emerald-500/15',
          scrolled && 'shadow-[0_8px_30px_-12px_rgba(8,102,52,0.14)]',
        )}
      >
        {/* Top precision engineering accent */}
        <div
          className="h-0.5 w-full bg-gradient-to-r from-[#086634] via-[#064B2B] to-[#080B09] dark:from-emerald-400 dark:via-[#086634] dark:to-emerald-950"
          aria-hidden
        />

        <div className="container-page flex h-14 md:h-16 items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <BrandLogo
            priority
            className="shrink-0"
            nameClassName="text-[#080B09] dark:text-white"
          />

          {/* Desktop Nav (6 items) */}
          <DesktopNav isActive={isActive} />

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Compact Calculator CTA */}
            <Link
              href={localizeHref('/calculator', locale)}
              className={cn(
                'hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap',
                isActive('/calculator')
                  ? 'border-[#086634] bg-[#086634] text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                  : 'border-[#086634]/25 bg-[#EAF4EE] text-[#064B2B] hover:bg-[#086634] hover:text-white dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500 dark:hover:text-slate-950',
              )}
            >
              <Calculator className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{t('nav.calculator')}</span>
            </Link>

            <LocaleSwitcherMenu />
            <ThemeToggleButton />

            {/* Auth */}
            {isAuthenticated ? (
              <Link
                href={localizeHref(canAccessAdminShell(user?.role) ? '/admin' : '/dashboard', locale)}
                className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-[#086634]/20 bg-[#F4F8F5] px-2.5 sm:px-3 text-xs font-semibold text-[#080B09] transition-colors hover:bg-[#EAF4EE] dark:border-emerald-500/20 dark:bg-emerald-950/30 dark:text-white dark:hover:bg-emerald-950/50"
              >
                <User className="h-4 w-4 text-[#086634] dark:text-emerald-400" aria-hidden />
                <span className="hidden sm:inline">{user?.full_name?.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link
                href={localizeHref('/login', locale)}
                className="inline-flex h-8 sm:h-9 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-lg bg-[#086634] px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold text-white transition-colors hover:bg-[#064B2B] dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>{t('common.login')}</span>
              </Link>
            )}

            {/* Mobile & Tablet menu toggle */}
            <button
              type="button"
              data-testid="mobile-menu-toggle"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-[#086634]/30 hover:bg-[#EAF4EE] hover:text-[#064B2B] dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
              aria-label={mobileOpen ? t('common.close_menu') : t('common.open_menu')}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" /> : <Menu className="h-4 w-4 sm:h-5 sm:w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#080B09]/60 backdrop-blur-xs lg:hidden"
          onClick={closeMobile}
        >
          <nav
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'absolute top-0 bottom-0 w-80 max-w-[85vw] bg-card border-[#086634]/15 p-5 overflow-y-auto shadow-2xl flex flex-col dark:border-emerald-500/20',
              isRTL ? 'right-0 border-l' : 'left-0 border-r',
            )}
            aria-label="Mobile navigation"
          >
            <div className="mb-5 flex items-center justify-between border-b border-[#086634]/12 pb-4 dark:border-white/10">
              <div onClick={closeMobile}>
                <BrandLogo nameClassName="text-[#080B09] dark:text-white" />
              </div>
              <button
                type="button"
                onClick={closeMobile}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-[#EAF4EE] hover:text-[#064B2B] dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                aria-label={t('common.close_menu')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1">
              <MobileNav isActive={isActive} onNavigate={closeMobile} />
            </div>

            <div className="mt-5 border-t border-[#086634]/12 pt-4 space-y-3 dark:border-white/10">
              <Link
                href={localizeHref('/calculator', locale)}
                onClick={closeMobile}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#086634] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#064B2B] dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                <Calculator className="h-4 w-4" aria-hidden />
                <span>{t('nav.calculator')}</span>
              </Link>

              <div className="pt-2">
                <p className="mb-2 px-1 text-xs font-medium text-muted-foreground">
                  {t('common.language')}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {activeLocales.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={cn(
                        'rounded-lg px-2.5 py-2 text-xs font-medium transition-colors border',
                        locale === l
                          ? 'border-[#086634] bg-[#EAF4EE] font-semibold text-[#064B2B] dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                      onClick={() => {
                        setLocale(l as Locale);
                        closeMobile();
                      }}
                    >
                      {localeNames[l as Locale]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
