'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartCard } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';
import { useLocale } from '@/i18n';

export interface DonutSegment {
  name: string;
  value: number;
  color: string;
}

interface StatusDonutChartProps {
  title: string;
  ariaLabel?: string;
  description?: string;
  segments: DonutSegment[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function StatusDonutChart({
  title,
  ariaLabel,
  description,
  segments,
  isLoading,
  error,
  onRetry,
}: StatusDonutChartProps) {
  const { t } = useLocale();
  const nf = new Intl.NumberFormat('en-US');

  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const nonZero = segments.filter((s) => s.value > 0);

  return (
    <ChartCard
      title={title}
      description={description}
      isLoading={isLoading}
      error={error}
      onRetry={onRetry}
      isEmpty={!isLoading && !error && total === 0}
    >
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="relative h-[180px] w-[180px] shrink-0"
          dir="ltr"
          role="img"
          aria-label={ariaLabel ?? title}
        >
          <ResponsiveContainer width="100%" height={180} minWidth={0} initialDimension={{ width: 180, height: 180 }}>
            <PieChart>
              <Pie
                data={nonZero}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={76}
                paddingAngle={nonZero.length > 1 ? 3 : 0}
                stroke="none"
                isAnimationActive={false}
              >
                {nonZero.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
            <span className="font-mono text-xs font-bold text-foreground tabular-nums">
              {t('admin.total_items')}: {nf.format(total)}
            </span>
          </div>
        </div>

        <ul className="w-full flex-1 space-y-2.5 text-sm">
          {segments.map((s) => {
            const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
            return (
              <li
                key={s.name}
                className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                    aria-hidden="true"
                  />
                  <span>{s.name}</span>
                </span>
                <span className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className="font-semibold text-foreground">{nf.format(s.value)}</span>
                  <span className="text-muted-foreground">({nf.format(pct)}%)</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </ChartCard>
  );
}
