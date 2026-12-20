'use client';

import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLocale } from '@/i18n';

import { LocalizedLink } from '@/i18n/localized-link';
export type KpiTone = 'default' | 'brand' | 'navy' | 'warning' | 'danger';

export interface KpiCardProps {
  label: string;
  value: number | string | null;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  icon?: LucideIcon;
  tone?: KpiTone;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  className?: string;
}

const toneStyles: Record<KpiTone, { iconWrap: string; accentBar: string }> = {
  default: {
    iconWrap: 'bg-muted text-foreground',
    accentBar: 'bg-border',
  },
  brand: {
    iconWrap: 'bg-brand-soft text-brand',
    accentBar: 'bg-brand',
  },
  navy: {
    iconWrap: 'bg-slate-900/10 text-slate-900 dark:bg-slate-100/10 dark:text-slate-100',
    accentBar: 'bg-secondary',
  },
  warning: {
    iconWrap: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
    accentBar: 'bg-amber-500',
  },
  danger: {
    iconWrap: 'bg-destructive/10 text-destructive',
    accentBar: 'bg-destructive',
  },
};

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

export function KpiCard({
  label,
  value,
  subtitle,
  href,
  hrefLabel,
  icon: Icon,
  tone = 'default',
  isLoading,
  error,
  onRetry,
  className,
}: KpiCardProps) {
  const { t, locale, isRTL } = useLocale();
  const styles = toneStyles[tone];
  const status = statusOf(error);
  const ArrowIcon = isRTL ? ArrowDownLeft : ArrowUpRight;

  const formattedValue =
    typeof value === 'number'
      ? new Intl.NumberFormat('en-US').format(value)
      : value;

  return (
    <Card
      className={cn(
        'group relative overflow-hidden border-border/80 bg-card transition-all duration-200 hover:border-border hover:shadow-sm',
        className,
      )}
    >
      <div className={cn('h-0.5 w-full opacity-75', styles.accentBar)} aria-hidden="true" />
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
            {isLoading ? (
              <div
                className="mt-2.5 h-8 w-20 animate-pulse rounded-md bg-muted"
                aria-label={t('common.loading')}
              />
            ) : error || value == null ? (
              <div className="mt-2 flex items-center gap-2">
                <span
                  className="font-mono text-2xl font-bold text-muted-foreground"
                  title={t(status === 403 ? 'admin.permission_denied' : 'admin.server_connection_failed')}
                >
                  —
                </span>
                {onRetry && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onRetry}>
                    {t('admin.try_again')}
                  </Button>
                )}
              </div>
            ) : (
              <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums md:text-3xl">
                {formattedValue}
              </p>
            )}
          </div>
          {Icon && (
            <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', styles.iconWrap)}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>

        {(subtitle || href) && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
            {subtitle ? (
              <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
            ) : (
              <span />
            )}
            {href && (
              <LocalizedLink
                href={href}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-brand-strong hover:underline"
              >
                <span>{hrefLabel ?? t('common.view_all')}</span>
                <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </LocalizedLink>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
