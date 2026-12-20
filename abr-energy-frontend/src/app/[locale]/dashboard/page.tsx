'use client';
import { useState, useEffect } from 'react';
import {
  Calculator,
  Bell,
  User,
  Zap,
  TrendingUp,
  Sun,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader, EmptyState } from '@/components/shared';
import { KpiCard } from '@/components/dashboard/KpiCard';
import {
  CustomerCalculationsChart,
  StatusDonutChart,
  type DonutSegment,
} from '@/components/dashboard/charts';
import { useAuthStore } from '@/stores/auth-store';
import { useCalcHistory, useNotifications, useUnreadCount } from '@/hooks/use-api';
import { useLocale, LocalizedLink } from '@/i18n';
import { energyCardApi, type GamificationProgress } from '@/api/calculator';
import { GamificationPanel } from '@/components/calculator/GamificationPanel';
import type { CalculationHistory } from '@/types';

const SYSTEM_COLORS = ['#065F46', '#0F172A', '#D97706', '#2563EB', '#64748B'];

export default function DashboardPage() {
  const { t, locale, isRTL } = useLocale();
  const user = useAuthStore((s) => s.user);
  const historyQuery = useCalcHistory();
  const notificationsQuery = useNotifications();
  const unreadQuery = useUnreadCount();
  const [gamificationProgress, setGamificationProgress] = useState<GamificationProgress | null>(null);

  useEffect(() => {
    energyCardApi
      .getGamificationProgress()
      .then((res) => setGamificationProgress(res))
      .catch(() => {});
  }, []);

  const calculations: CalculationHistory[] = Array.isArray(historyQuery.data?.results)
    ? historyQuery.data.results
    : [];

  const notifications: Record<string, unknown>[] = Array.isArray(notificationsQuery.data?.results)
    ? notificationsQuery.data.results
    : Array.isArray(notificationsQuery.data)
      ? notificationsQuery.data
      : [];

  const unreadCount =
    typeof unreadQuery.data?.count === 'number'
      ? unreadQuery.data.count
      : notifications.filter((n) => !n.is_read).length;

  const dateLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const ArrowIcon = isRTL ? ArrowDownLeft : ArrowUpRight;

  // Real averages derived strictly from saved CalculationHistory records
  const avgConsumption =
    calculations.length > 0
      ? Number(
          (
            calculations.reduce((sum, c) => sum + (Number(c.daily_consumption) || 0), 0) /
            calculations.length
          ).toFixed(1),
        )
      : null;

  const positiveRoiRecords = calculations.filter((c) => Number(c.roi_years) > 0);
  const avgRoi =
    positiveRoiRecords.length > 0
      ? Number(
          (
            positiveRoiRecords.reduce((sum, c) => sum + Number(c.roi_years), 0) /
            positiveRoiRecords.length
          ).toFixed(1),
        )
      : null;

  const pvRecords = calculations.filter((c) => Number(c.actual_array_capacity_kw) > 0);
  const avgPvCapacity =
    pvRecords.length > 0
      ? Number(
          (
            pvRecords.reduce((sum, c) => sum + Number(c.actual_array_capacity_kw), 0) /
            pvRecords.length
          ).toFixed(2),
        )
      : null;

  // Real distribution by system_type
  const systemTypeMap = new Map<string, number>();
  for (const c of calculations) {
    const key = c.system_type || 'other';
    systemTypeMap.set(key, (systemTypeMap.get(key) ?? 0) + 1);
  }
  const systemTypeSegments: DonutSegment[] = Array.from(systemTypeMap.entries()).map(
    ([name, value], idx) => ({
      name,
      value,
      color: SYSTEM_COLORS[idx % SYSTEM_COLORS.length],
    }),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          user?.full_name
            ? `${t('admin.welcome_back')}${locale === 'en' ? ', ' : '، '}${user.full_name}`
            : t('dashboard.title')
        }
        description={t('dashboard.welcome_subtitle')}
      >
        <LocalizedLink href="/calculator">
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-brand-strong">
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>{t('dashboard.new_calculation')}</span>
          </Button>
        </LocalizedLink>
      </PageHeader>

      {/* Customer KPI Strip */}
      <section aria-label={t('dashboard.overview')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label={t('dashboard.saved_calculations')}
            value={historyQuery.data?.count ?? calculations.length}
            href="/dashboard/calculations"
            icon={Calculator}
            tone="brand"
            isLoading={historyQuery.isLoading}
            error={historyQuery.error}
            onRetry={() => {
              void historyQuery.refetch();
            }}
          />
          <KpiCard
            label={t('dashboard.avg_daily_consumption')}
            value={avgConsumption != null ? `${avgConsumption} kWh` : '—'}
            icon={Zap}
            tone="navy"
            isLoading={historyQuery.isLoading}
          />
          <KpiCard
            label={avgRoi != null ? t('dashboard.avg_roi_years') : t('dashboard.avg_pv_capacity')}
            value={
              avgRoi != null
                ? `${avgRoi} ${t('dashboard.years_unit')}`
                : avgPvCapacity != null
                  ? `${avgPvCapacity} kW`
                  : '—'
            }
            icon={TrendingUp}
            tone="default"
            isLoading={historyQuery.isLoading}
          />
          <KpiCard
            label={t('dashboard.unread_notifications')}
            value={unreadCount}
            href="/dashboard/notifications"
            icon={Bell}
            tone={unreadCount > 0 ? 'warning' : 'default'}
            isLoading={unreadQuery.isLoading && notificationsQuery.isLoading}
          />
        </div>
      </section>

      {/* Calculation Analytics */}
      <section aria-label={t('dashboard.calculation_analytics')}>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <CustomerCalculationsChart
              calculations={calculations}
              isLoading={historyQuery.isLoading}
              error={historyQuery.error}
              onRetry={() => {
                void historyQuery.refetch();
              }}
            />
          </div>
          <div className="xl:col-span-4">
            <StatusDonutChart
              title={t('dashboard.system_distribution')}
              segments={systemTypeSegments}
              isLoading={historyQuery.isLoading}
              error={historyQuery.error}
              onRetry={() => {
                void historyQuery.refetch();
              }}
            />
          </div>
        </div>
      </section>

      {/* Recent Calculations & Account / Notifications */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="border-border/80 bg-card shadow-xs lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
            <CardTitle className="font-heading text-base font-semibold">
              {t('dashboard.recent_calculations')}
            </CardTitle>
            <LocalizedLink
              href="/dashboard/calculations"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span>{t('dashboard.view_all')}</span>
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </LocalizedLink>
          </CardHeader>
          <CardContent className="pt-3">
            {calculations.length === 0 ? (
              <EmptyState
                className="py-10"
                title={t('dashboard.no_calculations_yet')}
                message=""
                action={{
                  label: t('dashboard.new_calculation'),
                  onClick: () => {
                    window.location.href = `/${locale}/calculator`;
                  },
                }}
              />
            ) : (
              <div className="divide-y divide-border/60">
                {calculations.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          {c.city || t('dashboard.city_unspecified')}
                        </span>
                        <Badge variant="outline" className="text-[11px]">
                          {c.system_type ? t(`calculator.${c.system_type}`) : '—'}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {new Date(c.created_at).toLocaleDateString(dateLocale)}
                      </p>
                    </div>
                    <div className="text-end font-mono">
                      <p className="text-sm font-semibold text-foreground tabular-nums" dir="ltr">
                        {c.daily_consumption} kWh/day
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {Number(c.roi_years) > 0
                          ? `${c.roi_years} ${t('dashboard.years_unit')}`
                          : c.panel_count && c.actual_array_capacity_kw
                            ? `${c.panel_count} × / ${c.actual_array_capacity_kw} kW`
                            : '—'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5 lg:col-span-5">
          <Card className="border-border/80 bg-card shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
              <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
                <User className="h-4 w-4 text-primary" aria-hidden="true" />
                {t('dashboard.account_summary')}
              </CardTitle>
              <LocalizedLink
                href="/dashboard/profile"
                className="text-xs font-medium text-primary hover:underline"
              >
                {t('dashboard.edit_profile')}
              </LocalizedLink>
            </CardHeader>
            <CardContent className="space-y-2 pt-4 text-sm">
              <p className="font-semibold text-foreground">{user?.full_name || '—'}</p>
              <p className="font-mono text-xs text-muted-foreground">{user?.email}</p>
              {user?.phone_number && (
                <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                  {user.phone_number}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/60 pb-3">
              <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
                <Bell className="h-4 w-4 text-amber-600" aria-hidden="true" />
                {t('dashboard.notifications')}
              </CardTitle>
              <LocalizedLink
                href="/dashboard/notifications"
                className="text-xs font-medium text-primary hover:underline"
              >
                {t('dashboard.view_all')}
              </LocalizedLink>
            </CardHeader>
            <CardContent className="pt-3">
              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  {t('dashboard.no_notifications')}
                </p>
              ) : (
                <ul className="divide-y divide-border/60">
                  {notifications.slice(0, 3).map((n) => (
                    <li key={String(n.id)} className="py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-foreground">{String(n.title ?? '')}</p>
                        {!n.is_read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {String(n.message ?? '')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Gamification: Level, Points & Achievements in User Account */}
      {gamificationProgress && <GamificationPanel progress={gamificationProgress} />}
    </div>
  );
}
