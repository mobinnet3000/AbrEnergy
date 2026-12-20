'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Zap,
  Calendar,
  Building2,
  CheckCircle,
} from 'lucide-react';
import type { AxiosError } from 'axios';
import axiosInstance from '@/api/axios';
import { sanitizeHtml } from '@/lib/sanitize';
import { useLocale } from '@/i18n';
import type { ProjectDetail } from '@/types';
import { InternalPageShell, PageLoading, BreadcrumbTrail, FallbackLanguageBanner } from '@/components/shared';
import { ErrorState, NotFoundState } from '@/components/shared/states';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { formatProjectType, formatProjectStatus, formatProjectLocation } from '@/lib/project-helpers';

import { LocalizedLink } from '@/i18n/localized-link';
function statusOf(error: unknown): number | undefined {
  return (error as AxiosError)?.response?.status;
}

export default function ProjectDetailPage() {
  const { locale, isRTL, t } = useLocale();
  const params = useParams();
  const slug = params?.slug as string;
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;
  const intlLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';

  const {
    data: project,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<ProjectDetail>({
    queryKey: ['project', slug],
    queryFn: () => axiosInstance.get(`/projects/${slug}/`).then((r) => r.data),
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

  if (isError || !project) {
    const status = statusOf(error);
    const is404 = status === 404 || (!isError && !project);
    const is429 = status === 429;
    return (
      <InternalPageShell>
        <div className="container-page py-20">
          {is404 ? (
            <NotFoundState
              title={t('projects.project_not_found')}
              message={t('projects.project_gone_hint')}
            />
          ) : (
            <ErrorState
              title={is429 ? (t('common.rate_limit_title') || 'محدودیت درخواست') : t('common.error')}
              message={
                is429
                  ? (t('common.rate_limit_hint') || 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.')
                  : t('admin.failed_load_projects')
              }
              action={{ label: t('products.retry'), onClick: () => refetch() }}
            />
          )}
          <div className="flex flex-wrap justify-center gap-3 pb-20">
            <LocalizedLink
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              {t('projects.back_to_projects')}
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

  const formattedType = formatProjectType(project.project_type, locale);
  const formattedStatus = formatProjectStatus(project.status, locale);
  const formattedLocation = formatProjectLocation(project.location, locale);
  const descriptionHtml = sanitizeHtml(project.description || '');
  const heroImage = project.images?.[0]?.image_url;

  // Filter metrics that have actual values
  const metrics: { label: string; value: string; icon: typeof Zap }[] = [];
  if (typeof project.capacity === 'number' && project.capacity > 0) {
    metrics.push({ label: t('projects.capacity'), value: `${project.capacity} kW`, icon: Zap });
  }
  if (formattedType) {
    metrics.push({ label: t('projects.type'), value: formattedType, icon: Building2 });
  }
  if (formattedStatus) {
    metrics.push({ label: t('projects.status'), value: formattedStatus, icon: CheckCircle });
  }
  if (formattedLocation) {
    metrics.push({ label: t('projects.location'), value: formattedLocation, icon: MapPin });
  }

  return (
    <InternalPageShell>
      {/* ===== CASE STUDY HERO ===== */}
      <section className="border-b border-border bg-surface-subtle/70 py-8 sm:py-12">
        <div className="container-page">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('projects.title'), href: '/projects' },
              { label: project.title },
            ]}
            className="mb-6"
          />

          <FallbackLanguageBanner isFallback={(project as unknown as { is_fallback?: boolean })?.is_fallback} />

          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                  {t('projects.case_study')}
                </span>
                {formattedType && (
                  <span className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground">
                    {formattedType}
                  </span>
                )}
                {formattedStatus && (
                  <span className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {formattedStatus}
                  </span>
                )}
              </div>

              <h1
                dir="auto"
                className="font-heading mb-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl leading-[1.18]"
              >
                {project.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                {formattedLocation && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden />
                    <span dir="auto">{formattedLocation}</span>
                  </span>
                )}
                {typeof project.capacity === 'number' && project.capacity > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-foreground">
                    <Zap className="h-3.5 w-3.5 text-primary" aria-hidden />
                    <span>{project.capacity} kW</span>
                  </span>
                )}
                {project.created_at && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden />
                    <span>
                      {new Date(project.created_at).toLocaleDateString(intlLocale, { year: 'numeric' })}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {heroImage ? (
                  <img
                    src={heroImage}
                    alt={project.images[0]?.alt_text || project.title}
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                ) : (
                  <TechnicalBlueprintPlaceholder
                    variant="project"
                    tag={
                      typeof project.capacity === 'number' && project.capacity > 0
                        ? `${project.capacity} kW`
                        : formattedType || 'CASE STUDY'
                    }
                    title={project.title}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CASE STUDY DOSSIER BODY (8/4 SPLIT) ===== */}
      <section className="section-padding">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Main Column */}
            <div className="space-y-12 lg:col-span-8">
              {descriptionHtml && (
                <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
                  <p className="mb-1 font-mono text-xs font-semibold uppercase text-primary">
                    PROJECT DOSSIER
                  </p>
                  <h2 className="font-heading mb-5 text-2xl font-bold text-foreground">
                    {t('projects.overview')}
                  </h2>
                  <div
                    dir="auto"
                    className="prose prose-neutral max-w-none text-base leading-relaxed text-muted-foreground dark:prose-invert"
                    dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                  />
                </div>
              )}

              {/* Gallery Photos */}
              {project.images && project.images.length > 1 && (
                <div>
                  <div className="mb-6">
                    <span className="mb-2 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                      {t('projects.gallery_label')}
                    </span>
                    <h2 className="font-heading text-2xl font-bold text-foreground">
                      {t('projects.photos')}
                    </h2>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {project.images.slice(1).map((img) => (
                      <div
                        key={img.id}
                        className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
                      >
                        <img
                          src={img.image_url}
                          alt={img.alt_text || project.title}
                          loading="lazy"
                          className="aspect-video w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <aside className="space-y-6 lg:col-span-4">
              {metrics.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                  <p className="mb-1 font-mono text-[11px] font-semibold uppercase text-primary">
                    {t('projects.technical_details')}
                  </p>
                  <h2 className="font-heading mb-5 text-lg font-bold text-foreground">
                    {t('projects.metrics')}
                  </h2>
                  <div className="space-y-3">
                    {metrics.map((m, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-surface-subtle/60 px-4 py-3"
                      >
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          <m.icon className="h-4 w-4 text-primary" aria-hidden />
                          <span>{m.label}</span>
                        </span>
                        <span dir="auto" className="font-heading text-sm font-semibold text-foreground">
                          {m.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="relative overflow-hidden rounded-2xl border border-[#086634]/30 bg-[#080B09] p-6 text-slate-100 shadow-lg lg:sticky lg:top-24">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
                />
                <span dir="ltr" className="font-mono text-[11px] font-semibold text-emerald-400">
                  AbarEnergy • PV PROJECTS
                </span>
                <h2 className="font-heading mt-2 text-xl font-bold text-white">
                  {t('projects.cta_title')}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {t('projects.cta_desc')}
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <LocalizedLink
                    href="/contact"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#086634] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#064B2B]"
                  >
                    <span>{t('projects.cta_button')}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </LocalizedLink>
                  <LocalizedLink
                    href="/projects"
                    className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    {t('projects.back_to_projects')}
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
