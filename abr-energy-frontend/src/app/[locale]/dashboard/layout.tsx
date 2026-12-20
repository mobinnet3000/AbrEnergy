'use client';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { LocalizedLink, localizeHref } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  User,
  Bell,
  Calculator,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Sun,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/layout/brand-logo';
import { LocaleSwitcherMenu, ThemeToggleButton } from '@/components/layout/shell-controls';
import { useUnreadCount } from '@/hooks/use-api';
import { useLocale } from '@/i18n';

const navItems = [
  { href: '/dashboard', labelKey: 'dashboard.overview', icon: LayoutDashboard },
  { href: '/dashboard/calculations', labelKey: 'dashboard.calculations', icon: Calculator },
  { href: '/dashboard/notifications', labelKey: 'dashboard.notifications', icon: Bell },
  { href: '/dashboard/profile', labelKey: 'dashboard.profile', icon: User },
];

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { t, locale, isRTL } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing && !s.user);
  const { data: unreadData } = useUnreadCount();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (isInitializing) return;
    if (!isAuthenticated) router.push(localizeHref('/login', locale));
  }, [isInitializing, isAuthenticated, router, locale]);

  const normalizedPath = useMemo(() => {
    const prefix = `/${locale}`;
    if (pathname.startsWith(`${prefix}/`)) return pathname.slice(prefix.length);
    if (pathname === prefix) return '/';
    return pathname;
  }, [pathname, locale]);

  const activeItem = useMemo(
    () =>
      navItems.find((item) =>
        item.href === '/dashboard'
          ? normalizedPath === '/dashboard'
          : normalizedPath.startsWith(item.href),
      ),
    [normalizedPath],
  );

  if (isInitializing || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        {t('common.loading')}
      </div>
    );
  }

  const closeMobile = () => setMobileOpen(false);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="mb-5 border-b border-sidebar-border pb-4">
        <BrandLogo className="mb-3" />
        <p className="font-heading text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t('dashboard.title')}
        </p>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto" aria-label={t('dashboard.title')}>
        {navItems.map((item) => {
          const active =
            item.href === '/dashboard'
              ? normalizedPath === '/dashboard'
              : normalizedPath.startsWith(item.href);
          return (
            <LocalizedLink
              key={item.href}
              href={item.href}
              onClick={closeMobile}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                active
                  ? 'border-s-2 border-primary bg-primary/10 font-semibold text-primary'
                  : 'font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground',
              )}
            >
              <item.icon className={cn('h-4 w-4 shrink-0', active && 'text-primary')} />
              <span className="flex-1 truncate">{t(item.labelKey)}</span>
              {item.href === '/dashboard/notifications' && unreadData?.count > 0 && (
                <span className="min-w-[20px] rounded-full bg-destructive px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold text-destructive-foreground">
                  {unreadData.count}
                </span>
              )}
            </LocalizedLink>
          );
        })}

        <div className="pt-3">
          <LocalizedLink href="/calculator" onClick={closeMobile} className="block">
            <Button
              type="button"
              size="sm"
              className="w-full justify-center gap-2 bg-primary text-primary-foreground hover:bg-brand-strong"
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>{t('dashboard.solar_calculator_cta')}</span>
            </Button>
          </LocalizedLink>
        </div>
      </nav>

      <div className="mt-4 space-y-2 border-t border-sidebar-border pt-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-card/80 p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 font-mono text-xs font-bold text-primary">
            {getInitials(user.full_name, user.email)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {user.full_name ?? user.email}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <LocalizedLink href="/" onClick={closeMobile} className="block">
          <Button variant="outline" size="sm" className="w-full justify-center gap-2 text-xs">
            <ExternalLink className="h-3.5 w-3.5" />
            {t('dashboard.back_to_site')}
          </Button>
        </LocalizedLink>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            logout();
            window.location.href = '/';
          }}
        >
          <LogOut className="me-2 h-4 w-4" /> {t('common.logout')}
        </Button>
      </div>
    </div>
  );

  return (
    <div data-testid="dashboard-shell" className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar p-4 lg:flex lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px]" onClick={closeMobile} />
          <aside className="absolute start-0 top-0 bottom-0 flex w-72 flex-col bg-sidebar p-4 shadow-xl">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={closeMobile}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t('common.close_menu')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{sidebarContent}</div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-md lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
              aria-label={t('common.open_menu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <LocalizedLink
                href="/dashboard"
                className="truncate font-heading font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                {t('dashboard.title')}
              </LocalizedLink>
              {activeItem && activeItem.href !== '/dashboard' && (
                <>
                  <ChevronRight className={cn('h-4 w-4 shrink-0 text-muted-foreground/60', isRTL && 'rotate-180')} />
                  <span className="truncate font-heading font-semibold text-foreground">
                    {t(activeItem.labelKey)}
                  </span>
                </>
              )}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <LocalizedLink
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t('dashboard.back_to_site')}</span>
            </LocalizedLink>
            <LocaleSwitcherMenu />
            <ThemeToggleButton />
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
