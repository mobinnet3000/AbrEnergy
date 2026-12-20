'use client';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { useFeaturedProjects } from '@/hooks/use-api';
import { CardLoading, ErrorState } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { useLocale } from '@/i18n';
import { homepageCopy } from '@/lib/homepage';
import { hasValidSlug } from '@/lib/slug';
import { getEnumLabel } from '@/lib/enum-labels';
import type { HomepageSection } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
export function ProjectsSection({ cms }: {
  cms?: { items?: Record<string, unknown>[] | null; section?: HomepageSection | null; pending?: boolean } | null;
}) {
  const { t, locale, isRTL } = useLocale();
  const hasCmsItems = cms?.items !== undefined && cms?.items !== null;
  const isPending = cms?.pending === true;
  const { data: featured, isLoading, error } = useFeaturedProjects({ enabled: !hasCmsItems && !isPending });
  const hookProjects = Array.isArray(featured?.results)
    ? featured.results
    : Array.isArray(featured)
      ? featured
      : [];

  if (cms?.section && cms.section.enabled === false) return null;

  const projects = (hasCmsItems ? (cms.items as Record<string, unknown>[]) : hookProjects).filter(
    (p: Record<string, unknown>) => hasValidSlug(p.slug),
  );
  const loading = hasCmsItems ? false : isLoading;
  const loadError = hasCmsItems ? null : error;
  const title = homepageCopy(cms?.section?.title, t('home.projects_title'), locale);
  const subtitle = homepageCopy(cms?.section?.subtitle, t('home.projects_subtitle'), locale);

  if (!loading && !loadError && projects.length === 0) return null;

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="projects"
      data-testid="projects-showcase"
      aria-labelledby="homepage-projects-heading"
      className="section-padding border-b border-border/80 bg-surface-subtle/75"
    >
      <div className="container-page">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase text-primary">
              {t('home.projects_subtitle_prefix')}
            </p>
            <h2 id="homepage-projects-heading" className="font-heading text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground md:text-base">
              {subtitle}
            </p>
          </div>
          <LocalizedLink
            href="/projects"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:text-brand-strong transition-colors"
          >
            <span>{t('common.view_all')}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden />
          </LocalizedLink>
        </div>

        {loading ? (
          <CardLoading count={3} />
        ) : loadError ? (
          <ErrorState title={t('common.error')} message={t('common.no_data')} />
        ) : projects.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((p: Record<string, unknown>, idx: number) => {
              const capacity = (p as { capacity?: number }).capacity;
              const rawType = (p.project_type as string) || '';
              const localizedType = rawType ? (getEnumLabel(rawType, locale) ?? rawType) : '';
              const coverImage = (p as { cover_image?: string }).cover_image;
              return (
                <LocalizedLink
                  key={(p.id as string) || (p.slug as string) || `proj-${idx}`}
                  href={`/projects/${p.slug}`}
                  className="group block h-full"
                >
                  <article className="card-engineering flex h-full flex-col overflow-hidden">
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-border bg-surface-subtle">
                      {coverImage ? (
                        <img
                          src={coverImage}
                          alt={p.title as string}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <TechnicalBlueprintPlaceholder variant="project" />
                      )}
                      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        {capacity !== undefined && capacity !== null && (
                          <span
                            dir="ltr"
                            className="tabular-nums-tech rounded-md border border-border bg-card/95 px-2.5 py-1 font-mono text-xs font-semibold text-foreground shadow-xs"
                          >
                            {capacity} kW
                          </span>
                        )}
                        {localizedType && (
                          <span className="rounded-md border border-primary/25 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                            {localizedType}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-heading text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                        {p.title as string}
                      </h3>
                      {Boolean(p.location) && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                          <span>{p.location as string}</span>
                        </p>
                      )}
                    </div>
                  </article>
                </LocalizedLink>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
