'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Calculator,
  ArrowLeft,
  Sun,
  Eye,
  Zap,
  Sparkles,
  FileDown,
  CreditCard,
  Loader2,
  Info,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import axiosInstance from '@/api/axios';
import { energyCardApi, type EnergyCardOwner } from '@/api/calculator';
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
import { EnergyCardModal } from '@/components/calculator/EnergyCardModal';
import { useAuthStore } from '@/stores/auth-store';
import { useLocale } from '@/i18n';

const PAGE_SIZE = 20;

interface HistoryResponse {
  results: CalculationHistory[];
  count: number;
  next?: string | null;
  previous?: string | null;
}

export default function CalculationsPage() {
  const { t, locale, isRTL } = useLocale();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<CalculationHistory | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [cardLoadingId, setCardLoadingId] = useState<string | null>(null);
  const [activeCard, setActiveCard] = useState<EnergyCardOwner | null>(null);
  const [cardModalOpen, setCardModalOpen] = useState(false);

  const dateLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';

  const { data, isLoading, error, refetch } = useQuery<HistoryResponse>({
    queryKey: ['calc-history', page],
    queryFn: () =>
      axiosInstance
        .get('/calculator/history/', { params: { page } })
        .then((r) => r.data),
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
        <Link href={`/${locale}/login`}>
          <Button>
            <ArrowLeft className="me-2 h-4 w-4" />
            {t('dashboard.go_to_login')}
          </Button>
        </Link>
      </div>
    );
  }

  const records = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data)
      ? (data as unknown as CalculationHistory[])
      : [];
  const totalCount = typeof data?.count === 'number' ? data.count : records.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const avgConsumption =
    records.length > 0
      ? Number(
          (
            records.reduce((sum, r) => sum + (Number(r.daily_consumption) || 0), 0) /
            records.length
          ).toFixed(1),
        )
      : null;

  const pvRecords = records.filter((r) => Number(r.actual_array_capacity_kw) > 0);
  const avgPvCapacity =
    pvRecords.length > 0
      ? Number(
          (
            pvRecords.reduce((sum, r) => sum + Number(r.actual_array_capacity_kw), 0) /
            pvRecords.length
          ).toFixed(2),
        )
      : null;

  const formatSystemType = (sysType: string) => {
    if (!sysType) return t('dashboard.unavailable');
    const key = `calculator.${sysType}`;
    const translated = t(key);
    return translated === key ? sysType : translated;
  };

  const formatBatteryType = (batType?: string) => {
    if (batType === 'lithium') return t('energy_card.battery_lithium');
    if (batType === 'lead_acid') return t('energy_card.battery_lead_acid');
    return batType || t('dashboard.unavailable');
  };

  const handleDownloadPdf = async (record: CalculationHistory) => {
    setDownloadingId(record.id);
    try {
      const response = await axiosInstance.post(
        '/calculator/pdf/',
        { history_id: record.id, lang: locale },
        { responseType: 'blob' },
      );
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `AbarEnergy_Calculation_${record.id.slice(0, 8)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
      toast.success(t('calculator.pdf_success'));
    } catch {
      toast.error(t('calculator.pdf_error'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenEnergyCard = async (record: CalculationHistory) => {
    setCardLoadingId(record.id);
    try {
      let card: EnergyCardOwner;
      if (record.energy_card?.id) {
        card = await energyCardApi.getCard(record.energy_card.id);
      } else {
        const res = await energyCardApi.createCard({ history_id: record.id });
        card = res.card;
        void queryClient.invalidateQueries({ queryKey: ['calc-history'] });
      }
      setActiveCard(card);
      setCardModalOpen(true);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setCardLoadingId(null);
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6">
      <PageHeader
        title={t('dashboard.calculation_history')}
        description={t('dashboard.history_subtitle')}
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
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center text-muted-foreground">
            <p>{t('dashboard.failed_load_history')}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              {t('common.retry')}
            </Button>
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
              value={totalCount}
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
              label={t('dashboard.avg_pv_capacity')}
              value={avgPvCapacity != null ? `${avgPvCapacity} kW` : '—'}
              icon={Sun}
              tone="default"
            />
          </div>

          <Card className="border-border/80 bg-card shadow-xs">
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
                <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{t('dashboard.saved_calculations_title')}</span>
                <Badge variant="secondary" className="ms-1 font-mono">
                  {totalCount}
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
                      <TableHead className="text-end">{t('dashboard.pv_capacity')}</TableHead>
                      <TableHead className="text-end">{t('dashboard.panel_count')}</TableHead>
                      <TableHead className="text-end">{t('dashboard.battery_bank')}</TableHead>
                      <TableHead>{t('dashboard.date')}</TableHead>
                      <TableHead className="text-end">{t('admin.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium text-foreground">
                          {record.city || t('dashboard.city_unspecified')}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{formatSystemType(record.system_type)}</Badge>
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums" dir="ltr">
                          {record.daily_consumption} kWh/day
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums" dir="ltr">
                          {record.actual_array_capacity_kw
                            ? `${record.actual_array_capacity_kw} kW`
                            : record.panel_capacity
                              ? `${record.panel_capacity} kW`
                              : t('dashboard.unavailable')}
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums">
                          {record.panel_count
                            ? `${record.panel_count} (${record.panel_rated_power_w ?? 620}W)`
                            : t('dashboard.unavailable')}
                        </TableCell>
                        <TableCell className="text-end font-mono tabular-nums" dir="ltr">
                          {record.battery_capacity
                            ? `${record.battery_capacity} Ah`
                            : t('dashboard.unavailable')}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {new Date(record.created_at).toLocaleDateString(dateLocale)}
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Link href={`/${locale}/calculator/results/${record.id}`}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={t('calculator.view_full_results')}
                                title={t('calculator.view_full_results')}
                              >
                                <ExternalLink className="h-4 w-4 text-primary" />
                              </Button>
                            </Link>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelected(record)}
                              aria-label={t('dashboard.calculation_details')}
                              title={t('dashboard.calculation_details')}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={downloadingId === record.id}
                              onClick={() => void handleDownloadPdf(record)}
                              aria-label={t('dashboard.download_pdf')}
                              title={t('dashboard.download_pdf')}
                            >
                              {downloadingId === record.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <FileDown className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={cardLoadingId === record.id}
                              onClick={() => void handleOpenEnergyCard(record)}
                              aria-label={
                                record.energy_card
                                  ? t('dashboard.open_energy_card')
                                  : t('dashboard.create_energy_card')
                              }
                              title={
                                record.energy_card
                                  ? t('dashboard.open_energy_card')
                                  : t('dashboard.create_energy_card')
                              }
                            >
                              {cardLoadingId === record.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CreditCard className="h-4 w-4 text-emerald-600" />
                              )}
                            </Button>
                          </div>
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
                        <p className="font-semibold text-foreground">
                          {record.city || t('dashboard.city_unspecified')}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {new Date(record.created_at).toLocaleDateString(dateLocale)}
                        </p>
                      </div>
                      <Badge variant="outline">{formatSystemType(record.system_type)}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-2.5 text-xs">
                      <div>
                        <p className="text-muted-foreground">{t('dashboard.daily_consumption')}</p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground" dir="ltr">
                          {record.daily_consumption} kWh/day
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t('dashboard.panel_count')}</p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground">
                          {record.panel_count ?? t('dashboard.unavailable')}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t('dashboard.pv_capacity')}</p>
                        <p className="mt-0.5 font-mono font-semibold text-foreground" dir="ltr">
                          {record.actual_array_capacity_kw
                            ? `${record.actual_array_capacity_kw} kW`
                            : t('dashboard.unavailable')}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/${locale}/calculator/results/${record.id}`} className="flex-1">
                        <Button type="button" variant="default" size="sm" className="w-full gap-1.5">
                          <ExternalLink className="h-3.5 w-3.5" />
                          {t('calculator.view_full_results')}
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => setSelected(record)}
                      >
                        <Eye className="me-1.5 h-3.5 w-3.5" />
                        {t('dashboard.calculation_details')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={downloadingId === record.id}
                        onClick={() => void handleDownloadPdf(record)}
                      >
                        {downloadingId === record.id ? (
                          <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <FileDown className="me-1.5 h-3.5 w-3.5" />
                        )}
                        PDF
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cardLoadingId === record.id}
                        onClick={() => void handleOpenEnergyCard(record)}
                      >
                        {cardLoadingId === record.id ? (
                          <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CreditCard className="me-1.5 h-3.5 w-3.5 text-emerald-600" />
                        )}
                        {record.energy_card ? t('dashboard.open_energy_card') : t('dashboard.create_energy_card')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border/60 px-4 py-3 text-xs">
                  <span className="text-muted-foreground font-mono">
                    {page} / {totalPages} ({totalCount})
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      {isRTL ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      {isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Calculation Detail Modal */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading">
              <Calculator className="h-4 w-4 text-primary" />
              {t('dashboard.calculation_details')}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.city')}</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {selected.city || t('dashboard.city_unspecified')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.system_type')}</p>
                  <Badge variant="outline" className="mt-1">
                    {formatSystemType(selected.system_type)}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.daily_consumption')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground" dir="ltr">
                    {selected.daily_consumption} kWh/day
                    {selected.daily_consumption_wh ? ` (${selected.daily_consumption_wh.toLocaleString('en-US')} Wh)` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.psh_label')}</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {(selected as unknown as { psh_zone?: { name_fa: string; name_en: string; name_ar: string } | null }).psh_zone
                      ? (locale === 'en'
                          ? (selected as unknown as { psh_zone: { name_en: string } }).psh_zone.name_en
                          : locale === 'ar'
                            ? (selected as unknown as { psh_zone: { name_ar: string } }).psh_zone.name_ar
                            : (selected as unknown as { psh_zone: { name_fa: string } }).psh_zone.name_fa)
                      : t('dashboard.unavailable')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.pv_capacity')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground" dir="ltr">
                    {selected.panel_model_name || 'AE-620M'} ({selected.panel_rated_power_w ?? 620}W)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.pv_capacity')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-emerald-700 dark:text-emerald-400" dir="ltr">
                    {selected.actual_array_capacity_kw
                      ? `${selected.actual_array_capacity_kw} kW (${(selected.actual_array_capacity_w ?? 0).toLocaleString('en-US')} W)`
                      : selected.panel_capacity
                        ? `${selected.panel_capacity} kW`
                        : t('dashboard.unavailable')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.battery_bank')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground" dir="ltr">
                    {selected.battery_capacity
                      ? `${selected.battery_capacity} Ah`
                      : t('dashboard.unavailable')}
                    {selected.nominal_voltage_v ? ` (${selected.nominal_voltage_v}V)` : ''}
                    {selected.battery_energy_kwh ? ` · ${selected.battery_energy_kwh} kWh` : ''}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatBatteryType(selected.battery_type)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.autonomy_days')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-foreground">
                    {selected.autonomy_days
                      ? `${selected.autonomy_days} ${t('calculator.days_unit')}`
                      : t('dashboard.unavailable')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('dashboard.date')}</p>
                  <p className="mt-0.5 font-mono text-xs text-foreground">
                    {new Date(selected.created_at).toLocaleDateString(dateLocale)}
                  </p>
                </div>
              </div>

              {/* Financial honesty note when estimated_cost/roi_years are unset (0) */}
              {(!selected.estimated_cost || Number(selected.estimated_cost) <= 0) &&
                (!selected.roi_years || Number(selected.roi_years) <= 0) && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs text-muted-foreground">
                    <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{t('dashboard.financial_unavailable_note')}</span>
                  </div>
                )}

              {/* Historical Appliances Snapshot */}
              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {t('dashboard.appliances_snapshot')}
                </h4>
                {selected.appliances && selected.appliances.length > 0 ? (
                  <div className="max-h-48 overflow-y-auto divide-y divide-border/60 rounded-lg border border-border">
                    {selected.appliances.map((app, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {locale === 'en' ? app.name_en || app.name : app.name}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                            {app.wattage ?? 0}W × {app.quantity ?? 1} × {app.hours_per_day ?? 0}h
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-primary shrink-0" dir="ltr">
                          {Number(app.daily_wh ?? 0).toLocaleString('en-US')} Wh
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground rounded-lg border border-dashed border-border p-3">
                    {t('dashboard.no_appliances_snapshot')}
                  </p>
                )}
              </div>

              {/* Actions: PDF & Energy Card */}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 gap-2"
                  disabled={downloadingId === selected.id}
                  onClick={() => void handleDownloadPdf(selected)}
                >
                  {downloadingId === selected.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  {t('dashboard.download_pdf')}
                </Button>
                <Button
                  type="button"
                  className="flex-1 gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
                  disabled={cardLoadingId === selected.id}
                  onClick={() => void handleOpenEnergyCard(selected)}
                >
                  {cardLoadingId === selected.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  {selected.energy_card ? t('dashboard.open_energy_card') : t('dashboard.create_energy_card')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Energy Card Modal */}
      <EnergyCardModal
        key={activeCard?.id || 'history-card-none'}
        open={cardModalOpen}
        onOpenChange={setCardModalOpen}
        card={activeCard}
        onCardUpdated={(updated) => {
          setActiveCard(updated);
          void queryClient.invalidateQueries({ queryKey: ['calc-history'] });
        }}
      />
    </div>
  );
}
