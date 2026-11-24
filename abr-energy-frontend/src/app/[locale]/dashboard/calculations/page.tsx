'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Calculator, ArrowLeft, Sun, Eye, Zap, TrendingUp, DollarSign } from 'lucide-react';
import axiosInstance from '@/api/axios';
import type { CalculationHistory } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageHeader, TableLoading, EmptyState } from '@/components/shared';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { useAuthStore } from '@/stores/auth-store';
import { useLocale } from '@/i18n';

const costFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

interface HistoryResponse {
  results: CalculationHistory[];
  count: number;
}

export default function CalculationsPage() {
  const { t, locale } = useLocale();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [selected, setSelected] = useState<CalculationHistory | null>(null);

  const dateLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';

  const { data, isLoading, error } = useQuery<HistoryResponse>({
    queryKey: ['calc-history'],
    queryFn: () => axiosInstance.get('/calculator/history/').then((r) => r.data),
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (error) toast.error(t('dashboard.failed_load_history'));
  }, [error, t]);

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Calculator className="mb-4 h-12 w-12 text-muted-foreground" />
        <h2 className="mb-2 text-xl font-semibold">{t('dashboard.not_authenticated')}</h2>
        <p className="mb-4 text-muted-foreground">{t('dashboard.not_authenticated_desc')}</p>
        <Link href="/login">
          <Button>
            <ArrowLeft className="me-2 h-4 w-4" />
            {t('dashboard.go_to_login')}
          </Button>
        </Link>
      </div>
    );
  }

  const records = data?.results ?? [];

  const avgConsumption =
    records.length > 0
      ? Number(
          (
            records.reduce((sum, r) => sum + (Number(r.daily_consumption) || 0), 0) /
            records.length
          ).toFixed(1),
        )
      : null;

  const avgRoi =
    records.length > 0
      ? Number(
          (
            records.reduce((sum, r) => sum + (Number(r.roi_years) || 0), 0) /
            records.length
          ).toFixed(1),
        )
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dashboard.calculation_history')}
        description={t('dashboard.calculation_analytics_desc')}
      >
        <Link href={`/${locale}/calculator`}>
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-brand-strong">
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>{t('dashboard.new_calculation')}</span>
          </Button>
        </Link>
      </PageHeader>

      {isLoading ? (
        <TableLoading rows={5} />
      ) : error ? (
        <Card className="border-border/80">
          <CardContent className="py-16 text-center text-muted-foreground">
            {t('dashboard.failed_load_history')}
          </CardContent>
        </Card>
      ) : records.length === 0 ? (
        <Card className="border-border/80">
          <CardContent>
            <EmptyState
              title={t('dashboard.no_calculations_yet')}
              message=""
              action={{
                label: t('dashboard.new_calculation'),
                onClick: () => {
                  window.location.href = `/${locale}/calculator`;
                },
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard
              label={t('dashboard.saved_calculations_title')}
              value={data?.count ?? records.length}
              icon={Calculator}
              tone="brand"
            />
            <KpiCard
              label={t('dashboard.avg_daily_consumption')}
              value={avgConsumption != null ? `${avgConsumption} kWh` : '—'}
              icon={Zap}
              tone="navy"
            />
            <KpiCard
              label={t('dashboard.avg_roi_years')}
              value={avgRoi != null ? `${avgRoi} ${t('dashboard.years_unit')}` : '—'}
              icon={TrendingUp}
              tone="default"
            />
          </div>

          <Card className="border-border/80 bg-card shadow-xs">
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
                <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{t('dashboard.saved_calculations_title')}</span>
                <Badge variant="secondary" className="ms-1 font-mono">
                  {data?.count ?? records.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('dashboard.city')}</TableHead>
                      <TableHead>{t('dashboard.system_type')}</TableHead>
                      <TableHead className="text-end">{t('dashboard.daily_consumption')}</TableHead>
                      <TableHead className="text-end">{t('dashboard.estimated_cost')}</TableHead>
                      <TableHead className="text-end">{t('dashboard.roi_years')}</TableHead>
                      <TableHead>{t('dashboard.date')}</TableHead>
                      <TableHead className="text-end">{t('admin.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium text-foreground">{record.city}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{record.system_type}</Badge>
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums">
                          {record.daily_consumption} kWh
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums">
                          {costFormat.format(record.estimated_cost)}
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums">
                          {record.roi_years} {t('dashboard.years_unit')}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {new Date(record.created_at).toLocaleDateString(dateLocale)}
                        </TableCell>
                        <TableCell className="text-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelected(record)}
                            aria-label={t('dashboard.calculation_details')}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card List (zero horizontal overflow) */}
              <div className="divide-y divide-border/60 md:hidden">
                {records.map((record) => (
                  <div key={record.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">{record.city}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {new Date(record.created_at).toLocaleDateString(dateLocale)}
                        </p>
                      </div>
                      <Badge variant="outline">{record.system_type}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs">
                      <div>
                        <p className="text-muted-foreground">{t('dashboard.daily_consumption')}</p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {record.daily_consumption} kWh
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t('dashboard.estimated_cost')}</p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {costFormat.format(record.estimated_cost)}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t('dashboard.roi_years')}</p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {record.roi_years} {t('dashboard.years_unit')}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setSelected(record)}
                    >
                      <Eye className="me-1.5 h-3.5 w-3.5" />
                      {t('dashboard.calculation_details')}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Calculation Detail Modal */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading">
              <Calculator className="h-4 w-4 text-primary" />
              {t('dashboard.calculation_details')}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.city')}</p>
                  <p className="mt-0.5 font-semibold text-foreground">{selected.city}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.system_type')}</p>
                  <Badge variant="outline" className="mt-1">
                    {selected.system_type}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.daily_consumption')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {selected.daily_consumption} kWh
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.roi_years')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {selected.roi_years} {t('dashboard.years_unit')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.estimated_cost')}</p>
                  <p className="mt-0.5 flex items-center gap-1 font-mono font-semibold text-foreground">
                    <DollarSign className="h-3.5 w-3.5 text-primary" />
                    {costFormat.format(selected.estimated_cost)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.date')}</p>
                  <p className="mt-0.5 font-mono text-xs text-foreground">
                    {new Date(selected.created_at).toLocaleDateString(dateLocale)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
