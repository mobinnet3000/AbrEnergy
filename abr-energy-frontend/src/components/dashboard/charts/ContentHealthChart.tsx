'use client';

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

interface ContentHealthChartProps {
  overview: DashboardOverview | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function ContentHealthChart({
  overview,
  isLoading,
  error,
  onRetry,
}: ContentHealthChartProps) {
  const { t, locale } = useLocale();
  const numLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = new Intl.NumberFormat(numLocale);

  const pTotal = overview?.products.total ?? 0;
  const aTotal = overview?.articles.total ?? 0;

  const data = overview
    ? [
        {
          name: t('admin.products_with_image'),
          complete: Math.max(0, pTotal - overview.products.without_image),
          incomplete: overview.products.without_image,
        },
        {
          name: t('admin.products_with_doc'),
          complete: Math.max(0, pTotal - overview.products.without_document),
          incomplete: overview.products.without_document,
        },
        {
          name: t('admin.products_with_seo'),
          complete: Math.max(0, pTotal - overview.products.without_seo_title),
          incomplete: overview.products.without_seo_title,
        },
        {
          name: t('admin.articles_with_cover'),
          complete: Math.max(0, aTotal - overview.articles.without_cover),
          incomplete: overview.articles.without_cover,
        },
      ]
    : [];

  const isEmpty = !isLoading && !error && pTotal === 0 && aTotal === 0;

  return (
    <ChartCard
      title={t('admin.content_health_chart')}
      description={t('admin.content_health_desc')}
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={isEmpty}
      headerAction={
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#065F46]" aria-hidden="true" />
            {t('admin.complete')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" aria-hidden="true" />
            {t('admin.incomplete')}
          </span>
        </div>
      }
    >
      <div className="h-[240px] w-full" dir="ltr">
        <ResponsiveContainer width="100%" height={240} minWidth={0} initialDimension={{ width: 420, height: 240 }}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }} barSize={20}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
            <XAxis
              type="number"
              allowDecimals={false}
              tickFormatter={(v: number) => nf.format(v)}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={135}
              tick={{ fontSize: 11, fill: 'var(--foreground)' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.45 }} content={<ChartTooltip />} />
            <Bar dataKey="complete" name={t('admin.complete')} stackId="health" fill="#065F46" />
            <Bar
              dataKey="incomplete"
              name={t('admin.incomplete')}
              stackId="health"
              fill="#D97706"
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
