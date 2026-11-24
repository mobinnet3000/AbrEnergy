'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ChartCard } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';
import { useLocale } from '@/i18n';
import type { CalculationHistory } from '@/types';

interface CustomerCalculationsChartProps {
  calculations: CalculationHistory[];
  isLoading: boolean;
  error?: unknown;
  onRetry?: () => void;
}

export function CustomerCalculationsChart({
  calculations,
  isLoading,
  error,
  onRetry,
}: CustomerCalculationsChartProps) {
  const { t, locale, isRTL } = useLocale();
  const dateLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const nf = new Intl.NumberFormat(dateLocale);

  const sorted = [...calculations]
    .filter((c) => c && c.daily_consumption != null && Number.isFinite(Number(c.daily_consumption)))
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-12);

  const data = sorted.map((c) => {
    const d = new Date(c.created_at);
    const label = Number.isNaN(d.getTime())
      ? c.city
      : `${d.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })} · ${c.city}`;
    return {
      label,
      daily_consumption: Number(c.daily_consumption),
      roi_years: Number(c.roi_years) || 0,
    };
  });

  return (
    <ChartCard
      title={t('dashboard.calculation_analytics')}
      description={t('dashboard.calculation_analytics_desc')}
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={!isLoading && !error && data.length === 0}
      emptyMessage={t('dashboard.no_calculations_yet')}
    >
      <div className="h-[250px] w-full" dir="ltr">
        <ResponsiveContainer width="100%" height={250} minWidth={0} initialDimension={{ width: 520, height: 250 }}>
          <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
            <defs>
              <linearGradient id="abrCalcConsumptionGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#065F46" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#065F46" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
              reversed={isRTL}
            />
            <YAxis
              tickFormatter={(v: number) => nf.format(v)}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              axisLine={false}
              tickLine={false}
              width={42}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="daily_consumption"
              name={t('dashboard.daily_consumption')}
              unit="kWh"
              stroke="#065F46"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#abrCalcConsumptionGrad)"
              isAnimationActive={false}
              activeDot={{ r: 5, fill: '#065F46', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="roi_years"
              name={t('dashboard.roi_years')}
              unit={t('dashboard.years_unit')}
              stroke="#D97706"
              strokeWidth={2}
              fillOpacity={0}
              isAnimationActive={false}
              activeDot={{ r: 4, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
