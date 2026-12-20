'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  RefreshCw,
  MapPin,
  Zap,
  ArrowLeft,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useProjects } from '@/hooks/use-api';
import { CardLoading, BreadcrumbTrail, InternalPageShell } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { useLocale } from '@/i18n';
import { hasValidSlug } from '@/lib/slug';
import {
  formatProjectType,
  formatProjectStatus,
  formatProjectLocation,
} from '@/lib/project-helpers';
import type { Project } from '@/types';
import type { Locale } from '@/i18n/config';

import { LocalizedLink } from '@/i18n/localized-link';
function ProjectCard({
  project,
  locale,
  isRTL,
}: {
  project: Project;
  locale: Locale;
  isRTL: boolean;
}) {
  const { t } = useLocale();
  const formattedType = formatProjectType(project.project_type, locale);
  const formattedStatus = formatProjectStatus(project.status, locale);
  const formattedLocation = formatProjectLocation(project.location, locale);
  const hasCapacity = typeof project.capacity === 'number' && project.capacity > 0;
  const isCompleted = project.status === 'completed';
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <LocalizedLink href={`/projects/${project.slug}`} className="group block h-full">
      <article className="card-engineering flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-surface-subtle">
          {project.cover_image ? (
            <img
              src={project.cover_image}
              alt={project.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <TechnicalBlueprintPlaceholder
              variant="project"
              tag={formattedType || 'PV PLANT'}
            />
          )}

          {project.cover_image && formattedType && (
            <div className="absolute start-3 top-3 rounded-md border border-primary/25 bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-xs">
              {formattedType}
            </div>
          )}

          {hasCapacity && (
            <div className="absolute end-3 bottom-3 inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-[#080B09]/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300 shadow-xs tabular-nums-tech">
              <Zap className="h-3 w-3 text-emerald-400" aria-hidden />
              <span>{project.capacity} kW</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <h3
              dir="auto"
              className="font-heading text-base font-bold text-foreground transition-colors group-hover:text-primary line-clamp-2"
            >
              {project.title}
            </h3>
            {formattedLocation && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                <span dir="auto">{formattedLocation}</span>
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
              <span
                className={`h-2 w-2 rounded-full ${
                  isCompleted ? 'bg-[#086634] dark:bg-emerald-400' : 'bg-amber-500'
                }`}
                aria-hidden
              />
              <span>{formattedStatus || '—'}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-primary transition-all group-hover:gap-1.5">
              <span>{t('common.read_more')}</span>
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </div>
      </article>
    </LocalizedLink>
  );
}

export default function ProjectsPage() {
  const { locale, isRTL, t } = useLocale();
  const { data: projects, isLoading, isError, refetch } = useProjects();
  const [selectedType, setSelectedType] = useState<string>('all');

  const raw = Array.isArray(projects?.results)
    ? projects.results
    : Array.isArray(projects)
      ? projects
      : [];

  // Exclude projects without a valid slug (backend already enforces visibility rules)
  const items: Project[] = useMemo(
    () => (raw as Project[]).filter((p) => hasValidSlug(p.slug)),
    [raw],
  );

  const projectTypes = useMemo(() => {
    const types = Array.from(
      new Set(
        items
          .map((p) => p.project_type)
          .filter((v): v is NonNullable<Project['project_type']> => Boolean(v)),
      ),
    );
    return types;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedType === 'all') return items;
    return items.filter((p) => p.project_type === selectedType);
  }, [items, selectedType]);

  const telemetry = useMemo(() => {
    const totalCapacity = items.reduce(
      (sum, p) => sum + (typeof p.capacity === 'number' && p.capacity > 0 ? p.capacity : 0),
      0,
    );
    const completedCount = items.filter((p) => p.status === 'completed').length;
    return {
      totalCount: items.length,
      totalCapacity,
      completedCount,
    };
  }, [items]);

  const labels =
    locale === 'fa'
      ? {
          telemetryTitle: 'شاخص‌های واقعی پورتفولیو',
          totalProjects: 'پروژه ثبت‌شده',
          totalCapacity: 'ظرفیت کل نیروگاه‌ها',
          completed: 'پروژه تکمیل‌شده',
          showing: 'نمایش',
        }
      : locale === 'ar'
        ? {
            telemetryTitle: 'مؤشرات محفظة المشاريع',
            totalProjects: 'مشاريع مسجلة',
            totalCapacity: 'السعة الإجمالية',
            completed: 'مشاريع مكتملة',
            showing: 'عرض',
          }
        : {
            telemetryTitle: 'PORTFOLIO TELEMETRY',
            totalProjects: 'Recorded Projects',
            totalCapacity: 'Installed Capacity',
            completed: 'Completed Plants',
            showing: 'Showing',
          };

  return (
    <InternalPageShell>
      {/* ===== PORTFOLIO HEADER WITH REAL TELEMETRY ===== */}
      <section className="border-b border-border bg-surface-subtle/70 py-8 sm:py-12">
        <div className="container-page">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('projects.title') },
            ]}
            className="mb-6"
          />

          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                <Layers className="h-3.5 w-3.5" aria-hidden />
                {t('projects.portfolio_label')}
              </span>
              <h1
                dir="auto"
                className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
              >
                {t('projects.title')}
              </h1>
              <p
                dir="auto"
                className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base"
              >
                {t('projects.subtitle')}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-[#086634]/25 bg-[#080B09] p-5 text-slate-100 shadow-md">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
                />
                <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span dir="ltr" className="font-mono text-[11px] font-semibold text-emerald-400">
                    AbarEnergy • PV PORTFOLIO
                  </span>
                  <span className="text-[11px] text-slate-400">{labels.telemetryTitle}</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <p className="text-[10px] text-slate-400">{labels.totalProjects}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums-tech">
                      {isLoading ? '—' : telemetry.totalCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <p className="text-[10px] text-slate-400">{labels.completed}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-emerald-400 tabular-nums-tech">
                      {isLoading ? '—' : telemetry.completedCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <p className="text-[10px] text-slate-400">{labels.totalCapacity}</p>
                    <p dir="ltr" className="mt-1 font-mono text-lg font-bold text-white tabular-nums-tech">
                      {isLoading ? '—' : telemetry.totalCapacity > 0 ? `${telemetry.totalCapacity} kW` : 'PV'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FILTERS & GRID ===== */}
      <section className="section-padding">
        <div className="container-page">
          {!isLoading && !isError && projectTypes.length > 1 && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-3 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedType('all')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selectedType === 'all'
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'border border-border bg-surface-subtle text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  {t('common.view_all')}
                </button>
                {projectTypes.map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setSelectedType(pt)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                      selectedType === pt
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'border border-border bg-surface-subtle text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {formatProjectType(pt, locale)}
                  </button>
                ))}
              </div>
              <span className="px-2 font-mono text-xs text-muted-foreground tabular-nums-tech">
                {labels.showing}: {filteredItems.length}
              </span>
            </div>
          )}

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
          ) : filteredItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card py-20 text-center text-muted-foreground">
              {t('projects.not_found')}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((p) => (
                <ProjectCard key={p.id} project={p} locale={locale} isRTL={isRTL} />
              ))}
            </div>
          )}
        </div>
      </section>
    </InternalPageShell>
  );
}
