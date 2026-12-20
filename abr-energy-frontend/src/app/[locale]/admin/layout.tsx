'use client';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { LocalizedLink, localizeHref } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, FileText, Wrench, FolderKanban, MessageSquare,
  Image, Activity, Bell, LogOut, Menu, X, Package, FolderTree, Tags, Settings,
  Home, ExternalLink, SearchCheck, PanelLeftClose, PanelLeftOpen, ChevronRight,
  Zap, Sun, Award, BarChart3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUnreadCount } from '@/hooks/use-api';
import { PageLoading } from '@/components/shared';
import { BrandLogo } from '@/components/layout/brand-logo';
import { LocaleSwitcherMenu, ThemeToggleButton } from '@/components/layout/shell-controls';
import { useLocale } from '@/i18n';
import { adminNavSections } from '@/config/navigation';
import { canAccessAdminShell, canViewAdminItem } from '@/lib/admin-permissions';

const sectionIcons: Record<string, typeof LayoutDashboard> = {
  '/admin': LayoutDashboard,
  '/admin/analytics': BarChart3,
  '/admin/users': Users,
  '/admin/articles': FileText,
  '/admin/services': Wrench,
  '/admin/projects': FolderKanban,
  '/admin/contacts': MessageSquare,
  '/admin/inquiries': MessageSquare,
  '/admin/gallery': Image,
  '/admin/media': Image,
  '/admin/categories': FolderTree,
  '/admin/tags': Tags,
  '/admin/appliances': Zap,
  '/admin/zones': Sun,
  '/admin/panels': Sun,
  '/admin/achievements': Award,
  '/admin/products/categories': FolderTree,
  '/admin/products': Package,
  '/admin/content/homepage': Home,
  '/admin/seo': SearchCheck,
  '/admin/activity-log': Activity,
  '/admin/settings': Settings,
  '/admin/notifications': Bell,
  '/dashboard/notifications': Bell,
};

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'A').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t, locale, isRTL } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing && !s.user);
  const { data: unreadData } = useUnreadCount();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      if (isInitializing) return;
      router.replace(localizeHref('/login', locale));
    } else if (user && !canAccessAdminShell(user.role)) {
      router.replace(localizeHref('/dashboard', locale));
    }
  }, [isAuthenticated, isInitializing, user, router, locale]);

  // Strip optional `/${locale}` prefix so route matching & breadcrumbs work identically in fa/en/ar.
  const normalizedPath = useMemo(() => {
    const prefix = `/${locale}`;
    if (pathname.startsWith(`${prefix}/`)) return pathname.slice(prefix.length);
    if (pathname === prefix) return '/';
    return pathname;
  }, [pathname, locale]);

  const activeNavEntry = useMemo(() => {
    const all = adminNavSections.flatMap((s) => s.items);
    const exact = all.find((it) => normalizedPath === it.href);
    if (exact) return exact;
    return all
      .filter((it) => it.href !== '/admin' && normalizedPath.startsWith(it.href))
      .sort((a, b) => b.href.length - a.href.length)[0];
  }, [normalizedPath]);

  const closeMobile = () => setMobileOpen(false);

  if (isInitializing || !user) return <PageLoading />;
  if (!canAccessAdminShell(user.role)) return null;

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn('mb-4 border-b border-sidebar-border pb-4', isCompact && 'flex flex-col items-center')}>
        <div className={cn('flex w-full items-center', isCompact ? 'justify-center' : 'justify-between gap-2')}>
          {!isCompact ? (
            <BrandLogo className="shrink-0" />
          ) : (
            <LocalizedLink
              href="/admin"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
              title={t('admin.title')}
            >
              AE
            </LocalizedLink>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
            aria-label={isCompact ? t('admin.expand_sidebar') : t('admin.collapse_sidebar')}
            title={isCompact ? t('admin.expand_sidebar') : t('admin.collapse_sidebar')}
          >
            {isCompact ? (
              <PanelLeftOpen className={cn('h-4 w-4', isRTL && 'rotate-180')} />
            ) : (
              <PanelLeftClose className={cn('h-4 w-4', isRTL && 'rotate-180')} />
            )}
          </button>
        </div>
        {!isCompact && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <h2 className="font-heading text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t('admin.title')}
            </h2>
            <Badge variant="outline" className="h-5 px-1.5 font-mono text-[10px] uppercase">
              {user.role.replace(/_/g, ' ')}
            </Badge>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto pe-1" aria-label={t('admin.title')}>
        {adminNavSections.map((section, si) => {
          const items = section.items.filter((it) => canViewAdminItem(it.roles, user.role));
          if (items.length === 0) return null;
          return (
            <div key={si}>
              {section.titleKey && !isCompact && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                  {t(section.titleKey)}
                </p>
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = sectionIcons[item.href] ?? FileText;
                  const active =
                    normalizedPath === item.href ||
                    (item.href !== '/admin' && normalizedPath.startsWith(item.href));
                  const inner = (
                    <>
                      <Icon className={cn('h-4 w-4 shrink-0', active && 'text-primary')} />
                      {!isCompact && <span className="flex-1 truncate">{t(item.labelKey)}</span>}
                      {!isCompact && item.labelKey === 'admin.notifications' && unreadData?.count > 0 && (
                        <span className="min-w-[20px] rounded-full bg-destructive px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold text-destructive-foreground">
                          {unreadData.count}
                        </span>
                      )}
                    </>
                  );
                  const cls = cn(
                    'flex w-full items-center rounded-lg py-2 text-sm transition-colors',
                    isCompact ? 'justify-center px-2' : 'gap-3 px-3',
                    active
                      ? 'border-s-2 border-primary bg-primary/10 font-semibold text-primary'
                      : 'font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                    item.disabled && 'cursor-not-allowed opacity-45',
                  );
                  return item.disabled ? (
                    <span key={item.href + item.labelKey} className={cls} title={t('admin.coming_soon')}>
                      {inner}
                    </span>
                  ) : (
                    <LocalizedLink
                      key={item.href}
                      href={item.href}
                      onClick={closeMobile}
                      className={cls}
                      title={isCompact ? t(item.labelKey) : undefined}
                      aria-current={active ? 'page' : undefined}
                    >
                      {inner}
                    </LocalizedLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="mt-4 space-y-2 border-t border-sidebar-border pt-4">
        {!isCompact && (
          <div className="flex items-center gap-2.5 rounded-xl bg-card/80 p-2.5 border border-border/60">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 font-mono text-xs font-bold text-primary">
              {getInitials(user.full_name, user.email)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{user.full_name || user.email}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
        )}
        {!isCompact && (
          <LocalizedLink href="/dashboard" onClick={closeMobile} className="block">
            <Button variant="outline" size="sm" className="w-full justify-center text-xs">
              {t('admin.user_dashboard')}
            </Button>
          </LocalizedLink>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          title={isCompact ? t('common.logout') : undefined}
          className={cn(
            'w-full text-destructive hover:bg-destructive/10 hover:text-destructive',
            isCompact ? 'justify-center px-2' : 'justify-center',
          )}
          onClick={() => {
            logout();
            window.location.href = '/';
          }}
        >
          <LogOut className={cn('h-4 w-4', !isCompact && 'me-2')} />
          {!isCompact && <span>{t('common.logout')}</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <div data-testid="admin-shell" className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-e border-sidebar-border bg-sidebar p-3.5 transition-all duration-200 lg:flex lg:flex-col',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile sidebar overlay */}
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
            <div className="min-h-0 flex-1">{renderSidebarContent(false)}</div>
          </aside>
        </div>
      )}

      {/* Main Column with dedicated Admin Topbar + Breadcrumbs */}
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
                href="/admin"
                className="truncate font-heading font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                {t('admin.title')}
              </LocalizedLink>
              {activeNavEntry && activeNavEntry.href !== '/admin' && (
                <>
                  <ChevronRight className={cn('h-4 w-4 shrink-0 text-muted-foreground/60', isRTL && 'rotate-180')} />
                  <span className="truncate font-heading font-semibold text-foreground">
                    {t(activeNavEntry.labelKey)}
                  </span>
                </>
              )}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <LocalizedLink
              href="/"
              target="_blank"
              rel="noopener noreferrer"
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
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
