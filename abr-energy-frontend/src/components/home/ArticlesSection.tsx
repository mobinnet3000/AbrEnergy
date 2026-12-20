'use client';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useArticles } from '@/hooks/use-api';
import { useLocale } from '@/i18n';
import { resolveMediaUrl } from '@/lib/media-url';
import { CardLoading } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { homepageCopy } from '@/lib/homepage';
import { hasValidSlug } from '@/lib/slug';
import type { HomepageSection } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
function formatPublishDate(iso: string, locale: string): string | null {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const loc = locale === 'en' ? 'en-US' : locale === 'ar' ? 'ar-SA' : 'fa-IR';
    return d.toLocaleDateString(loc, { dateStyle: 'medium' });
  } catch {
    return null;
  }
}

export function ArticlesSection({ cms }: {
  cms?: { items?: Record<string, unknown>[] | null; section?: HomepageSection | null; pending?: boolean } | null;
}) {
  const { t, locale, isRTL } = useLocale();
  const hasCmsItems = cms?.items !== undefined && cms?.items !== null;
  const isPending = cms?.pending === true;
  const { data: articlesData, isLoading: articlesLoading } = useArticles(
    { is_featured: 'true' },
    { enabled: !hasCmsItems && !isPending },
  );
  const hookArticles = Array.isArray(articlesData?.results)
    ? articlesData.results
    : Array.isArray(articlesData)
      ? articlesData
      : [];

  if (cms?.section && cms.section.enabled === false) return null;

  const articles = (hasCmsItems ? (cms.items as Record<string, unknown>[]) : hookArticles).filter(
    (a: Record<string, unknown>) => hasValidSlug(a.slug),
  );
  const loading = hasCmsItems ? false : articlesLoading;
  const title = homepageCopy(cms?.section?.title, t('home.articles_title'), locale);
  const subtitle = homepageCopy(cms?.section?.subtitle, t('home.articles_subtitle'), locale);

  if (!loading && articles.length === 0) return null;

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="articles"
      data-testid="articles-editorial"
      aria-labelledby="homepage-articles-heading"
      className="section-padding border-b border-border/80 bg-transparent"
    >
      <div className="container-page">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase text-primary">
              {t('articles.label')}
            </p>
            <h2 id="homepage-articles-heading" className="font-heading text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground md:text-base">
              {subtitle}
            </p>
          </div>
          <LocalizedLink
            href="/articles"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:text-brand-strong transition-colors"
          >
            <span>{t('common.view_all')}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden />
          </LocalizedLink>
        </div>

        {loading ? (
          <CardLoading count={3} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 3).map((a: Record<string, unknown>, idx: number) => {
              const publishDate = typeof a.publish_date === 'string' && a.publish_date
                ? formatPublishDate(a.publish_date, locale)
                : null;
              const coverUrl = (a as { cover_image_url?: string }).cover_image_url;
              const categoryTitle = (a as { category_title?: string }).category_title || t('articles.label');

              return (
                <LocalizedLink
                  key={(a.id as string) || (a.slug as string) || `art-${idx}`}
                  href={`/articles/${a.slug}`}
                  className="group block h-full"
                >
                  <article className="card-engineering flex h-full flex-col overflow-hidden">
                    <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-surface-subtle">
                      {coverUrl ? (
                        <img
                          src={resolveMediaUrl(coverUrl)}
                          alt={a.title as string}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <TechnicalBlueprintPlaceholder variant="article" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="mb-1.5 text-xs font-semibold text-primary">
                        {categoryTitle}
                      </p>
                      <h3 className="font-heading text-base font-bold leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-2">
                        {a.title as string}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground line-clamp-2">
                        {(a as { short_description?: string }).short_description || ''}
                      </p>
                      {publishDate && (
                        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                          <time dateTime={a.publish_date as string}>{publishDate}</time>
                        </p>
                      )}
                    </div>
                  </article>
                </LocalizedLink>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
