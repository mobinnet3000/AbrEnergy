'use client';

import React from 'react';
import { Sun, Battery, Zap, MapPin, Award, ShieldCheck, Calendar, Sparkles, Leaf, BookOpen, Clock, Globe } from 'lucide-react';
import { useLocale } from '@/i18n';
import type { BrandContext, DocumentedEnvironmentalImpact, EnvironmentalMetricsStatus, PublicPshZone } from '@/api/calculator';
import { DEFAULT_LOGO_SRC } from '@/components/layout/brand-logo';
import { QrCodeSvg } from './QrCodeSvg';
import { ZagrosOakIllustration } from './ZagrosOakIllustration';

export interface EnergyCardVisualData {
  display_name?: string;
  city?: string;
  province?: string;
  panel_count: number;
  visual_panel_count?: number;
  panel_model_name: string;
  panel_rated_power_w: number | string;
  actual_array_capacity_w: number | string;
  actual_array_capacity_kw: number | string;
  battery_type: string;
  battery_capacity_ah: number | string;
  battery_energy_kwh: number | string;
  daily_consumption_wh: number | string;
  daily_consumption_kwh: number | string;
  psh: number | string;
  psh_zone?: PublicPshZone | null;
  autonomy_days?: number | string;
  calculated_at?: string;
  unlocked_achievement_codes?: string[];
  unlocked_achievements?: Array<{
    code: string;
    title_fa: string;
    title_en: string;
    title_ar: string;
    icon: string;
    points: number;
  }>;
  environmental_metrics?: EnvironmentalMetricsStatus;
  environmental_impact?: DocumentedEnvironmentalImpact;
  brand?: BrandContext;
}

export function EnergyCardVisual({
  card,
  shareUrl,
  compact = false,
}: {
  card: EnergyCardVisualData;
  shareUrl?: string | null;
  compact?: boolean;
}) {
  const { t, locale, isRTL } = useLocale();

  const formattedDate = React.useMemo(() => {
    if (!card.calculated_at) return '';
    const d = new Date(card.calculated_at);
    if (Number.isNaN(d.getTime())) return '';
    try {
      const loc = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
      return new Intl.DateTimeFormat(loc, { dateStyle: 'medium' }).format(d);
    } catch {
      return d.toISOString().slice(0, 10);
    }
  }, [card.calculated_at, locale]);

  const locationLabel = [card.city, card.province].filter(Boolean).join(isRTL ? '، ' : ', ');
  const batteryLabel =
    card.battery_type === 'lithium'
      ? t('energy_card.battery_lithium')
      : t('energy_card.battery_lead_acid');

  const achCount = card.unlocked_achievement_codes?.length ?? card.unlocked_achievements?.length ?? 0;
  const zoneLabel = card.psh_zone
    ? (locale === 'en' ? card.psh_zone.name_en : locale === 'ar' ? card.psh_zone.name_ar : card.psh_zone.name_fa)
    : null;
  const siteUrl = card.brand?.site_url || shareUrl || '';
  const siteDisplay = card.brand?.site_display || siteUrl.replace(/^https?:\/\//, '');
  const qrValue = card.brand?.site_url || shareUrl || '';

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="energy-card-visual"
      className={`relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-[#04241c] via-[#064e3b] to-[#065f46] text-white shadow-2xl ${
        compact ? 'p-4 sm:p-5' : 'p-6 sm:p-8'
      }`}
    >
      {/* Solar Corona Decorative Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -end-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -start-24 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl"
      />
      {/* Subtle Architectural Solar Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
          backgroundSize: '22px 22px',
        }}
      />

      <div className="relative z-10 space-y-5">
        {/* Top Brand & Date Bar (logo always anchored top-left with proportional light container) */}
        <div
          dir="ltr"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-300/20 pb-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/95 px-3 py-1.5 ring-1 ring-emerald-300/40 shadow-sm sm:h-14">
              <img
                src={DEFAULT_LOGO_SRC}
                alt="AbarEnergy Logo"
                className="h-full w-auto object-contain"
              />
            </div>
            <div dir={isRTL ? 'rtl' : 'ltr'}>
              <div className="text-sm font-extrabold tracking-wide text-emerald-200">
                {card.brand?.brand_en || 'AbarEnergy'}
              </div>
              <div className="text-[11px] text-emerald-100/80">
                {t('energy_card.brand_subtitle')}
              </div>
            </div>
          </div>

          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="flex flex-wrap items-center gap-2 text-xs text-emerald-100/85"
          >
            {siteDisplay && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] backdrop-blur-sm" dir="ltr">
                <Globe className="h-3 w-3 text-emerald-300" />
                {siteDisplay}
              </span>
            )}
            {formattedDate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 backdrop-blur-sm">
                <Calendar className="h-3.5 w-3.5 text-emerald-300" />
                {formattedDate}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-3 py-1 text-emerald-100 ring-1 ring-emerald-300/30">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              {t('energy_card.verified_badge')}
            </span>
          </div>
        </div>

        {/* Identity Headline & Location (Zone only — NO raw PSH) */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-amber-300/95">
              {t('energy_card.identity_label')}
            </p>
            <h3 className="mt-1 font-heading text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {card.display_name?.trim() || t('energy_card.default_owner_title')}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-emerald-100/85">
              {locationLabel && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  {locationLabel}
                </span>
              )}
              {zoneLabel && (
                <span
                  data-testid="energy-card-psh-zone"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-100"
                >
                  <Sun className="h-3 w-3 text-amber-300" />
                  {zoneLabel}
                </span>
              )}
            </div>
          </div>

          {achCount > 0 && (
            <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 sm:self-auto">
              <Award className="h-4 w-4 text-amber-300" />
              <span>
                {achCount} {t('energy_card.achievements_count_label')}
              </span>
            </div>
          )}
        </div>

        {/* 3 Core Solar Engineering KPIs (NO panel count text) */}
        <div className={compact ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-3' : 'grid grid-cols-1 gap-3 sm:grid-cols-3'}>
          <div className={`rounded-2xl border border-emerald-300/20 bg-black/20 backdrop-blur-sm ${compact ? 'p-3' : 'p-3.5'}`}>
            <div className="flex items-center gap-1.5 text-[11px] leading-snug text-emerald-200/90">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              <span>{t('energy_card.kpi_array_capacity')}</span>
            </div>
            <div className={`mt-2 font-mono font-extrabold text-amber-300 ${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`} dir="ltr">
              {card.actual_array_capacity_kw} kW
            </div>
            <div className="mt-1 break-words text-[11px] leading-snug text-emerald-100/80" dir="ltr">
              {card.panel_model_name} ({Number(card.panel_rated_power_w)}W)
            </div>
          </div>

          <div className={`rounded-2xl border border-emerald-300/20 bg-black/20 backdrop-blur-sm ${compact ? 'p-3' : 'p-3.5'}`}>
            <div className="flex items-center gap-1.5 text-[11px] leading-snug text-emerald-200/90">
              <Battery className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              <span>{t('energy_card.kpi_battery')}</span>
            </div>
            <div className={`mt-2 font-mono font-extrabold text-white ${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`} dir="ltr">
              {card.battery_capacity_ah} Ah
            </div>
            <div className="mt-1 break-words text-[11px] leading-snug text-emerald-100/80">
              {batteryLabel} ({card.battery_energy_kwh} kWh)
            </div>
          </div>

          <div className={`rounded-2xl border border-emerald-300/20 bg-black/20 backdrop-blur-sm ${compact ? 'p-3' : 'p-3.5'}`}>
            <div className="flex items-center gap-1.5 text-[11px] leading-snug text-emerald-200/90">
              <Zap className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>{t('energy_card.kpi_daily_energy')}</span>
            </div>
            <div className={`mt-2 font-mono font-extrabold text-white ${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`} dir="ltr">
              {card.daily_consumption_kwh} kWh/day
            </div>
            <div className="mt-1 break-words text-[11px] leading-snug text-emerald-100/80 font-mono" dir="ltr">
              {Number(card.daily_consumption_wh).toLocaleString('en-US')} Wh/d
            </div>
          </div>
        </div>

        {/* Achievements Strip (if any) */}
        {card.unlocked_achievements && card.unlocked_achievements.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {card.unlocked_achievements.map((ach) => {
              const title =
                locale === 'en'
                  ? ach.title_en || ach.title_fa
                  : locale === 'ar'
                  ? ach.title_ar || ach.title_fa
                  : ach.title_fa;
              return (
                <span
                  key={ach.code}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-emerald-100 ring-1 ring-white/15"
                >
                  <Award className="h-3 w-3 text-amber-300" />
                  {title}
                </span>
              );
            })}
          </div>
        )}

        {/* Environmental Positive Impact Section (15-Year-Old Zagros Oak) */}
        <div
          data-testid="environmental-impact-section"
          className="rounded-2xl border border-emerald-300/25 bg-emerald-950/45 p-4 backdrop-blur-md"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex shrink-0 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-900/40 p-2.5">
              <ZagrosOakIllustration className="h-20 w-20" />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-200">
                  <Leaf className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>{t('energy_card.env_section_title')}</span>
                </div>

                {card.environmental_impact?.available || (card.environmental_metrics?.available && card.environmental_metrics?.status === 'VERIFIED') ? (
                  <span
                    data-testid="env-status-badge"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-300/40"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {card.environmental_impact?.available
                      ? (locale === 'fa' ? 'برآورد مستند' : locale === 'ar' ? 'تقدير موثق' : 'Documented Estimate')
                      : t('energy_card.env_status_verified')}
                  </span>
                ) : (
                  <span
                    data-testid="env-status-badge"
                    className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-300/35"
                  >
                    <Clock className="h-3 w-3" />
                    {t('energy_card.env_status_pending')}
                  </span>
                )}
              </div>

              {!card.environmental_impact?.available && (
                <div className="text-xs text-emerald-100/90">
                  <span className="font-semibold">{t('energy_card.oak_species_label')}</span>{' '}
                  <span className="font-mono text-[11px] text-emerald-200/90" dir="ltr">
                    ({card.environmental_metrics?.reference_tree_species || 'Quercus brantii Lindl.'} •{' '}
                    {card.environmental_metrics?.reference_tree_age_years || 15} {t('energy_card.oak_age_unit')})
                  </span>
                </div>
              )}

              {card.environmental_impact?.available ? (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-300/20 bg-black/25 px-3 py-2">
                      <div className="text-[10px] text-emerald-200/80">{t('energy_card.env_co2_avoided_label')}</div>
                      <div className="mt-0.5 font-mono text-base font-extrabold text-emerald-300" dir="ltr">
                        {(card.environmental_impact.annual_co2_avoided_kg ?? 0).toLocaleString('en-US')} kg CO₂e/yr
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-300/20 bg-black/25 px-3 py-2">
                      <div className="text-[10px] text-emerald-200/80">
                        {locale === 'fa'
                          ? 'معادل تقریبی درختان شهری (US EPA)'
                          : locale === 'ar'
                          ? 'المكافئ التقريبي للأشجار الحضرية'
                          : 'Est. Urban Tree Equivalent (US EPA)'}
                      </div>
                      <div className="mt-0.5 font-mono text-base font-extrabold text-amber-300" dir="ltr">
                        {card.environmental_impact.urban_tree_equivalent_annual ?? '—'}
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] text-emerald-100/75">
                    {locale === 'fa'
                      ? 'برآورد تقریبی بر اساس ضریب شبکه ایران (Ember/OWID 2025) و شاخص درخت شهری آژانس محیط‌زیست آمریکا (US EPA).'
                      : locale === 'ar'
                      ? 'تقدير تقريبي بناءً على معامل شبكة إيران (Ember/OWID 2025) ومعامل الأشجار الحضرية (US EPA).'
                      : 'Approximate estimate based on Ember/OWID 2025 Iran grid intensity & US EPA urban tree equivalency.'}
                  </p>
                </div>
              ) : card.environmental_metrics?.available &&
              card.environmental_metrics?.status === 'VERIFIED' &&
              card.environmental_metrics?.annual_co2_avoided_kg != null ? (
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-300/20 bg-black/25 px-3 py-2">
                    <div className="text-[10px] text-emerald-200/80">{t('energy_card.env_co2_avoided_label')}</div>
                    <div className="mt-0.5 font-mono text-base font-extrabold text-emerald-300" dir="ltr">
                      {card.environmental_metrics.annual_co2_avoided_kg.toLocaleString('en-US')} kg CO₂/yr
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-300/20 bg-black/25 px-3 py-2">
                    <div className="text-[10px] text-emerald-200/80">{t('energy_card.env_tree_eq_label')}</div>
                    <div className="mt-0.5 font-mono text-base font-extrabold text-amber-300" dir="ltr">
                      {card.environmental_metrics.tree_equivalent_annual ?? '—'}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  data-testid="env-unavailable-explanation"
                  className="rounded-xl border border-amber-300/20 bg-black/25 p-2.5 text-[11px] leading-relaxed text-emerald-100/85"
                >
                  <p className="font-medium text-amber-200">{t('energy_card.env_tree_eq_label')}</p>
                  <p className="mt-1 text-emerald-100/75">{t('energy_card.env_unavailable_explanation')}</p>
                </div>
              )}

              {!card.environmental_impact?.available && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-emerald-100/70">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-emerald-300 shrink-0" />
                    {t('energy_card.env_source_label')}:{' '}
                    {card.environmental_metrics?.source_title ||
                      'Askari et al. (2017); Mahdavi et al. (2020); Arsalani et al. (2025)'}
                  </span>
                  {card.environmental_metrics?.doi && (
                    <span className="font-mono" dir="ltr">
                      DOI: {card.environmental_metrics.doi}
                    </span>
                  )}
                  {card.environmental_metrics?.valid_from && (
                    <span className="font-mono" dir="ltr">
                      Valid: {card.environmental_metrics.valid_from}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer: QR Code + Brand Notice (NO internal 0.76 / 1.25 coefficients) */}
        <div className="flex flex-col gap-4 border-t border-emerald-300/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-[11px] text-emerald-100/80">
            <p className="font-medium text-emerald-200">
              {locale === 'fa'
                ? 'طراحی مهندسی سیستم‌های انرژی خورشیدی — AbarEnergy'
                : locale === 'ar'
                ? 'التصميم الهندسي لأنظمة الطاقة الشمسية — AbarEnergy'
                : 'AbarEnergy — Solar Energy Systems Engineering'}
            </p>
          </div>

          {qrValue && (
            <div className="flex items-center gap-3 self-start rounded-2xl bg-white p-2 text-emerald-950 shadow-md sm:self-auto">
              <QrCodeSvg value={qrValue} size={76} />
              <div className="pe-1 text-[10px] leading-tight">
                <div className="font-bold text-emerald-900">{t('energy_card.scan_qr')}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
