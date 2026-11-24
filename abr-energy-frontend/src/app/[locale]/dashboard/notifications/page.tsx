'use client';
import { Bell, CheckCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader, EmptyState, TableLoading } from '@/components/shared';
import { useNotifications, useMarkRead, useMarkAllRead } from '@/hooks/use-api';
import { useLocale } from '@/i18n';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const { t, locale } = useLocale();
  const { data, isLoading } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();
  const dateLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';

  const notifications = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data)
      ? data
      : [];

  const hasUnread = notifications.some((n: { is_read: boolean }) => !n.is_read);

  return (
    <div className="space-y-6">
      <PageHeader title={t('dashboard.notifications')} description={t('dashboard.stay_updated')}>
        {hasUnread && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
          >
            <CheckCheck className="me-1.5 h-4 w-4" />
            {t('dashboard.mark_all_read')}
          </Button>
        )}
      </PageHeader>

      {isLoading ? (
        <TableLoading rows={4} />
      ) : notifications.length === 0 ? (
        <Card className="border-border/80">
          <CardContent>
            <EmptyState title={t('dashboard.no_notifications')} message="" />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n: Record<string, unknown>) => {
            const isRead = Boolean(n.is_read);
            return (
              <Card
                key={String(n.id)}
                className={cn(
                  'border-border/80 transition-colors',
                  isRead ? 'bg-card/60 opacity-70' : 'border-s-2 border-s-primary bg-card shadow-xs',
                )}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        isRead ? 'bg-muted text-muted-foreground' : 'bg-brand-soft text-primary',
                      )}
                    >
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground">{String(n.title ?? '')}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{String(n.message ?? '')}</p>
                      <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                        {new Date(String(n.created_at)).toLocaleDateString(dateLocale)}
                      </p>
                    </div>
                  </div>
                  {!isRead && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 self-end sm:self-start"
                      onClick={() => markRead.mutate(String(n.id))}
                    >
                      {t('dashboard.read')}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
