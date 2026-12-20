'use client';

import { useMemo, useState } from 'react';
import {
  User,
  Calendar,
  Clock,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { useArticles } from '@/hooks/use-api';
import { CardLoading, BreadcrumbTrail, InternalPageShell } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { useLocale } from '@/i18n';
import { hasValidSlug } from '@/lib/slug';
import type { Locale } from '@/i18n/config';

import { LocalizedLink } from '@/i18n/localized-link';
function formatLocalizedDate(dateStr: string, locale: Locale): string {
  const intlLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';
  return new Date(dateStr).toLocaleDateString(intlLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function calculateReadingTime(html: string | undefined, locale: Locale): string | null {
  if (!html) return null;
  const text = html.replace(/<[^>]*>/g, '').trim();
  if (!text) return null;
  const words = text.split(/\s+/).length;
  const mins = Math.max(1, Math.round(words / 200));
  if (locale === 'fa') return `${mins.toLocaleString('fa-IR')} دقیقه مطالعه`;
  if (locale === 'ar') return `${mins.toLocaleString('ar-SA')} دقائق للقراءة`;
  return `${mins} min read`;
}

interface ArticleItem {
  id: string;
  title: string;
  slug: string;
  short_description?: string;
  content?: string;
  cover_image_url?: string;
  category_title?: string;
  author_name?: string;
  publish_date?: string;
  created_at?: string;
  status?: string;
}

function ArticleCard({
  article,
  featured,
  locale,
  isRTL,
}: {
  article: ArticleItem;
  featured?: boolean;
  locale: Locale;
  isRTL: boolean;
}) {
  const { t } = useLocale();
  const readTime = calculateReadingTime(article.content, locale);
  const displayDate = article.publish_date || article.created_at;
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  if (featured) {
    return (
      <LocalizedLink href={`/articles/${article.slug}`} className="group block">
        <article className="card-engineering grid overflow-hidden lg:grid-cols-12">
          <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-surface-subtle lg:col-span-6 lg:aspect-auto lg:min-h-[320px] lg:border-b-0 lg:border-e">
            {article.cover_image_url ? (
              <img
                src={article.cover_image_url}
                alt={article.title}
                loading="eager"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <TechnicalBlueprintPlaceholder
                variant="article"
                tag={article.category_title || 'ARTICLE'}
              />
            )}
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {article.category_title && (
                  <span className="inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {article.category_title}
                  </span>
                )}
                {readTime && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" aria-hidden />
                    {readTime}
                  </span>
                )}
              </div>

              <h2
                dir="auto"
                className="font-heading text-xl font-bold text-foreground transition-colors group-hover:text-primary sm:text-2xl md:text-3xl"
              >
                {article.title}
              </h2>

              {article.short_description && (
                <p
                  dir="auto"
                  className="mt-3 text-sm leading-relaxed text-muted-foreground line-clamp-3 sm:text-base"
                >
                  {article.short_description}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-4">
                {article.author_name && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" aria-hidden />
                    {article.author_name}
                  </span>
                )}
                {displayDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden />
                    {formatLocalizedDate(displayDate, locale)}
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 font-semibold text-primary transition-all group-hover:gap-2">
                <span>{t('common.read_more')}</span>
                <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
              </span>
            </div>
          </div>
        </article>
      </LocalizedLink>
    );
  }

  return (
    <LocalizedLink href={`/articles/${article.slug}`} className="group block h-full">
      <article className="card-engineering flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-surface-subtle">
          {article.cover_image_url ? (
            <img
              src={article.cover_image_url}
              alt={article.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <TechnicalBlueprintPlaceholder
              variant="article"
              tag={article.category_title || 'ARTICLE'}
            />
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            {article.category_title && (
              <span className="inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                {article.category_title}
              </span>
            )}
            <h3
              dir="auto"
              className="font-heading mt-2.5 text-base font-bold text-foreground transition-colors line-clamp-2 group-hover:text-primary"
            >
              {article.title}
            </h3>
            {article.short_description && (
              <p
                dir="auto"
                className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-2"
              >
                {article.short_description}
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-3">
              {displayDate && <span>{formatLocalizedDate(displayDate, locale)}</span>}
              {readTime && <span>{readTime}</span>}
            </div>
            <span className="inline-flex items-center gap-1 font-semibold text-primary">
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </div>
      </article>
    </LocalizedLink>
  );
}

export default function ArticlesPage() {
  const { locale, isRTL, t } = useLocale();
  const { data, isLoading, isError, refetch } = useArticles();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const raw = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data)
      ? data
      : [];

  // Exclude unpublished articles and items without valid slug
  const articles: ArticleItem[] = useMemo(
    () =>
      (raw as ArticleItem[]).filter(
        (a) => hasValidSlug(a.slug) && (a.status === 'published' || !a.status),
      ),
    [raw],
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          articles
            .map((a) => a.category_title)
            .filter((v): v is string => Boolean(v)),
        ),
      ),
    [articles],
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return articles;
    return articles.filter((a) => a.category_title === selectedCategory);
  }, [articles, selectedCategory]);

  const featured = filtered.length > 0 ? filtered[0] : null;
  const rest = filtered.slice(1);

  const countLabel =
    locale === 'fa'
      ? 'مقاله فنی منتشرشده'
      : locale === 'ar'
        ? 'مقالات تقنية منشورة'
        : 'Published Articles';

  return (
    <InternalPageShell>
      {/* ===== EDITORIAL MASTHEAD ===== */}
      <section className="border-b border-border bg-surface-subtle/70 py-8 sm:py-12">
        <div className="container-page">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('articles.title') },
            ]}
            className="mb-6"
          />

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                <BookOpen className="h-3.5 w-3.5" aria-hidden />
                {t('articles.label')}
              </span>
              <h1
                dir="auto"
                className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
              >
                {t('articles.title')}
              </h1>
              <p
                dir="auto"
                className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base"
              >
                {t('articles.subtitle')}
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-2xs">
              <span className="font-mono text-2xl font-bold text-primary tabular-nums-tech">
                {isLoading ? '—' : articles.length}
              </span>
              <span className="text-xs font-medium text-muted-foreground">{countLabel}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CONTENT ===== */}
      <section className="section-padding">
        <div className="container-page">
          {!isLoading && !isError && categories.length > 1 && (
            <div className="mb-8 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {t('common.view_all')}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  {cat}
                </button>
              ))}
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
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card py-20 text-center text-muted-foreground">
              {t('articles.not_found')}
            </div>
          ) : (
            <div className="space-y-8">
              {featured && (
                <ArticleCard
                  article={featured}
                  featured
                  locale={locale}
                  isRTL={isRTL}
                />
              )}
              {rest.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((a) => (
                    <ArticleCard
                      key={a.id}
                      article={a}
                      locale={locale}
                      isRTL={isRTL}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </InternalPageShell>
  );
}
