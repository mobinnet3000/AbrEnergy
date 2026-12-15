'use client';

import React, { useMemo } from 'react';
import { useLocale } from '@/i18n';
import type { SelectedAppliance, LiveConsumptionMetrics, CategoryBreakdown } from './types';
import { Zap, Layers, Cpu, Flame, TrendingUp, PieChart } from 'lucide-react';

interface LiveEnergySummaryProps {
  appliances: SelectedAppliance[];
  className?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  lighting: '#F59E0B',
  refrigeration: '#06B6D4',
  'cooling-heating': '#3B82F6',
  'display-audio': '#8B5CF6',
  'computers-it': '#10B981',
  'kitchen-home': '#EC4899',
  'pumps-machinery': '#F97316',
  other: '#64748B',
};

export function LiveEnergySummary({ appliances, className = '' }: LiveEnergySummaryProps) {
  const { t } = useLocale();
  const otherCategoryLabel = t('calculator.other_category');

  const metrics: LiveConsumptionMetrics = useMemo(() => {
    let totalPhysicalCount = 0;
    let totalWh = 0;
    const catMap: Record<string, { name: string; wh: number; count: number }> = {};
    const appMap: Array<{ name: string; wh: number; quantity: number }> = [];

    appliances.forEach((app) => {
      if (app.isActive === false) return;
      const qty = app.quantity || 1;
      const hours = app.usage_hours || 0;
      const power = app.power_w || 0;
      const energy = Math.round(power * qty * hours);

      totalPhysicalCount += qty;
      totalWh += energy;

      const cSlug = app.categorySlug || 'other';
      if (!catMap[cSlug]) {
        catMap[cSlug] = { name: app.categoryName || otherCategoryLabel, wh: 0, count: 0 };
      }
      catMap[cSlug].wh += energy;
      catMap[cSlug].count += qty;

      const appLabel = app.variantName ? `${app.name} (${app.variantName})` : app.name;
      appMap.push({ name: appLabel, wh: energy, quantity: qty });
    });

    const totalKwh = totalWh / 1000;

    const categoryBreakdowns: CategoryBreakdown[] = Object.keys(catMap)
      .map((slug) => {
        const c = catMap[slug];
        const pct = totalWh > 0 ? (c.wh / totalWh) * 100 : 0;
        return {
          slug,
          name: c.name,
          totalWh: c.wh,
          totalKwh: parseFloat((c.wh / 1000).toFixed(2)),
          percentage: parseFloat(pct.toFixed(1)),
          applianceCount: c.count,
          color: CATEGORY_COLORS[slug] || '#10B981',
        };
      })
      .sort((a, b) => b.totalWh - a.totalWh);

    const topConsumers = appMap
      .sort((a, b) => b.wh - a.wh)
      .slice(0, 4)
      .map((item) => ({
        name: item.name,
        wh: item.wh,
        kwh: parseFloat((item.wh / 1000).toFixed(2)),
        percentage: totalWh > 0 ? parseFloat(((item.wh / totalWh) * 100).toFixed(1)) : 0,
        quantity: item.quantity,
      }));

    const activeCount = appliances.filter((app) => app.isActive !== false).length;

    return {
      totalTypesCount: activeCount,
      totalPhysicalCount,
      totalWh,
      totalKwh: parseFloat(totalKwh.toFixed(2)),
      categoryBreakdowns,
      topConsumers,
    };
  }, [appliances, otherCategoryLabel]);

  return (
    <div className={`space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Zap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-heading text-sm font-bold text-foreground truncate">
              {t('calculator.live_summary_title')}
            </h3>
            <p className="text-[11px] text-muted-foreground truncate">
              {t('calculator.live_summary_subtitle')}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
          {t('calculator.live_badge')}
        </span>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface-subtle/50 p-3 text-center">
          <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-md bg-brand-soft text-primary">
            <Layers className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono text-base font-bold text-foreground tabular-nums-tech" dir="ltr">
            {metrics.totalTypesCount}
          </p>
          <p className="text-[11px] text-muted-foreground">{t('calculator.kpi_appliance_types')}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface-subtle/50 p-3 text-center">
          <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Cpu className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono text-base font-bold text-foreground tabular-nums-tech" dir="ltr">
            {metrics.totalPhysicalCount}
          </p>
          <p className="text-[11px] text-muted-foreground">{t('calculator.kpi_physical_count')}</p>
        </div>

        <div className="rounded-xl border border-primary/20 bg-brand-soft/70 p-3 text-center">
          <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Zap className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono text-base font-bold text-primary tabular-nums-tech" dir="ltr">
            {metrics.totalWh.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] font-semibold text-primary">{t('calculator.kpi_wh_day')}</p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center">
          <div className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-md bg-emerald-600 text-white">
            <TrendingUp className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums-tech" dir="ltr">
            {metrics.totalKwh.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{t('calculator.kpi_kwh_day')}</p>
        </div>
      </div>

      {/* Breakdown by Category */}
      {metrics.categoryBreakdowns.length > 0 && (
        <div className="rounded-xl border border-border bg-surface-subtle/40 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground">
            <div className="flex items-center gap-1.5">
              <PieChart className="h-3.5 w-3.5 text-primary" />
              <span>{t('calculator.category_breakdown')}:</span>
            </div>
          </div>

          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-border/60">
            {metrics.categoryBreakdowns.map((cat) => (
              <div
                key={cat.slug}
                style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                className="h-full transition-all duration-500"
                title={`${cat.name}: ${cat.percentage}% (${cat.totalKwh} kWh/day)`}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] sm:grid-cols-3">
            {metrics.categoryBreakdowns.map((cat) => (
              <div key={cat.slug} className="flex items-center justify-between gap-1.5 rounded bg-background/80 px-2 py-1 border border-border/50">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="truncate text-muted-foreground">{cat.name}</span>
                </div>
                <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums-tech shrink-0" dir="ltr">
                  <span className="font-bold text-foreground">{cat.percentage}%</span>
                  <span className="text-muted-foreground">({cat.totalKwh}k)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Consuming Appliances */}
      {metrics.topConsumers.length > 0 && (
        <div className="rounded-xl border border-border bg-surface-subtle/40 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            <span>{t('calculator.top_consumers')}:</span>
          </div>

          <div className="space-y-1.5">
            {metrics.topConsumers.map((item, idx) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg bg-background px-2.5 py-1.5 text-xs border border-border/50"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-[10px] font-mono font-bold text-muted-foreground">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-foreground truncate">{item.name}</span>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                    (×{item.quantity})
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums-tech shrink-0" dir="ltr">
                  <span className="font-bold text-primary">{item.wh.toLocaleString('en-US')} Wh/d</span>
                  <span className="rounded bg-brand-soft px-1.5 py-0.2 text-[10px] text-primary">
                    {item.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
