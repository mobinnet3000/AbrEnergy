'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { ChartCard } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';
import { useLocale } from '@/i18n';
import type { DashboardOverview } from '@/api';

interface MediaInventoryChartProps {
  overview: DashboardOverview | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function MediaInventoryChart({
  overview,
  isLoading,
  error,
  onRetry,
}: MediaInventoryChartProps) {
  const { t, locale, isRTL } = useLocale();
  const numLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = new Intl.NumberFormat(numLocale);

  const data = overview
    ? [
        { name: t('admin.media_images_count'), count: overview.media.images, color: '#065F46' },
        { name: t('admin.media_documents_count'), count: overview.media.documents, color: '#0F172A' },
        { name: t('admin.gallery_images_count'), count: overview.gallery.images, color: '#D97706' },
        { name: t('admin.product_documents_count'), count: overview.documents.total, color: '#475569' },
      ]
    : [];

  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <ChartCard
      title={t('admin.media_inventory_chart')}
      description={t('admin.media_inventory_desc')}
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={!isLoading && !error && total === 0}
    >
      <div className="h-[240px] w-full" dir="ltr">
        <ResponsiveContainer width="100%" height={240} minWidth={0} initialDimension={{ width: 420, height: 240 }}>
          <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 8 }} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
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
              width={36}
            />
            <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.45 }} content={<ChartTooltip />} />
            <Bar dataKey="count" name={t('admin.total_items')} radius={[6, 6, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
