'use client';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader, TableLoading, EmptyState, ErrorState } from '@/components/shared';
import { KpiCard, type KpiTone } from '@/components/dashboard/KpiCard';
import {
  ContentInventoryChart,
  StatusDonutChart,
  ContentHealthChart,
  MediaInventoryChart,
  type DonutSegment,
} from '@/components/dashboard/charts';
import {
  Plus,
  Home,
  Image as ImageIcon,
  Settings,
  Package,
  FolderTree,
  FileText,
  Wrench,
  FolderKanban,
  AlertTriangle,
  FileWarning,
  HardDrive,
  Clock,
} from 'lucide-react';
import {
  useAdminProducts,
  useAdminArticles,
  useAdminServices,
  useAdminDashboardOverview,
} from '@/hooks/use-api';
import { useAuthStore } from '@/stores/auth-store';
import {
  canManageProducts,
  canManageProductCategories,
  canManageHomepage,
  canManageContent,
  canManageSiteSettings,
} from '@/lib/admin-permissions';
import { useLocale } from '@/i18n';

import { LocalizedLink, localizeHref } from '@/i18n/localized-link';
// Enterprise Admin Dashboard Hub (`/[locale]/admin`).
// Every KPI and chart is backed exclusively by real server-side data:
//   - 1 aggregate (`/admin/dashboard/overview/`) for overview, analytics,
//     attention, content-quality, inventory, and status distributions
//   - 3 recent lists (products/articles/services, page_size 5, `-created_at`)
// Zero fabricated trends, growth percentages, or synthetic numbers.

type Row = Record<string, unknown>;

interface Paged {
  count?: number;
  results?: Row[];
}

function getRows(data: unknown): Row[] {
  if (!data || typeof data !== 'object') return [];
  const d = data as Paged;
  if (Array.isArray(d.results)) return d.results as Row[];
  if (Array.isArray(data)) return data as Row[];
  return [];
}

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

interface RecentItem {
  id: string;
  title: string;
  status: string;
  date: string | null;
  editHref: string;
}

function toRecentItems(rows: Row[], editBase: string, dateKey: string, dateLocale: string): RecentItem[] {
  return rows
    .filter((r) => typeof r.id === 'string' || typeof r.id === 'number')
    .map((r) => {
      const rawDate = r[dateKey];
      let date: string | null = null;
      if (typeof rawDate === 'string' && rawDate) {
        const d = new Date(rawDate);
        if (!Number.isNaN(d.getTime())) date = d.toLocaleDateString(dateLocale);
      }
      return {
        id: String(r.id),
        title: typeof r.title === 'string' && r.title ? r.title : String(r.id),
        status: typeof r.status === 'string' ? r.status : '',
        date,
        editHref: `${editBase}/${r.id}/edit`,
      };
    });
}

interface RecentGroupProps {
  title: string;
  manageHref: string;
  emptyTitleKey: string;
  emptyActionLabelKey: string | null;
  createHref: string | null;
  items: RecentItem[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  activeValue: string;
}

function RecentGroup(props: RecentGroupProps) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const st = statusOf(props.error);
  return (
    <Card className="border-border/80 bg-card shadow-xs">
      <CardHeader className="border-b border-border/60 pb-3">
        <CardTitle className="flex items-center justify-between font-heading text-base font-semibold">
          <span>{props.title}</span>
          <LocalizedLink href={props.manageHref} className="text-xs font-medium text-primary hover:underline">
            {t('common.view_all')}
          </LocalizedLink>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        {props.isLoading ? (
          <TableLoading rows={3} />
        ) : props.error ? (
          <ErrorState
            title={t(props.emptyTitleKey)}
            message={t(st === 403 ? 'admin.permission_denied' : 'admin.server_connection_failed')}
            action={{ label: t('admin.try_again'), onClick: props.onRetry }}
          />
        ) : props.items.length === 0 ? (
          <EmptyState
            title={t(props.emptyTitleKey)}
            message=""
            action={
              props.emptyActionLabelKey && props.createHref
                ? {
                    label: t(props.emptyActionLabelKey),
                    onClick: () => {
                      router.push(localizeHref(props.createHref as string, locale));
                    },
                  }
                : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {props.items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-3 min-w-0">
                <div className="min-w-0 flex-1">
                  <LocalizedLink href={it.editHref} className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline" dir="auto">
                    {it.title}
                  </LocalizedLink>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    {it.status && (
                      <Badge
                        variant={it.status === props.activeValue ? 'default' : 'secondary'}
                        className="h-5 px-2 text-[11px] capitalize"
                      >
                        {it.status}
                      </Badge>
                    )}
                    {it.date && (
                      <span dir="ltr" className="font-mono text-[11px]">
                        {it.date}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const canWriteProducts = canManageProducts(role);
  const canWriteCategories = canManageProductCategories(role);
  const canStudio = canManageHomepage(role);
  const canWriteContent = canManageContent(role);
  const canWriteSettings = canManageSiteSettings(role);

  const dateLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = new Intl.NumberFormat(dateLocale);

  const productsRecent = useAdminProducts({ page: '1', page_size: '5', ordering: '-created_at' });
  const articlesRecent = useAdminArticles({ page: '1', page_size: '5', ordering: '-created_at' });
  const servicesRecent = useAdminServices({ page: '1', page_size: '5', ordering: '-created_at' });

  const overviewQuery = useAdminDashboardOverview();
  const ov = overviewQuery.data;
  const ovLoading = overviewQuery.isLoading;
  const ovError = overviewQuery.error;
  const ovRetry = () => {
    void overviewQuery.refetch();
  };

  const generatedAtLabel = (() => {
    if (!ov?.generated_at) return null;
    const d = new Date(ov.generated_at);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' });
  })();

  const quickActions = [
    canWriteProducts && { label: t('admin.create_product'), href: '/admin/products/new', icon: Plus },
    canWriteCategories && { label: t('admin.create_category'), href: '/admin/products/categories/new', icon: Plus },
    canWriteContent && { label: t('admin.create_article'), href: '/admin/articles/new', icon: Plus },
    canWriteContent && { label: t('admin.create_service'), href: '/admin/services/new', icon: Plus },
    canWriteContent && { label: t('admin.create_project'), href: '/admin/projects/new', icon: Plus },
    canStudio && { label: t('admin.homepage_studio'), href: '/admin/content/homepage', icon: Home },
    canWriteContent && { label: t('admin.media'), href: '/admin/media', icon: ImageIcon },
    canWriteSettings && { label: t('admin.site_settings'), href: '/admin/settings', icon: Settings },
  ].filter((a): a is { label: string; href: string; icon: typeof Plus } => a !== false);

  const overviewCards: {
    label: string;
    href: string;
    value: number | null;
    subtitle?: string;
    icon: typeof Package;
    tone: KpiTone;
  }[] = [
    {
      label: t('admin.products'),
      href: '/admin/products',
      value: ov?.products.total ?? null,
      subtitle: ov ? `${nf.format(ov.products.published)} ${t('admin.published_label')}` : undefined,
      icon: Package,
      tone: 'brand',
    },
    {
      label: t('admin.product_categories'),
      href: '/admin/products/categories',
      value: ov?.product_categories.total ?? null,
      subtitle: ov ? `${nf.format(ov.product_categories.active)} ${t('admin.active_label')}` : undefined,
      icon: FolderTree,
      tone: 'navy',
    },
    {
      label: t('admin.articles'),
      href: '/admin/articles',
      value: ov?.articles.total ?? null,
      subtitle: ov ? `${nf.format(ov.articles.published)} ${t('admin.published_label')}` : undefined,
      icon: FileText,
      tone: 'brand',
    },
    {
      label: t('admin.services'),
      href: '/admin/services',
      value: ov?.services.total ?? null,
      subtitle: ov ? `${nf.format(ov.services.active)} ${t('admin.active_label')}` : undefined,
      icon: Wrench,
      tone: 'navy',
    },
    {
      label: t('admin.projects'),
      href: '/admin/projects',
      value: ov?.projects.total ?? null,
      subtitle: ov ? `${nf.format(ov.projects.featured)} ${t('admin.featured_label')}` : undefined,
      icon: FolderKanban,
      tone: 'default',
    },
  ];

  const attentionCards = [
    { label: `${t('admin.products')} · ${t('admin.status_draft')}`, href: '/admin/products?status=draft', value: ov?.products.draft ?? null },
    { label: `${t('admin.products')} · ${t('admin.visibility_hidden')}`, href: '/admin/products?visibility=hidden', value: ov?.products.hidden ?? null },
    { label: `${t('admin.articles')} · ${t('admin.draft')}`, href: '/admin/articles?status=draft', value: ov?.articles.draft ?? null },
    { label: `${t('admin.articles')} · ${t('admin.scheduled')}`, href: '/admin/articles?status=scheduled', value: ov?.articles.scheduled ?? null },
    { label: `${t('admin.services')} · ${t('admin.inactive')}`, href: '/admin/services?status=inactive', value: ov?.services.inactive ?? null },
  ];

  const contentQualityCards = [
    { label: t('admin.without_image'), href: '/admin/products', value: ov?.products.without_image ?? null },
    { label: t('admin.without_document'), href: '/admin/products', value: ov?.products.without_document ?? null },
    { label: t('admin.without_seo_title'), href: '/admin/products', value: ov?.products.without_seo_title ?? null },
    { label: t('admin.articles_without_cover'), href: '/admin/articles', value: ov?.articles.without_cover ?? null },
  ];

  const mediaDocumentCards = [
    { label: t('admin.media_total'), href: '/admin/media', value: ov?.media.total ?? null },
    { label: t('admin.media_images_count'), href: '/admin/media', value: ov?.media.images ?? null },
    { label: t('admin.media_documents_count'), href: '/admin/media', value: ov?.media.documents ?? null },
    { label: t('admin.gallery_images_count'), href: '/admin/gallery', value: ov?.gallery.images ?? null },
    { label: t('admin.product_documents_count'), href: '/admin/products', value: ov?.documents.total ?? null },
  ];

  const productStatusSegments: DonutSegment[] = [
    { name: t('admin.status_published'), value: ov?.products.published ?? 0, color: '#065F46' },
    { name: t('admin.status_draft'), value: ov?.products.draft ?? 0, color: '#D97706' },
    { name: t('admin.status_archived'), value: ov?.products.archived ?? 0, color: '#64748B' },
  ];

  const articleStatusSegments: DonutSegment[] = [
    { name: t('admin.status_published'), value: ov?.articles.published ?? 0, color: '#065F46' },
    { name: t('admin.status_draft'), value: ov?.articles.draft ?? 0, color: '#D97706' },
    { name: t('admin.scheduled'), value: ov?.articles.scheduled ?? 0, color: '#0F172A' },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('admin.dashboard')}
        description={
          user?.full_name
            ? `${t('admin.welcome_back')}، ${user.full_name}`
            : undefined
        }
      >
        {generatedAtLabel && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>{t('admin.last_updated')}:</span>
            <span className="font-mono text-foreground" dir="ltr">
              {generatedAtLabel}
            </span>
          </div>
        )}
      </PageHeader>

      {quickActions.length > 0 && (
        <section aria-label={t('admin.quick_actions')}>
          <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
            <h2 className="mb-3 font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t('admin.quick_actions')}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {quickActions.map((a) => (
                <Button
                  key={a.href}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg border-border/80 bg-background text-xs font-medium hover:border-primary/40 hover:bg-brand-soft/60 hover:text-primary"
                  onClick={() => {
                    router.push(localizeHref(a.href, locale));
                  }}
                >
                  <a.icon className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {a.label}
                </Button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Platform Overview KPI Strip */}
      <section aria-label={t('admin.content_overview')}>
        <h2 className="mb-4 font-heading text-lg font-bold text-foreground">{t('admin.content_overview')}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {overviewCards.map((card) => (
            <KpiCard
              key={card.href + card.label}
              label={card.label}
              value={card.value}
              subtitle={card.subtitle}
              href={card.href}
              icon={card.icon}
              tone={card.tone}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
          ))}
        </div>
      </section>

      {/* Primary Data Visualization Row */}
      <section aria-label={t('admin.analytics_overview')}>
        <h2 className="mb-4 font-heading text-lg font-bold text-foreground">{t('admin.analytics_overview')}</h2>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <ContentInventoryChart
              overview={ov}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 xl:col-span-5" aria-label={t('admin.publication_status')}>
            <StatusDonutChart
              title={`${t('admin.publication_status')} · ${t('admin.products')}`}
              ariaLabel={t('admin.products')}
              segments={productStatusSegments}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
            <StatusDonutChart
              title={`${t('admin.publication_status')} · ${t('admin.articles')}`}
              ariaLabel={t('admin.articles')}
              segments={articleStatusSegments}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
          </div>
        </div>
      </section>

      {/* Content Quality & Health */}
      <section aria-label={t('admin.content_quality')}>
        <h2 className="mb-4 font-heading text-lg font-bold text-foreground">{t('admin.content_quality')}</h2>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <ContentHealthChart
              overview={ov}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-6">
            {contentQualityCards.map((card) => (
              <KpiCard
                key={card.label + card.href}
                label={card.label}
                value={card.value}
                href={card.href}
                icon={FileWarning}
                tone={card.value && card.value > 0 ? 'warning' : 'default'}
                isLoading={ovLoading}
                error={ovError}
                onRetry={ovRetry}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Media & Document Inventory */}
      <section aria-label={t('admin.media_documents')}>
        <h2 className="mb-4 font-heading text-lg font-bold text-foreground">{t('admin.media_documents')}</h2>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <MediaInventoryChart
              overview={ov}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:col-span-6 xl:grid-cols-2">
            {mediaDocumentCards.map((card) => (
              <KpiCard
                key={card.label + card.href}
                label={card.label}
                value={card.value}
                href={card.href}
                icon={HardDrive}
                tone="navy"
                isLoading={ovLoading}
                error={ovError}
                onRetry={ovRetry}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Needs Attention */}
      <section aria-label={t('admin.needs_attention')}>
        <h2 className="mb-4 font-heading text-lg font-bold text-foreground">{t('admin.needs_attention')}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {attentionCards.map((card) => (
            <KpiCard
              key={card.href + card.label}
              label={card.label}
              value={card.value}
              href={card.href}
              icon={AlertTriangle}
              tone={card.value && card.value > 0 ? 'warning' : 'default'}
              isLoading={ovLoading}
              error={ovError}
              onRetry={ovRetry}
            />
          ))}
        </div>
      </section>

      {/* Recent Records */}
      <section aria-label={t('admin.recent_items')}>
        <h2 className="mb-4 font-heading text-lg font-bold text-foreground">{t('admin.recent_items')}</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <RecentGroup
            title={t('admin.products')}
            manageHref="/admin/products"
            emptyTitleKey="admin.no_products"
            emptyActionLabelKey={canWriteProducts ? 'admin.create_first_product' : null}
            createHref={canWriteProducts ? '/admin/products/new' : null}
            items={toRecentItems(getRows(productsRecent.data), '/admin/products', 'updated_at', dateLocale)}
            isLoading={productsRecent.isLoading}
            error={productsRecent.error}
            onRetry={() => {
              void productsRecent.refetch();
            }}
            activeValue="published"
          />
          <RecentGroup
            title={t('admin.articles')}
            manageHref="/admin/articles"
            emptyTitleKey="admin.no_articles"
            emptyActionLabelKey={canWriteContent ? 'admin.create_first_article' : null}
            createHref={canWriteContent ? '/admin/articles/new' : null}
            items={toRecentItems(getRows(articlesRecent.data), '/admin/articles', 'created_at', dateLocale)}
            isLoading={articlesRecent.isLoading}
            error={articlesRecent.error}
            onRetry={() => {
              void articlesRecent.refetch();
            }}
            activeValue="published"
          />
          <RecentGroup
            title={t('admin.services')}
            manageHref="/admin/services"
            emptyTitleKey="admin.all_services"
            emptyActionLabelKey={canWriteContent ? 'admin.create_service' : null}
            createHref={canWriteContent ? '/admin/services/new' : null}
            items={toRecentItems(getRows(servicesRecent.data), '/admin/services', 'created_at', dateLocale)}
            isLoading={servicesRecent.isLoading}
            error={servicesRecent.error}
            onRetry={() => {
              void servicesRecent.refetch();
            }}
            activeValue="active"
          />
        </div>
      </section>
    </div>
  );
}
