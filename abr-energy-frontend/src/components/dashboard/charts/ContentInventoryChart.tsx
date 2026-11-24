'use client';

import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ChartCard } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';
import { useLocale } from '@/i18n';
import type { DashboardOverview } from '@/api';

interface ContentInventoryChartProps {
  overview: DashboardOverview | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

type SeriesKey = 'active' | 'draft' | 'other';

export function ContentInventoryChart({
  overview,
  isLoading,
  error,
  onRetry,
}: ContentInventoryChartProps) {
  const { t, locale, isRTL } = useLocale();
  const [hiddenSeries, setHiddenSeries] = useState<Record<SeriesKey, boolean>>({
    active: false,
    draft: false,
    other: false,
  });

  const numLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = new Intl.NumberFormat(numLocale);

  const data = overview
    ? [
        {
          name: t('admin.products'),
          active: overview.products.published,
          draft: overview.products.draft,
          other: overview.products.archived,
        },
        {
          name: t('admin.product_categories'),
          active: overview.product_categories.active,
          draft: 0,
          other: overview.product_categories.inactive,
        },
        {
          name: t('admin.articles'),
          active: overview.articles.published,
          draft: overview.articles.draft,
          other: overview.articles.scheduled,
        },
        {
          name: t('admin.services'),
          active: overview.services.active,
          draft: 0,
          other: overview.services.inactive,
        },
        {
          name: t('admin.projects'),
          active: overview.projects.featured,
          draft: 0,
          other: Math.max(0, overview.projects.total - overview.projects.featured),
        },
      ]
    : [];

  const totalCount = data.reduce((sum, row) => sum + row.active + row.draft + row.other, 0);

  const toggleSeries = (key: SeriesKey) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const seriesMeta: { key: SeriesKey; label: string; color: string }[] = [
    { key: 'active', label: `${t('admin.published_label')} / ${t('admin.active_label')}`, color: '#065F46' },
    { key: 'draft', label: t('admin.status_draft'), color: '#D97706' },
    { key: 'other', label: `${t('admin.scheduled')} / ${t('admin.other_label')}`, color: '#0F172A' },
  ];

  return (
    <ChartCard
      title={t('admin.platform_inventory_chart')}
      description={t('admin.platform_inventory_desc')}
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={!isLoading && !error && totalCount === 0}
      headerAction={
        <div className="flex flex-wrap items-center gap-2">
          {seriesMeta.map((s) => {
            const isHidden = hiddenSeries[s.key];
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSeries(s.key)}
                aria-pressed={!isHidden}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-opacity ${
                  isHidden
                    ? 'border-border/60 bg-muted/40 text-muted-foreground opacity-50'
                    : 'border-border bg-background text-foreground hover:bg-muted/50'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      }
    >
      <div className="h-[270px] w-full" dir="ltr">
        <ResponsiveContainer width="100%" height={270} minWidth={0} initialDimension={{ width: 520, height: 270 }}>
          <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 8 }} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
              reversed={isRTL}
            />
            <YAxis
              allowDecimals={false}
              tickFormatter={(v: number) => nf.format(v)}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
              content={<ChartTooltip />}
            />
            {!hiddenSeries.active && (
              <Bar
                dataKey="active"
                name={`${t('admin.published_label')} / ${t('admin.active_label')}`}
                stackId="inventory"
                fill="#065F46"
                radius={[0, 0, 0, 0]}
              />
            )}
            {!hiddenSeries.draft && (
              <Bar
                dataKey="draft"
                name={t('admin.status_draft')}
                stackId="inventory"
                fill="#D97706"
                radius={[0, 0, 0, 0]}
              />
            )}
            {!hiddenSeries.other && (
              <Bar
                dataKey="other"
                name={`${t('admin.scheduled')} / ${t('admin.other_label')}`}
                stackId="inventory"
                fill="#0F172A"
                radius={[4, 4, 0, 0]}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
