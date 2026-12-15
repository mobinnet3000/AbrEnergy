'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Sun,
  Zap,
  BatteryCharging,
  FileDown,
  Eye,
  CreditCard,
  Share2,
  MessageSquare,
  Edit3,
  RotateCcw,
  Leaf,
  Trees,
  Loader2,
  AlertTriangle,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { InternalPageShell, InternalPageHeader } from '@/components/shared';
import { useLocale } from '@/i18n';
import axiosInstance from '@/api/axios';
import {
  energyCardApi,
  type CalculationHistoryDetail,
  type EnergyCardOwner,
  type GamificationProgress,
} from '@/api/calculator';
import { restoreAppliancesFromHistory } from '@/components/calculator/isometric/applianceRepresentation';

const IsometricBuilding = dynamic(
  () => import('@/components/calculator/isometric/IsometricBuilding').then((m) => m.IsometricBuilding),
  { ssr: false },
);

const EnergyCardModal = dynamic(
  () => import('@/components/calculator/EnergyCardModal').then((m) => m.EnergyCardModal),
  { ssr: false },
);

export default function CalculatorResultsPage() {
  const params = useParams<{ id: string }>();
  const historyId = params?.id || '';
  const { t, locale, isRTL } = useLocale();
  const router = useRouter();

  const [record, setRecord] = useState<CalculationHistoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);

  const [energyCard, setEnergyCard] = useState<EnergyCardOwner | null>(null);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [creatingCard, setCreatingCard] = useState(false);

  const [consultOpen, setConsultOpen] = useState(false);
  const [consultSubmitting, setConsultSubmitting] = useState(false);
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultEmail, setConsultEmail] = useState('');
  const [consultMessage, setConsultMessage] = useState('');

  useEffect(() => {
    if (!historyId) {
      Promise.resolve().then(() => {
        setNotFound(true);
        setLoading(false);
      });
      return;
    }
    let cancelled = false;
    energyCardApi
      .getHistoryDetail(historyId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [historyId]);

  const handleDownloadPdf = async () => {
    if (!record) return;
    setDownloadingPdf(true);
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
      link.setAttribute('download', 'AbarEnergy_Solar_Calculation_Report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
      toast.success(t('calculator.pdf_success'));
    } catch {
      toast.error(t('calculator.pdf_error'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOpenEnergyCard = async () => {
    if (!record) return;
    if (energyCard) {
      setCardModalOpen(true);
      return;
    }
    setCreatingCard(true);
    try {
      const res = await energyCardApi.createCard({ history_id: record.id });
      setEnergyCard(res.card);
      const gamification = res.gamification as GamificationProgress | undefined;
      if (gamification?.level_up?.leveled_up) {
        toast.success(t('gamification.level_up_title'), {
          description: t('gamification.level_up_desc'),
        });
      }
      setCardModalOpen(true);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setCreatingCard(false);
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;
    if (consultName.trim().length < 2 || consultPhone.trim().length < 7) {
      toast.error(t('common.error'));
      return;
    }
    setConsultSubmitting(true);
    try {
      const arrayKw = Number(
        record.actual_array_capacity_kw ??
          record.calculation_details?.solar?.actual_array_capacity_kw ??
          record.panel_capacity ??
          0,
      );
      await axiosInstance.post('/project-inquiry/', {
        name: consultName.trim(),
        phone: consultPhone.trim(),
        email: consultEmail.trim(),
        city: record.city || '',
        project_type: 'off_grid',
        estimated_capacity: arrayKw > 0 ? arrayKw : null,
        message:
          consultMessage.trim() ||
          `Solar system calculation #${record.id} (${arrayKw} kW, ${record.panel_count} panels)`,
      });
      toast.success(t('calculator.consult_success'));
      setConsultOpen(false);
      setConsultName('');
      setConsultPhone('');
      setConsultEmail('');
      setConsultMessage('');
    } catch {
      toast.error(t('common.error'));
    } finally {
      setConsultSubmitting(false);
    }
  };

  const solarKw = Number(
    record?.actual_array_capacity_kw ??
      record?.calculation_details?.solar?.actual_array_capacity_kw ??
      record?.panel_capacity ??
      0,
  );
  const panelCount = Number(record?.panel_count ?? record?.calculation_details?.solar?.panel_count ?? 0);
  const batteryAh = Number(record?.battery_capacity ?? record?.calculation_details?.battery?.battery_capacity_ah ?? 0);
  const batteryKwh = Number(
    record?.battery_energy_kwh ?? record?.calculation_details?.battery?.battery_energy_kwh ?? 0,
  );
  const dailyKwh = Number(
    record?.daily_consumption ?? record?.calculation_details?.energy?.total_energy_kwh ?? 0,
  );
  const batteryLabel =
    record?.battery_type === 'lead_acid'
      ? t('calculator.battery_lead_acid_simple')
      : t('calculator.battery_lithium_simple');

  const envImpact = record?.environmental_impact;
  const pshZone = record?.psh_zone;
  const appliancesList = record?.calculation_details?.energy?.appliances || record?.appliances || [];
  const isometricAppliances = useMemo(() => {
    const rawApps = record?.appliances;
    if (!Array.isArray(rawApps) || !rawApps.length) return [];
    return restoreAppliancesFromHistory(rawApps, []);
  }, [record?.appliances]);
  const zoneLabel = pshZone
    ? (locale === 'en' ? pshZone.name_en : locale === 'ar' ? pshZone.name_ar : pshZone.name_fa)
    : null;

  return (
    <InternalPageShell>
      <section dir={isRTL ? 'rtl' : 'ltr'} className="relative overflow-hidden bg-surface-subtle/60">
        <div className="container-page max-w-5xl relative z-10">
          <InternalPageHeader
            breadcrumbs={[
              { label: t('common.back_home'), href: '/' },
              { label: t('nav.calculator_offgrid'), href: '/calculator' },
              { label: t('calculator.results') },
            ]}
            eyebrow={t('calculator.tool_label')}
            title={t('calculator.results_page_title')}
            subtitle={t('calculator.results_page_subtitle')}
          />
        </div>
      </section>

      <section dir={isRTL ? 'rtl' : 'ltr'} className="section-padding overflow-x-hidden">
        <div className="container-page max-w-5xl space-y-6 min-w-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
              <p className="text-sm text-muted-foreground">{t('calculator.results_loading')}</p>
            </div>
          ) : notFound || !record ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center space-y-4">
              <AlertTriangle className="h-10 w-10 text-destructive" />
              <p className="text-sm font-medium text-foreground">{t('calculator.results_not_found')}</p>
              <Link href={`/${locale}/calculator`}>
                <Button className="gap-2">
                  <RotateCcw className="h-4 w-4" />
                  {t('calculator.results_recalculate')}
                </Button>
              </Link>
            </div>
          ) : (
            <>
              {/* Context Strip: Location, Battery & Autonomy */}
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                {record.city && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {record.city}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />
                  {batteryLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  {t('calculator.autonomy_days')}: {record.autonomy_days} {t('calculator.days_unit')}
                </span>
              </div>

              {/* 1. Summary KPI Cards (3 cards — NO panel count text, NO raw PSH) */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-primary/25 bg-card p-5 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t('calculator.results_recommended_array')}</span>
                    <Sun className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-primary tabular-nums-tech" dir="ltr">
                    {solarKw.toFixed(2)} kW
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t('calculator.results_battery_capacity')}</span>
                    <BatteryCharging className="h-4 w-4 text-emerald-600" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-foreground tabular-nums-tech" dir="ltr">
                    {batteryAh.toLocaleString('en-US')} Ah
                  </p>
                  {batteryKwh > 0 && (
                    <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                      {batteryKwh.toFixed(2)} kWh
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t('calculator.results_daily_consumption')}</span>
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-foreground tabular-nums-tech" dir="ltr">
                    {dailyKwh.toFixed(2)} kWh/day
                  </p>
                </div>
              </div>

              {/* 2. Equipment & Capacities */}
              {appliancesList.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                  <h2 className="font-heading text-sm font-bold text-foreground">
                    {t('calculator.selected_list_title')}
                  </h2>
                  <div className="divide-y divide-border/70">
                    {appliancesList.map((app, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                        <span className="font-medium text-foreground">{app.name}</span>
                        <div className="flex items-center gap-3 font-mono text-muted-foreground" dir="ltr">
                          <span>×{app.quantity}</span>
                          <span>{app.usage_hours} h/d</span>
                          <span className="text-foreground font-semibold">{app.power_w} W</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. City PSH Zone Classification (NO raw PSH number) */}
              {pshZone && (
                <div
                  data-testid="results-psh-zone-card"
                  className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: pshZone.color }}
                      />
                      <h2 className="font-heading text-sm font-bold text-foreground">
                        {locale === 'fa' ? `زون تابش خورشیدی: ${zoneLabel}` : locale === 'ar' ? `المنطقة الشمسية: ${zoneLabel}` : `Solar Irradiance Zone: ${zoneLabel}`}
                      </h2>
                    </div>
                    <p className="text-xs text-muted-foreground">{pshZone.description}</p>
                  </div>
                </div>
              )}

              {/* 4. Isometric Building & Rooftop Solar Panels (2/4/8/12 buckets at ~30°) */}
              <div data-testid="results-isometric-section" className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary shrink-0" />
                    <h2 className="font-heading text-sm font-bold text-foreground">
                      {locale === 'fa'
                        ? 'نمای ایزومتریک ساختمان، تجهیزات و آرایه خورشیدی'
                        : locale === 'ar'
                        ? 'المنظور الأيزومتري للمبنى والمعدات والألواح الشمسية'
                        : 'Isometric Building, Equipment & Rooftop Solar Layout'}
                    </h2>
                  </div>
                </div>
                <div className="w-full overflow-hidden">
                  <IsometricBuilding
                    appliances={isometricAppliances}
                    panelCount={panelCount}
                    readOnly
                  />
                </div>
              </div>

              {/* Action Hierarchy */}
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                    className="h-11 px-6 bg-primary text-primary-foreground hover:bg-brand-strong font-semibold gap-2"
                  >
                    {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
                    {t('calculator.results_download_report')}
                  </Button>

                  <Button
                    type="button"
                    size="lg"
                    onClick={handleOpenEnergyCard}
                    disabled={creatingCard}
                    data-testid="open-energy-card-btn"
                    className="h-11 px-6 bg-emerald-600 text-white hover:bg-emerald-700 font-semibold gap-2"
                  >
                    {creatingCard ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                    {t('calculator.results_preview_card')}
                  </Button>
                </div>

                {/* Secondary & Navigation Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPdfPreviewOpen(true)}
                      className="gap-1.5"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {t('calculator.results_preview_report')}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleOpenEnergyCard}
                      disabled={creatingCard}
                      className="gap-1.5"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {t('calculator.results_share_card')}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConsultOpen(true)}
                      className="gap-1.5 border-primary/30 text-primary hover:bg-brand-soft"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {t('calculator.request_consultation')}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(`/${locale}/calculator?edit=${record.id}`)}
                      className="gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {t('calculator.results_edit_inputs')}
                    </Button>

                    <Link href={`/${locale}/calculator`}>
                      <Button type="button" variant="ghost" size="sm" className="gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t('calculator.results_recalculate')}
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Documented Environmental Impact */}
              {envImpact?.available && (
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Leaf className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="font-heading text-sm font-bold text-foreground">
                      {t('calculator.env_impact_title')}
                    </h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border/70 bg-card p-3.5">
                      <p className="text-[11px] text-muted-foreground">{t('calculator.env_annual_displaced')}</p>
                      <p className="mt-1 font-mono text-lg font-bold text-foreground" dir="ltr">
                        {(envImpact.annual_displaced_kwh ?? 0).toLocaleString('en-US')} kWh/yr
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-card p-3.5">
                      <p className="text-[11px] text-muted-foreground">{t('calculator.env_co2_avoided')}</p>
                      <p className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
                        {(envImpact.annual_co2_avoided_kg ?? 0).toLocaleString('en-US')} kg CO₂e/yr
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-card p-3.5">
                      <p className="text-[11px] text-muted-foreground">{t('calculator.env_tree_equivalent')}</p>
                      <p className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <Trees className="h-4 w-4 shrink-0" />
                        <span dir="ltr">{envImpact.urban_tree_equivalent_annual ?? 0}</span>
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {t('calculator.env_methodology_note')}
                  </p>
                </div>
              )}

            </>
          )}
        </div>
      </section>

      {/* Report Preview Modal */}
      <Dialog open={pdfPreviewOpen} onOpenChange={setPdfPreviewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('calculator.results_preview_report')}</DialogTitle>
            <DialogDescription>{t('calculator.results_page_subtitle')}</DialogDescription>
          </DialogHeader>
          {record && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-subtle/50 p-3">
                <div>
                  <span className="text-muted-foreground block">{t('calculator.results_recommended_array')}</span>
                  <strong className="font-mono" dir="ltr">{solarKw.toFixed(2)} kW</strong>
                </div>
                <div>
                  <span className="text-muted-foreground block">{t('calculator.results_battery_capacity')}</span>
                  <strong className="font-mono" dir="ltr">{batteryAh} Ah</strong>
                </div>
                <div>
                  <span className="text-muted-foreground block">{t('calculator.results_daily_consumption')}</span>
                  <strong className="font-mono" dir="ltr">{dailyKwh.toFixed(2)} kWh/day</strong>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setPdfPreviewOpen(false)}>
                  {t('common.close')}
                </Button>
                <Button type="button" size="sm" onClick={handleDownloadPdf} disabled={downloadingPdf} className="gap-1.5">
                  <FileDown className="h-3.5 w-3.5" />
                  {t('calculator.results_download_report')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Consultation Request Modal */}
      <Dialog open={consultOpen} onOpenChange={setConsultOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('calculator.consult_modal_title')}</DialogTitle>
            <DialogDescription>{t('calculator.consult_modal_desc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConsultSubmit} className="space-y-3">
            <div>
              <Label htmlFor="consult-name" className="text-xs mb-1 block">{t('common.name')}</Label>
              <Input
                id="consult-name"
                required
                value={consultName}
                onChange={(e) => setConsultName(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="consult-phone" className="text-xs mb-1 block">{t('common.phone')}</Label>
              <Input
                id="consult-phone"
                required
                dir="ltr"
                value={consultPhone}
                onChange={(e) => setConsultPhone(e.target.value)}
                placeholder="09120000000"
                className="h-9 text-xs font-mono"
              />
            </div>
            <div>
              <Label htmlFor="consult-email" className="text-xs mb-1 block">{t('common.email')}</Label>
              <Input
                id="consult-email"
                type="email"
                dir="ltr"
                value={consultEmail}
                onChange={(e) => setConsultEmail(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="consult-msg" className="text-xs mb-1 block">{t('common.message')}</Label>
              <Textarea
                id="consult-msg"
                rows={3}
                value={consultMessage}
                onChange={(e) => setConsultMessage(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setConsultOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={consultSubmitting} className="gap-1.5">
                {consultSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t('calculator.consult_submit')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Energy Card Modal */}
      <EnergyCardModal
        key={energyCard?.id || 'none'}
        open={cardModalOpen}
        onOpenChange={setCardModalOpen}
        card={energyCard}
        onCardUpdated={(updated) => setEnergyCard(updated)}
      />
    </InternalPageShell>
  );
}
