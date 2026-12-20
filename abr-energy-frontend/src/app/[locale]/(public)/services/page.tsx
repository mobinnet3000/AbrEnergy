'use client';

import {
  ArrowLeft,
  ArrowRight,
  Sun,
  Zap,
  Shield,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Calculator,
  Compass,
} from 'lucide-react';
import { useServices } from '@/hooks/use-api';
import { CardLoading, BreadcrumbTrail, InternalPageShell } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { useLocale } from '@/i18n';
import { hasValidSlug } from '@/lib/slug';

import { LocalizedLink } from '@/i18n/localized-link';
const serviceIcons = [Sun, Zap, Shield];

interface ServiceItem {
  id: string;
  title: string;
  slug: string;
  short_description?: string;
  image_url?: string;
  features?: string[];
  status?: string;
}

function ServiceCard({
  service,
  i,
  isRTL,
}: {
  service: ServiceItem;
  i: number;
  isRTL: boolean;
}) {
  const { t } = useLocale();
  const Icon = serviceIcons[i % 3];
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;
  const code = `SRV-0${i + 1}`;

  return (
    <LocalizedLink href={`/services/${service.slug}`} className="group block h-full">
      <article className="card-engineering relative flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface-subtle">
          {service.image_url ? (
            <img
              src={service.image_url}
              alt={service.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <TechnicalBlueprintPlaceholder variant="solar" tag={code} />
          )}
          <div className="absolute end-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-lg border border-primary/25 bg-card/95 text-primary shadow-xs">
            <Icon className="h-4 w-4" aria-hidden />
          </div>
        </div>

        <div className="flex flex-1 flex-col p-6">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold text-primary tabular-nums-tech">
              {code}
            </span>
          </div>

          <h3
            dir="auto"
            className="font-heading mb-2.5 text-lg font-bold text-foreground transition-colors group-hover:text-primary"
          >
            {service.title}
          </h3>

          {service.short_description && (
            <p
              dir="auto"
              className="mb-5 text-sm leading-relaxed text-muted-foreground line-clamp-3"
            >
              {service.short_description}
            </p>
          )}

          {Array.isArray(service.features) && service.features.length > 0 && (
            <ul className="mb-5 space-y-2 border-t border-border/70 pt-4">
              {service.features.slice(0, 3).map((f, idx) => (
                <li
                  key={idx}
                  dir="auto"
                  className="flex items-start gap-2 text-xs text-foreground/85"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                  <span className="line-clamp-1">{f}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-all group-hover:gap-2.5">
              <span>{t('common.read_more')}</span>
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums-tech">
              0{i + 1}
            </span>
          </div>
        </div>
      </article>
    </LocalizedLink>
  );
}

export default function ServicesPage() {
  const { locale, isRTL, t } = useLocale();
  const { data: services, isLoading, isError, refetch } = useServices();
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const raw = Array.isArray(services?.results)
    ? services.results
    : Array.isArray(services)
      ? services
      : [];

  // Exclude services without valid slug or inactive services
  const items: ServiceItem[] = (raw as ServiceItem[]).filter(
    (s) => hasValidSlug(s.slug) && (s.status === 'active' || !s.status),
  );

  const scopeLabels =
    locale === 'fa'
      ? {
          tag: 'دامنه خدمات مهندسی',
          activeLabel: 'سرویس‌های فعال مهندسی',
          stdLabel: 'استاندارد طراحی و اجرا',
          calcLabel: 'محاسبه‌گر خورشیدی',
          ctaTitle: 'نیاز به طراحی یا مشاوره تخصصی نیروگاه دارید؟',
          ctaDesc: 'تیم مهندسی AbarEnergy آماده ارزیابی فنی، شبیه‌سازی تولید و ارائه پیشنهاد اجرایی است.',
        }
      : locale === 'ar'
        ? {
            tag: 'نطاق الخدمات الهندسية',
            activeLabel: 'الخدمات الهندسية النشطة',
            stdLabel: 'معايير التصميم والتنفيذ',
            calcLabel: 'حاسبة الطاقة الشمسية',
            ctaTitle: 'هل تحتاج إلى استشارة هندسية لمشروعك الشمسي؟',
            ctaDesc: 'فريق AbarEnergy الهندسي جاهز لتقييم الموقع وتقديم العرض الفني والتنفيذي.',
          }
        : {
            tag: 'EPC ENGINEERING SCOPE',
            activeLabel: 'Active Engineering Services',
            stdLabel: 'Design & Execution Standard',
            calcLabel: 'Solar Calculator',
            ctaTitle: 'Need tailored solar EPC engineering?',
            ctaDesc: 'AbarEnergy engineers deliver site assessment, yield modeling, and turnkey execution.',
          };

  return (
    <InternalPageShell>
      {/* ===== SPLIT HEADER ===== */}
      <section className="border-b border-border bg-surface-subtle/70 py-8 sm:py-12">
        <div className="container-page">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('home.services_title') },
            ]}
            className="mb-6"
          />

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                <Compass className="h-3.5 w-3.5" aria-hidden />
                {t('services.what_we_do')}
              </span>
              <h1
                dir="auto"
                className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
              >
                {t('home.services_title')}
              </h1>
              <p
                dir="auto"
                className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base"
              >
                {t('home.services_subtitle')}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LocalizedLink
                  href="/contact"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-strong"
                >
                  <span>{t('services.get_consultation')}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden />
                </LocalizedLink>
                <LocalizedLink
                  href="/calculator"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-brand-soft/40"
                >
                  <Calculator className="h-4 w-4 text-primary" aria-hidden />
                  <span>{scopeLabels.calcLabel}</span>
                </LocalizedLink>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-[#086634]/25 bg-[#080B09] p-6 text-slate-100 shadow-md">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
                />
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span dir="ltr" className="font-mono text-xs font-semibold text-emerald-400">
                    AbarEnergy • EPC
                  </span>
                  <span className="text-[11px] font-medium text-slate-300">{scopeLabels.tag}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-[11px] text-slate-400">{scopeLabels.activeLabel}</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-emerald-400 tabular-nums-tech">
                      {isLoading ? '—' : items.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-[11px] text-slate-400">{scopeLabels.stdLabel}</p>
                    <p dir="ltr" className="mt-1 font-mono text-lg font-bold text-white">
                      IEC / PV
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SERVICES GRID ===== */}
      <section className="section-padding">
        <div className="container-page">
          {isLoading ? (
            <CardLoading count={6} />
          ) : isError ? (
            <div className="rounded-xl border border-dashed border-destructive/40 bg-card p-12 text-center">
              <AlertCircle className="mx-auto mb-3 h-10 w-10 text-destructive/80" />
              <p className="mb-4 text-sm font-semibold text-foreground">{t('common.error')}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-brand-strong"
              >
                <RefreshCw className="h-3.5 w-3.5" /> {t('products.retry')}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card py-20 text-center text-muted-foreground">
              {t('services.not_found')}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((s, i) => (
                <ServiceCard key={s.id} service={s} i={i} isRTL={isRTL} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===== CONSULTATION BANNER ===== */}
      <section className="pb-14 sm:pb-20">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-2xl border border-[#086634]/30 bg-[#080B09] p-8 text-slate-100 shadow-lg sm:p-10">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
            />
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="font-heading text-xl font-bold text-white sm:text-2xl">
                  {scopeLabels.ctaTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {scopeLabels.ctaDesc}
                </p>
              </div>
              <LocalizedLink
                href="/contact"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#086634] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#064B2B]"
              >
                <span>{t('services.get_consultation')}</span>
                <ArrowIcon className="h-4 w-4" aria-hidden />
              </LocalizedLink>
            </div>
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
