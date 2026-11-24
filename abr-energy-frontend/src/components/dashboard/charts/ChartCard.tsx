'use client';

import type { ReactNode } from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState } from '@/components/shared';
import { cn } from '@/lib/utils';
import { useLocale } from '@/i18n';

interface ChartCardProps {
  title: string;
  description?: string;
  headerAction?: ReactNode;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyMessage?: string;
  className?: string;
  children: ReactNode;
}

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

export function ChartCard({
  title,
  description,
  headerAction,
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyMessage,
  className,
  children,
}: ChartCardProps) {
  const { t } = useLocale();
  const status = statusOf(error);

  return (
    <Card className={cn('flex flex-col border-border/80 bg-card shadow-xs', className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border/60 pb-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="font-heading text-base font-semibold text-foreground">{title}</CardTitle>
          {description && (
            <CardDescription className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </CardDescription>
          )}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </CardHeader>
      <CardContent className="flex-1 p-5">
        {isLoading ? (
          <div className="flex h-[260px] flex-col justify-end gap-3" aria-label={t('common.loading')}>
            <div className="flex h-44 items-end gap-3 px-2">
              <div className="h-24 flex-1 animate-pulse rounded-t bg-muted" />
              <div className="h-36 flex-1 animate-pulse rounded-t bg-muted" />
              <div className="h-20 flex-1 animate-pulse rounded-t bg-muted" />
              <div className="h-40 flex-1 animate-pulse rounded-t bg-muted" />
              <div className="h-28 flex-1 animate-pulse rounded-t bg-muted" />
            </div>
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
          </div>
        ) : error ? (
          <ErrorState
            className="py-10"
            title={title}
            message={t(status === 403 ? 'admin.permission_denied' : 'admin.server_connection_failed')}
            action={onRetry ? { label: t('admin.try_again'), onClick: onRetry } : undefined}
          />
        ) : isEmpty ? (
          <div className="flex h-[240px] flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <EmptyState
              className="py-0"
              title={emptyMessage ?? t('admin.show_none')}
              message=""
            />
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
