'use client';
import { ArrowLeft, ArrowRight, Wrench } from 'lucide-react';
import { useServices } from '@/hooks/use-api';
import { CardLoading, ErrorState } from '@/components/shared';
import { useLocale } from '@/i18n';
import { homepageCopy } from '@/lib/homepage';
import { hasValidSlug } from '@/lib/slug';
import type { HomepageSection } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
export function ServicesSection({ cms }: {
  cms?: { items?: Record<string, unknown>[] | null; section?: HomepageSection | null; pending?: boolean } | null;
}) {
  const { locale, t, isRTL } = useLocale();
  const hasCmsItems = cms?.items !== undefined && cms?.items !== null;
  const isPending = cms?.pending === true;
  const { data: servicesData, isLoading: servicesLoading, error: servicesError, refetch } = useServices({
    enabled: !hasCmsItems && !isPending,
  });
  const hookServices = Array.isArray(servicesData?.results)
    ? servicesData.results
    : Array.isArray(servicesData)
      ? servicesData
      : [];

  if (cms?.section && cms.section.enabled === false) return null;

  const services = (hasCmsItems ? (cms.items as Record<string, unknown>[]) : hookServices).filter(
    (s: Record<string, unknown>) => hasValidSlug(s.slug),
  );
  const loading = hasCmsItems ? false : servicesLoading;
  const error = hasCmsItems ? null : servicesError;
  const title = homepageCopy(cms?.section?.title, t('home.services_title'), locale);
  const subtitle = homepageCopy(cms?.section?.subtitle, t('home.services_subtitle'), locale);

  if (!loading && !error && services.length === 0) return null;

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="services"
      aria-labelledby="homepage-services-heading"
      data-testid="services-section"
      className="section-padding border-b border-border/80 bg-transparent"
    >
      <div className="container-page">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase text-primary">
              {t('services.what_we_do')}
            </p>
            <h2 id="homepage-services-heading" className="font-heading text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground md:text-base">
              {subtitle}
            </p>
          </div>
          <LocalizedLink
            href="/services"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:text-brand-strong transition-colors"
          >
            <span>{t('common.view_all')}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden />
          </LocalizedLink>
        </div>

        {loading ? (
          <CardLoading count={3} />
        ) : error ? (
          <ErrorState
            title={t('common.error')}
            message={t('common.no_data')}
            action={{ label: t('products.retry'), onClick: () => refetch() }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((s: Record<string, unknown>, i: number) => (
              <LocalizedLink
                key={(s.id as string) ?? i}
                href={`/services/${(s.slug as string) || ''}`}
                className="group block h-full"
              >
                <article className="card-engineering flex h-full flex-col p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                      <Wrench className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="font-mono text-lg font-bold text-muted-foreground/40 tabular-nums-tech">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="font-heading text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {s.title as string}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-7 text-muted-foreground line-clamp-3">
                    {(s.short_description as string) || ''}
                  </p>

                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <span>{t('services.explore')}</span>
                    <ArrowIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden />
                  </span>
                </article>
              </LocalizedLink>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
