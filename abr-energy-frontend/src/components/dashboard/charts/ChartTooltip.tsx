'use client';

import { useLocale } from '@/i18n';

export interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
  unit?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  unitSuffix?: string;
}

export function ChartTooltip({ active, payload, label, unitSuffix }: ChartTooltipProps) {
  const { locale, isRTL } = useLocale();
  if (!active || !payload || payload.length === 0) return null;

  const numLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  const formatter = new Intl.NumberFormat(numLocale);

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="min-w-[160px] rounded-xl border border-border bg-popover/95 p-3 text-xs text-popover-foreground shadow-lg backdrop-blur-sm"
    >
      {label && (
        <p className="mb-2 border-b border-border/70 pb-1.5 font-heading font-semibold text-foreground">
          {label}
        </p>
      )}
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const rawVal = entry.value;
          const formatted =
            typeof rawVal === 'number' ? formatter.format(rawVal) : String(rawVal ?? '—');
          return (
            <div key={`${entry.dataKey ?? idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color || '#065F46' }}
                  aria-hidden="true"
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {formatted}
                {entry.unit ? ` ${entry.unit}` : unitSuffix ? ` ${unitSuffix}` : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
