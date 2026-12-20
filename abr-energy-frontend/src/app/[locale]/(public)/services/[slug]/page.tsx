'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Sun,
  Zap,
  Shield,
  Clock,
  BarChart3,
  Leaf,
  Calculator,
} from 'lucide-react';
import type { AxiosError } from 'axios';
import axiosInstance from '@/api/axios';
import { sanitizeHtml } from '@/lib/sanitize';
import { useLocale } from '@/i18n';
import type { Service } from '@/types';
import { InternalPageShell, PageLoading, BreadcrumbTrail, FallbackLanguageBanner } from '@/components/shared';
import { ErrorState, NotFoundState } from '@/components/shared/states';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';

import { LocalizedLink } from '@/i18n/localized-link';
function statusOf(error: unknown): number | undefined {
  return (error as AxiosError)?.response?.status;
}

const processSteps = [
  { icon: Sun, title: 'services.step_consultation', desc: 'services.step_consultation_desc' },
  { icon: Zap, title: 'services.step_design', desc: 'services.step_design_desc' },
  { icon: Shield, title: 'services.step_implementation', desc: 'services.step_implementation_desc' },
  { icon: Clock, title: 'services.step_optimization', desc: 'services.step_optimization_desc' },
];

const techAdvantages = [
  { icon: BarChart3, title: 'services.advantage_efficiency', desc: 'services.advantage_efficiency_desc' },
  { icon: Shield, title: 'services.advantage_reliability', desc: 'services.advantage_reliability_desc' },
  { icon: Leaf, title: 'services.advantage_sustainability', desc: 'services.advantage_sustainability_desc' },
];

export default function ServiceDetailPage() {
  const { locale, isRTL, t } = useLocale();
  const params = useParams();
  const slug = params?.slug as string;
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const {
    data: service,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Service>({
    queryKey: ['service', slug],
    queryFn: () => axiosInstance.get(`/services/${slug}/`).then((r) => r.data),
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <InternalPageShell>
        <div className="container-page py-20">
          <PageLoading />
        </div>
      </InternalPageShell>
    );
  }

  if (isError || !service) {
    const status = statusOf(error);
    const is404 = status === 404 || (!isError && !service);
    const is429 = status === 429;
    return (
      <InternalPageShell>
        <div className="container-page py-20">
          {is404 ? (
            <NotFoundState
              title={t('services.service_not_found')}
              message={t('services.service_gone_hint')}
            />
          ) : (
            <ErrorState
              title={is429 ? (t('common.rate_limit_title') || 'محدودیت درخواست') : t('common.error')}
              message={
                is429
                  ? (t('common.rate_limit_hint') || 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.')
                  : t('admin.failed_load_services')
              }
              action={{ label: t('products.retry'), onClick: () => refetch() }}
            />
          )}
          <div className="flex flex-wrap justify-center gap-3 pb-20">
            <LocalizedLink
              href="/services"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              {t('services.back_to_services')}
            </LocalizedLink>
            <LocalizedLink
              href="/contact"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-brand-strong"
            >
              {t('contact.title')}
            </LocalizedLink>
          </div>
        </div>
      </InternalPageShell>
    );
  }

  const descriptionHtml = sanitizeHtml(service.description || '');
  const hasFeatures = Array.isArray(service.features) && service.features.length > 0;
  const calcLabel =
    locale === 'fa'
      ? 'محاسبه‌گر خورشیدی'
      : locale === 'ar'
        ? 'حاسبة الطاقة الشمسية'
        : 'Solar Calculator';

  return (
    <InternalPageShell>
      {/* ===== ASYMMETRIC TECHNICAL HERO ===== */}
      <section className="border-b border-border bg-surface-subtle/70 py-8 sm:py-12">
        <div className="container-page">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('home.services_title'), href: '/services' },
              { label: service.title },
            ]}
            className="mb-6"
          />

          <FallbackLanguageBanner isFallback={(service as unknown as { is_fallback?: boolean })?.is_fallback} />

          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <span className="mb-3 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                {service.category_title || t('services.what_we_do')}
              </span>
              <h1
                dir="auto"
                className="font-heading mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
              >
                {service.title}
              </h1>
              {service.short_description && (
                <p
                  dir="auto"
                  className="mb-6 max-w-2xl text-base leading-relaxed text-muted-foreground"
                >
                  {service.short_description}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <LocalizedLink
                  href="/contact"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-strong"
                >
                  <span>{t('services.get_quote')}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden />
                </LocalizedLink>
                <LocalizedLink
                  href="/services"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-brand-soft/40"
                >
                  <span>{t('services.back_to_services')}</span>
                </LocalizedLink>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {service.image_url ? (
                  <img
                    src={service.image_url}
                    alt={service.title}
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                ) : (
                  <TechnicalBlueprintPlaceholder
                    variant="solar"
                    tag="AbarEnergy • SPEC"
                    title={service.title}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SPECIFICATION BODY (8/4 SPLIT) ===== */}
      <section className="section-padding">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Main Column */}
            <div className="space-y-12 lg:col-span-8">
              {descriptionHtml && (
                <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
                  <p className="mb-1 font-mono text-xs font-semibold uppercase text-primary">
                    TECHNICAL OVERVIEW
                  </p>
                  <h2 className="font-heading mb-5 text-2xl font-bold text-foreground">
                    {t('services.overview')}
                  </h2>
                  <div
                    dir="auto"
                    className="prose prose-neutral max-w-none text-base leading-relaxed text-muted-foreground dark:prose-invert"
                    dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                  />
                </div>
              )}

              {hasFeatures && (
                <div>
                  <div className="mb-6">
                    <span className="mb-2 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                      {t('services.what_you_get')}
                    </span>
                    <h2 className="font-heading text-2xl font-bold text-foreground">
                      {t('services.features')}
                    </h2>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {service.features!.map((f, i) => (
                      <div
                        key={i}
                        className="card-engineering flex items-start gap-3 p-4"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-soft text-primary">
                          <Check className="h-4 w-4" aria-hidden />
                        </span>
                        <span dir="auto" className="text-sm font-medium text-foreground">
                          {f}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Execution Process */}
              <div>
                <div className="mb-6">
                  <span className="mb-2 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                    {t('services.how_we_work')}
                  </span>
                  <h2 className="font-heading text-2xl font-bold text-foreground">
                    {t('services.process')}
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {processSteps.map((step, i) => (
                    <div
                      key={i}
                      className="card-engineering flex flex-col p-5"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                          <step.icon className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="font-mono text-xs font-bold text-muted-foreground tabular-nums-tech">
                          0{i + 1}
                        </span>
                      </div>
                      <h3 className="font-heading mb-1.5 text-sm font-bold text-foreground">
                        {t(step.title)}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {t(step.desc)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sticky Sidebar */}
            <aside className="space-y-6 lg:col-span-4">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                <p className="mb-1 font-mono text-[11px] font-semibold uppercase text-primary">
                  {t('services.why_choose_us')}
                </p>
                <h2 className="font-heading mb-5 text-lg font-bold text-foreground">
                  {t('services.technical_advantages')}
                </h2>
                <div className="space-y-4">
                  {techAdvantages.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-xl border border-border/70 bg-surface-subtle/60 p-3.5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                        <item.icon className="h-4 w-4" aria-hidden />
                      </span>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground">
                          {t(item.title)}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {t(item.desc)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[#086634]/30 bg-[#080B09] p-6 text-slate-100 shadow-lg lg:sticky lg:top-24">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
                />
                <span dir="ltr" className="font-mono text-[11px] font-semibold text-emerald-400">
                  AbarEnergy • EPC QUOTE
                </span>
                <h2 className="font-heading mt-2 text-xl font-bold text-white">
                  {t('services.cta_title')}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {t('services.cta_desc')}
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <LocalizedLink
                    href="/contact"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#086634] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#064B2B]"
                  >
                    <span>{t('contact.title')}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </LocalizedLink>
                  <LocalizedLink
                    href="/calculator"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    <Calculator className="h-4 w-4 text-emerald-400" aria-hidden />
                    <span>{calcLabel}</span>
                  </LocalizedLink>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
