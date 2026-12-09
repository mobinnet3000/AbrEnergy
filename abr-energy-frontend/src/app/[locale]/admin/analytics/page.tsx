'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Activity,
  Award,
  Battery,
  CheckCircle2,
  Download,
  Filter,
  Globe2,
  Info,
  Layers,
  Loader2,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Users,
  XCircle,
  Zap,
  ArrowUpDown,
} from 'lucide-react';
import { toast } from 'sonner';

import { analyticsApi, type AnalyticsFilterQuery, type KpiEntry } from '@/api/analytics';
import { useAuthStore } from '@/stores/auth-store';
import { canViewAnalytics } from '@/lib/admin-permissions';
import { useLocale } from '@/i18n';
import { PageHeader, EmptyState, ErrorState, TableLoading } from '@/components/shared';
import { ChartCard, ChartTooltip } from '@/components/dashboard/charts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const CHART_COLORS = ['#065F46', '#10B981', '#0284C7', '#D97706', '#7C3AED', '#DC2626'];

const INITIAL_FILTERS: AnalyticsFilterQuery = {
  start_date: '',
  end_date: '',
  province_id: '',
  city_id: '',
  zone_id: '',
  category_id: '',
  appliance_id: '',
  panel_model: '',
  system_type: '',
  battery_type: '',
  status: 'all',
};

interface BiKpiCardProps {
  label: string;
  entry?: KpiEntry;
  icon: typeof Activity;
  isLoading: boolean;
  locale: string;
  tooltip: string;
  extraSubtitle?: string;
}

function BiKpiCard({ label, entry, icon: Icon, isLoading, locale, tooltip, extraSubtitle }: BiKpiCardProps) {
  const { t } = useLocale();
  const numLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = new Intl.NumberFormat(numLocale, { maximumFractionDigits: 2 });
  const isUnavailable = entry?.status === 'UNAVAILABLE';

  return (
    <Card className="border-border/80 bg-card shadow-xs transition-all hover:shadow-sm">
      <div className={cn('h-0.5 w-full', isUnavailable ? 'bg-amber-500/70' : 'bg-brand')} />
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
              <span title={isUnavailable && entry?.reason ? entry.reason : tooltip} className="cursor-help text-muted-foreground/70">
                <Info className="h-3.5 w-3.5" />
              </span>
            </div>
            {isLoading ? (
              <div className="mt-2.5 h-7 w-20 animate-pulse rounded bg-muted" />
            ) : isUnavailable ? (
              <div className="mt-2">
                <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400">
                  {t('analytics.unavailable')}
                </Badge>
              </div>
            ) : (
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-foreground">
                  {entry?.value != null ? nf.format(entry.value) : '—'}
                </span>
                {entry?.unit && entry.unit !== 'count' && entry.unit !== 'users' && entry.unit !== 'cards' && entry.unit !== 'panels' && (
                  <span className="text-[11px] text-muted-foreground">{entry.unit}</span>
                )}
              </div>
            )}
            {!isLoading && !isUnavailable && entry?.delta_pct != null && (
              <p className={cn('mt-1 text-[11px] font-medium', entry.delta_pct >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                {entry.delta_pct >= 0 ? '+' : ''}
                {nf.format(entry.delta_pct)}%
              </p>
            )}
            {extraSubtitle && <p className="mt-1 text-[11px] text-muted-foreground">{extraSubtitle}</p>}
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminAnalyticsPage() {
  const { t, locale, isRTL } = useLocale();
  const user = useAuthStore((s) => s.user);
  const allowed = canViewAnalytics(user?.role);

  const [filters, setFilters] = useState<AnalyticsFilterQuery>(INITIAL_FILTERS);
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [page, setPage] = useState(1);
  const [ordering, setOrdering] = useState('-created_at');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const numLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = useMemo(() => new Intl.NumberFormat(numLocale, { maximumFractionDigits: 2 }), [numLocale]);

  const filterOptionsQuery = useQuery({
    queryKey: ['admin-analytics-filters'],
    queryFn: () => analyticsApi.getFilters(),
    enabled: allowed,
    staleTime: 5 * 60 * 1000,
  });

  const overviewQuery = useQuery({
    queryKey: ['admin-analytics-overview', filters],
    queryFn: () => analyticsApi.getOverview(filters),
    enabled: allowed,
  });

  const trendsQuery = useQuery({
    queryKey: ['admin-analytics-trends', filters, granularity],
    queryFn: () => analyticsApi.getTrends({ ...filters, granularity }),
    enabled: allowed,
  });

  const appliancesQuery = useQuery({
    queryKey: ['admin-analytics-appliances', filters],
    queryFn: () => analyticsApi.getAppliances(filters),
    enabled: allowed,
  });

  const geographyQuery = useQuery({
    queryKey: ['admin-analytics-geography', filters],
    queryFn: () => analyticsApi.getGeography(filters),
    enabled: allowed,
  });

  const capacityQuery = useQuery({
    queryKey: ['admin-analytics-capacity', filters],
    queryFn: () => analyticsApi.getCapacity(filters),
    enabled: allowed,
  });

  const calculationsQuery = useQuery({
    queryKey: ['admin-analytics-calculations', filters, page, ordering],
    queryFn: () => analyticsApi.getCalculations({ ...filters, page, page_size: 10, ordering }),
    enabled: allowed,
  });

  const updateFilter = useCallback((key: keyof AnalyticsFilterQuery, value: string) => {
    setPage(1);
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'province_id') next.city_id = '';
      if (key === 'category_id') next.appliance_id = '';
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setPage(1);
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleExport = useCallback(async () => {
    try {
      setExportProgress(0);
      await analyticsApi.downloadExcel(filters, (pct) => setExportProgress(pct));
      toast.success(t('analytics.export_success'));
    } catch {
      toast.error(t('analytics.export_error'));
    } finally {
      setExportProgress(null);
    }
  }, [filters, t]);

  const toggleSort = useCallback((field: string) => {
    setPage(1);
    setOrdering((prev) => (prev === `-${field}` ? field : `-${field}`));
  }, []);

  const formatTrendDate = useCallback(
    (iso: string) => {
      const d = new Date(`${iso}T00:00:00`);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString(numLocale, { month: 'short', day: 'numeric', year: granularity === 'monthly' ? 'numeric' : undefined });
    },
    [numLocale, granularity],
  );

  const filterOpts = filterOptionsQuery.data;
  const visibleCities = useMemo(() => {
    if (!filterOpts) return [];
    if (!filters.province_id) return filterOpts.cities;
    return filterOpts.cities.filter((c) => c.province_id === filters.province_id);
  }, [filterOpts, filters.province_id]);

  const visibleAppliances = useMemo(() => {
    if (!filterOpts) return [];
    if (!filters.category_id) return filterOpts.appliances;
    return filterOpts.appliances.filter((a) => a.category_id === filters.category_id);
  }, [filterOpts, filters.category_id]);

  if (!allowed) {
    return (
      <div className="py-12">
        <ErrorState
          title={t('admin.permission_denied')}
          message={t('admin.permission_denied')}
        />
      </div>
    );
  }

  const kpis = overviewQuery.data?.kpis;
  const trendSeries = (trendsQuery.data?.series || []).map((pt) => ({
    ...pt,
    label: formatTrendDate(pt.date),
  }));

  const calcTotal = calculationsQuery.data?.count || 0;
  const totalPages = Math.max(1, Math.ceil(calcTotal / 10));

  const renderFiltersGrid = () => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.start_date')}</label>
        <input
          type="date"
          aria-label={t('analytics.start_date')}
          value={filters.start_date || ''}
          onChange={(e) => updateFilter('start_date', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.end_date')}</label>
        <input
          type="date"
          aria-label={t('analytics.end_date')}
          value={filters.end_date || ''}
          onChange={(e) => updateFilter('end_date', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.province')}</label>
        <select
          aria-label={t('analytics.province')}
          value={filters.province_id || ''}
          onChange={(e) => updateFilter('province_id', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {filterOpts?.provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {locale === 'en' && p.name_en ? p.name_en : p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.city')}</label>
        <select
          aria-label={t('analytics.city')}
          value={filters.city_id || ''}
          onChange={(e) => updateFilter('city_id', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {visibleCities.map((c) => (
            <option key={c.id} value={c.id}>
              {locale === 'en' && c.name_en ? c.name_en : c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.zone')}</label>
        <select
          aria-label={t('analytics.zone')}
          value={filters.zone_id || ''}
          onChange={(e) => updateFilter('zone_id', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {filterOpts?.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.display_name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.category')}</label>
        <select
          aria-label={t('analytics.category')}
          value={filters.category_id || ''}
          onChange={(e) => updateFilter('category_id', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {filterOpts?.categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {locale === 'en' && cat.name_en ? cat.name_en : cat.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.appliance')}</label>
        <select
          aria-label={t('analytics.appliance')}
          value={filters.appliance_id || ''}
          onChange={(e) => updateFilter('appliance_id', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {visibleAppliances.map((a) => (
            <option key={a.id} value={a.id}>
              {locale === 'en' && a.name_en ? a.name_en : a.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.panel_model')}</label>
        <select
          aria-label={t('analytics.panel_model')}
          value={filters.panel_model || ''}
          onChange={(e) => updateFilter('panel_model', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {filterOpts?.panel_models.map((pm) => (
            <option key={pm} value={pm}>
              {pm}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.system_type')}</label>
        <select
          aria-label={t('analytics.system_type')}
          value={filters.system_type || ''}
          onChange={(e) => updateFilter('system_type', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {filterOpts?.system_types.map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.battery_type')}</label>
        <select
          aria-label={t('analytics.battery_type')}
          value={filters.battery_type || ''}
          onChange={(e) => updateFilter('battery_type', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="">{t('analytics.all')}</option>
          {filterOpts?.battery_types.map((bt) => (
            <option key={bt.value} value={bt.value}>
              {bt.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('analytics.status')}</label>
        <select
          aria-label={t('analytics.status')}
          value={filters.status || 'all'}
          onChange={(e) => updateFilter('status', e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs"
        >
          <option value="all">{t('analytics.all')}</option>
          <option value="success">{t('analytics.status_success')}</option>
          <option value="failed">{t('analytics.status_failed')}</option>
        </select>
      </div>
      <div className="flex items-end">
        <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="h-9 w-full gap-1.5">
          <RotateCcw className="h-3.5 w-3.5" />
          {t('analytics.reset_filters')}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('analytics.title')}
        description={t('analytics.subtitle')}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 lg:hidden"
            onClick={() => setMobileFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t('analytics.filters')}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleExport}
            disabled={exportProgress !== null}
            className="gap-1.5 bg-brand text-white hover:bg-brand/90"
          >
            {exportProgress !== null ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('analytics.exporting')} {exportProgress > 0 ? `${exportProgress}%` : ''}
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                {t('analytics.export_excel')}
              </>
            )}
          </Button>
        </div>
      </PageHeader>

      {/* Shared Filters */}
      <Card className={cn('border-border/80 bg-card/80 backdrop-blur-md', !mobileFiltersOpen && 'hidden lg:block')}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Filter className="h-4 w-4 text-brand" />
            {t('analytics.filters')}
          </CardTitle>
        </CardHeader>
        <CardContent>{renderFiltersGrid()}</CardContent>
      </Card>

      {/* Overview Error */}
      {overviewQuery.isError && (
        <ErrorState
          title={t('analytics.title')}
          message={t('admin.server_connection_failed')}
          action={{ label: t('admin.try_again'), onClick: () => overviewQuery.refetch() }}
        />
      )}

      {/* 12 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <BiKpiCard label={t('analytics.kpi_total_calcs')} entry={kpis?.total_calculations} icon={Activity} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_total_calcs')} />
        <BiKpiCard label={t('analytics.kpi_success_calcs')} entry={kpis?.successful_calculations} icon={CheckCircle2} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_success_calcs')} />
        <BiKpiCard label={t('analytics.kpi_failed_calcs')} entry={kpis?.failed_calculations} icon={XCircle} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_failed_calcs')} />
        <BiKpiCard label={t('analytics.kpi_completion_rate')} entry={kpis?.completion_rate} icon={ShieldAlert} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_completion_rate')} />
        <BiKpiCard label={t('analytics.kpi_registered_users')} entry={kpis?.registered_calculator_users} icon={Users} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_registered_users')} />
        <BiKpiCard
          label={t('analytics.kpi_active_users')}
          entry={kpis?.active_calculator_users}
          icon={Users}
          isLoading={overviewQuery.isLoading}
          locale={locale}
          tooltip={t('analytics.tooltip_active_users')}
          extraSubtitle={
            kpis?.active_calculator_users?.anonymous_sessions_count != null
              ? `${nf.format(kpis.active_calculator_users.anonymous_sessions_count)} ${t('analytics.anon_sessions')}`
              : undefined
          }
        />
        <BiKpiCard label={t('analytics.kpi_avg_consumption')} entry={kpis?.avg_daily_consumption_wh} icon={Zap} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_avg_consumption')} />
        <BiKpiCard label={t('analytics.kpi_avg_pv')} entry={kpis?.avg_pv_capacity_kw} icon={Sun} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_avg_pv')} />
        <BiKpiCard label={t('analytics.kpi_avg_panels')} entry={kpis?.avg_panel_count} icon={Layers} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_avg_panels')} />
        <BiKpiCard label={t('analytics.kpi_avg_battery')} entry={kpis?.avg_battery_capacity_ah} icon={Battery} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_avg_battery')} />
        <BiKpiCard label={t('analytics.kpi_cards_created')} entry={kpis?.energy_cards_created} icon={Award} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_cards_created')} />
        <BiKpiCard label={t('analytics.kpi_cards_public')} entry={kpis?.energy_cards_public} icon={Globe2} isLoading={overviewQuery.isLoading} locale={locale} tooltip={t('analytics.tooltip_cards_public')} />
      </div>

      {/* Trends Chart */}
      <ChartCard
        title={t('analytics.trends_title')}
        description={t('analytics.trends_desc')}
        isLoading={trendsQuery.isLoading}
        error={trendsQuery.error}
        onRetry={() => trendsQuery.refetch()}
        isEmpty={!trendsQuery.isLoading && !trendsQuery.error && trendSeries.length === 0}
        emptyMessage={t('analytics.no_data')}
        headerAction={
          <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
            {(['daily', 'weekly', 'monthly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  granularity === g ? 'bg-brand text-white shadow-xs' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t(`analytics.granularity_${g}`)}
              </button>
            ))}
          </div>
        }
      >
        <div className="h-[280px] w-full" dir="ltr">
          <ResponsiveContainer width="100%" height={280} minWidth={0} initialDimension={{ width: 520, height: 280 }}>
            <AreaChart data={trendSeries} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} reversed={isRTL} />
              <YAxis tickFormatter={(v: number) => nf.format(v)} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} width={40} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="calculations" name={t('analytics.series_calculations')} stroke="#065F46" fill="#065F46" fillOpacity={0.18} strokeWidth={2} isAnimationActive={false} />
              <Area type="monotone" dataKey="new_calculator_users" name={t('analytics.series_new_users')} stroke="#0284C7" fill="#0284C7" fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
              <Area type="monotone" dataKey="energy_cards_created" name={t('analytics.series_cards')} stroke="#D97706" fill="#D97706" fillOpacity={0.1} strokeWidth={2} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Appliances & Consumption Patterns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title={t('analytics.top_appliances')}
          description={
            appliancesQuery.data
              ? `${t('analytics.appliances_desc')} · ${nf.format(appliancesQuery.data.snapshot_coverage.records_with_snapshot)} ${t('analytics.records_with_snapshot')} / ${nf.format(appliancesQuery.data.snapshot_coverage.records_without_snapshot)} ${t('analytics.records_without_snapshot')}`
              : t('analytics.appliances_desc')
          }
          isLoading={appliancesQuery.isLoading}
          error={appliancesQuery.error}
          onRetry={() => appliancesQuery.refetch()}
          isEmpty={!appliancesQuery.isLoading && !appliancesQuery.error && (appliancesQuery.data?.top_appliances.length ?? 0) === 0}
          emptyMessage={t('analytics.no_data')}
        >
          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height={260} minWidth={0} initialDimension={{ width: 460, height: 260 }}>
              <BarChart data={(appliancesQuery.data?.top_appliances || []).slice(0, 8)} margin={{ top: 8, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} reversed={isRTL} />
                <YAxis tickFormatter={(v: number) => nf.format(v)} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} width={40} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="usage_count" name={t('analytics.series_calculations')} fill="#065F46" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title={t('analytics.category_share')}
          description={t('analytics.appliances_desc')}
          isLoading={appliancesQuery.isLoading}
          error={appliancesQuery.error}
          onRetry={() => appliancesQuery.refetch()}
          isEmpty={!appliancesQuery.isLoading && !appliancesQuery.error && (appliancesQuery.data?.category_share.length ?? 0) === 0}
          emptyMessage={t('analytics.no_data')}
        >
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-[240px] w-full sm:w-1/2" dir="ltr">
              <ResponsiveContainer width="100%" height={240} minWidth={0} initialDimension={{ width: 240, height: 240 }}>
                <PieChart>
                  <Pie
                    data={appliancesQuery.data?.category_share || []}
                    dataKey="total_energy_wh"
                    nameKey="category_name"
                    innerRadius={50}
                    outerRadius={85}
                    isAnimationActive={false}
                  >
                    {(appliancesQuery.data?.category_share || []).map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip unitSuffix="Wh" />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full space-y-2 sm:w-1/2">
              {(appliancesQuery.data?.category_share || []).slice(0, 6).map((cat, idx) => (
                <div key={cat.category_id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 truncate">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                    <span className="truncate">{cat.category_name}</span>
                  </span>
                  <span className="font-mono font-semibold">{nf.format(cat.energy_share_pct)}%</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Geography & Capacity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title={t('analytics.geography_title')}
          description={t('analytics.geography_desc')}
          isLoading={geographyQuery.isLoading}
          error={geographyQuery.error}
          onRetry={() => geographyQuery.refetch()}
          isEmpty={!geographyQuery.isLoading && !geographyQuery.error && (geographyQuery.data?.by_province.length ?? 0) === 0}
          emptyMessage={t('analytics.no_data')}
        >
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 text-start font-medium">{t('analytics.by_province')}</th>
                    <th className="py-2 text-start font-medium">{t('analytics.series_calculations')}</th>
                    <th className="py-2 text-start font-medium">{t('analytics.col_energy')}</th>
                    <th className="py-2 text-start font-medium">{t('analytics.col_pv')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(geographyQuery.data?.by_province || []).slice(0, 8).map((row, idx) => (
                    <tr key={idx} className="border-b border-border/50">
                      <td className="py-2 font-medium">{row.province}</td>
                      <td className="py-2 font-mono">{nf.format(row.calculations_count)}</td>
                      <td className="py-2 font-mono">{row.avg_daily_consumption_wh != null ? nf.format(row.avg_daily_consumption_wh) : '—'}</td>
                      <td className="py-2 font-mono">{row.avg_pv_capacity_kw != null ? nf.format(row.avg_pv_capacity_kw) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">{t('analytics.by_zone')}</p>
              <div className="flex flex-wrap gap-2">
                {(geographyQuery.data?.by_zone || []).map((z, idx) => (
                  <Badge key={idx} variant={z.zone_status === 'UNRESOLVED' ? 'outline' : 'secondary'} className="gap-1.5 text-xs">
                    <span>{z.zone_name}</span>
                    <span className="font-mono font-bold">{nf.format(z.calculations_count)}</span>
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title={t('analytics.capacity_title')}
          description={t('analytics.capacity_desc')}
          isLoading={capacityQuery.isLoading}
          error={capacityQuery.error}
          onRetry={() => capacityQuery.refetch()}
          isEmpty={!capacityQuery.isLoading && !capacityQuery.error && (capacityQuery.data?.pv_capacity_distribution.length ?? 0) === 0}
          emptyMessage={t('analytics.no_data')}
        >
          <div className="space-y-4">
            <div className="h-[200px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height={200} minWidth={0} initialDimension={{ width: 460, height: 200 }}>
                <BarChart data={capacityQuery.data?.pv_capacity_distribution || []} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} reversed={isRTL} />
                  <YAxis tickFormatter={(v: number) => nf.format(v)} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} width={36} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name={t('analytics.series_calculations')} fill="#10B981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="mb-1.5 font-semibold text-muted-foreground">{t('analytics.voltage_dist')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(capacityQuery.data?.system_voltage_distribution || []).map((v) => (
                    <Badge key={v.label} variant="outline" className="font-mono">
                      {v.label}: {nf.format(v.count)}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-semibold text-muted-foreground">{t('analytics.panel_model_dist')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(capacityQuery.data?.panel_model_distribution || []).map((pm) => (
                    <Badge key={pm.label} variant="outline" className="font-mono">
                      {pm.label}: {nf.format(pm.count)}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Calculations Report Table */}
      <Card className="border-border/80 bg-card shadow-xs">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">{t('analytics.table_title')}</CardTitle>
              <CardDescription className="text-xs">{t('analytics.table_desc')}</CardDescription>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              {t('analytics.total_records')}: {nf.format(calcTotal)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {calculationsQuery.isLoading ? (
            <div className="p-5">
              <TableLoading />
            </div>
          ) : calculationsQuery.isError ? (
            <div className="p-6">
              <ErrorState
                title={t('analytics.table_title')}
                message={t('admin.server_connection_failed')}
                action={{ label: t('admin.try_again'), onClick: () => calculationsQuery.refetch() }}
              />
            </div>
          ) : (calculationsQuery.data?.results.length ?? 0) === 0 ? (
            <div className="p-8">
              <EmptyState title={t('analytics.no_data')} message="" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-muted-foreground">
                      <th className="px-4 py-3 text-start font-medium">
                        <button type="button" onClick={() => toggleSort('created_at')} className="inline-flex items-center gap-1 hover:text-foreground">
                          {t('analytics.col_date')}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_city')}</th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_province')}</th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_appliances')}</th>
                      <th className="px-4 py-3 text-start font-medium">
                        <button type="button" onClick={() => toggleSort('daily_consumption')} className="inline-flex items-center gap-1 hover:text-foreground">
                          {t('analytics.col_energy')}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 text-start font-medium">
                        <button type="button" onClick={() => toggleSort('panel_capacity')} className="inline-flex items-center gap-1 hover:text-foreground">
                          {t('analytics.col_pv')}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_panels')}</th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_battery')}</th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_system')}</th>
                      <th className="px-4 py-3 text-start font-medium">{t('analytics.col_status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculationsQuery.data?.results.map((row) => (
                      <tr key={row.id} className="border-b border-border/50 hover:bg-muted/20">
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono">{row.created_at}</td>
                        <td className="px-4 py-2.5">{row.city}</td>
                        <td className="px-4 py-2.5">{row.province}</td>
                        <td className="px-4 py-2.5 font-mono">{nf.format(row.appliance_count)}</td>
                        <td className="px-4 py-2.5 font-mono">{nf.format(row.daily_consumption_wh)}</td>
                        <td className="px-4 py-2.5 font-mono">{nf.format(row.panel_capacity_kw)}</td>
                        <td className="px-4 py-2.5 font-mono">{nf.format(row.panel_count)}</td>
                        <td className="px-4 py-2.5 font-mono">{nf.format(row.battery_capacity_ah)}</td>
                        <td className="px-4 py-2.5">{row.system_type}</td>
                        <td className="px-4 py-2.5">
                          <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                            {t('analytics.status_success')}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-border/60 px-4 py-3 text-xs">
                <span className="text-muted-foreground">
                  {t('analytics.page')} {nf.format(page)} {t('analytics.of')} {nf.format(totalPages)}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    {t('analytics.prev_page')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t('analytics.next_page')}
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
