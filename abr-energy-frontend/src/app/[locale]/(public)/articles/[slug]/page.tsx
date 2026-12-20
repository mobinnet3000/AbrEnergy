'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  User,
  Tag,
} from 'lucide-react';
import type { AxiosError } from 'axios';
import axiosInstance from '@/api/axios';
import { sanitizeHtml } from '@/lib/sanitize';
import { useLocale } from '@/i18n';
import type { Locale } from '@/i18n/config';
import type { Article } from '@/types';
import { InternalPageShell, PageLoading, BreadcrumbTrail, FallbackLanguageBanner } from '@/components/shared';
import { ErrorState, NotFoundState } from '@/components/shared/states';

import { LocalizedLink } from '@/i18n/localized-link';
function statusOf(error: unknown): number | undefined {
  return (error as AxiosError)?.response?.status;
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

export default function ArticleDetailPage() {
  const { locale, isRTL, t } = useLocale();
  const params = useParams();
  const slug = params?.slug as string;
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;
  const intlLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-SA' : 'en-US';

  const {
    data: article,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Article>({
    queryKey: ['article', slug],
    queryFn: () => axiosInstance.get(`/articles/${slug}/`).then((r) => r.data),
    enabled: !!slug,
  });

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  // Related articles: fetch only when article has category, scoped to published
  const { data: allArticles } = useQuery({
    queryKey: ['articles', 'related', article?.category_title],
    queryFn: () =>
      axiosInstance
        .get('/articles/', { params: { status: 'published' } })
        .then((r) => r.data),
    enabled: !!article?.category_title,
    staleTime: 5 * 60 * 1000,
  });

  const related = useMemo(() => {
    if (!allArticles || !article) return [];
    const items = Array.isArray((allArticles as { results?: Article[] })?.results)
      ? (allArticles as { results: Article[] }).results
      : Array.isArray(allArticles)
        ? (allArticles as Article[])
        : [];
    return items
      .filter((a) => a.slug !== article.slug && (a.category_title === article.category_title || !article.category_title))
      .slice(0, 3);
  }, [allArticles, article]);

  if (isLoading) {
    return (
      <InternalPageShell>
        <div className="container-page py-20">
          <PageLoading />
        </div>
      </InternalPageShell>
    );
  }

  if (isError || !article) {
    const status = statusOf(error);
    const is404 = status === 404 || (!isError && !article);
    const is429 = status === 429;
    return (
      <InternalPageShell>
        <div className="container-page py-20">
          {is404 ? (
            <NotFoundState
              title={t('articles.article_not_found')}
              message={t('articles.article_gone_hint')}
            />
          ) : (
            <ErrorState
              title={is429 ? (t('common.rate_limit_title') || 'محدودیت درخواست') : t('common.error')}
              message={
                is429
                  ? (t('common.rate_limit_hint') || 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.')
                  : t('admin.failed_load_articles')
              }
              action={{ label: t('products.retry'), onClick: () => refetch() }}
            />
          )}
          <div className="flex flex-wrap justify-center gap-3 pb-20">
            <LocalizedLink
              href="/articles"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              {t('articles.back_to_articles')}
            </LocalizedLink>
          </div>
        </div>
      </InternalPageShell>
    );
  }

  // Extract headings for Table of Contents
  const headings: { id: string; text: string }[] = [];
  const contentWithIds = sanitizeHtml(article.content || '').replace(
    /<h2[^>]*>(.*?)<\/h2>/gi,
    (_match, p1, offset) => {
      const id = `heading-${offset}`;
      const text = p1.replace(/<[^>]*>/g, '').trim();
      if (text) {
        headings.push({ id, text });
      }
      return `<h2 id="${id}">${p1}</h2>`;
    },
  );

  const readTime = calculateReadingTime(article.content, locale);
  const displayDate = article.publish_date || article.created_at;

  return (
    <InternalPageShell>
      {/* Reading progress bar */}
      <motion.div
        className="fixed top-0 start-0 end-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#086634] via-[#10B981] to-[#34D399]"
        style={{ scaleX }}
      />

      {/* ===== EDITORIAL HEADER ===== */}
      <section className="border-b border-border bg-surface-subtle/70 py-8 sm:py-12">
        <div className="container-page max-w-5xl">
          <BreadcrumbTrail
            trail={[
              { label: t('common.back_home'), href: '/' },
              { label: t('articles.title'), href: '/articles' },
              { label: article.title },
            ]}
            className="mb-6"
          />

          <FallbackLanguageBanner isFallback={(article as unknown as { is_fallback?: boolean })?.is_fallback} />

          <div className="max-w-3xl">
            {article.category_title && (
              <span className="mb-3 inline-flex items-center rounded-md border border-primary/20 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-primary">
                {article.category_title}
              </span>
            )}
            <h1
              dir="auto"
              className="font-heading mb-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl leading-[1.2]"
            >
              {article.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              {article.author_name && (
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" aria-hidden />
                  <span>{article.author_name}</span>
                </span>
              )}
              {displayDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden />
                  <span>
                    {new Date(displayDate).toLocaleDateString(intlLocale, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </span>
              )}
              {readTime && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden />
                  <span>{readTime}</span>
                </span>
              )}
              {typeof article.view_count === 'number' && (
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-primary" aria-hidden />
                  <span>
                    {article.view_count} {t('articles.views')}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===== COVER IMAGE ===== */}
      {article.cover_image_url && (
        <section className="container-page max-w-5xl pt-8 sm:pt-10">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <img
              src={article.cover_image_url}
              alt={article.title}
              className="aspect-[2.1/1] w-full object-cover"
              loading="eager"
            />
          </div>
        </section>
      )}

      {/* ===== READER BODY ===== */}
      <section className="section-padding">
        <div className="container-page max-w-5xl">
          <div className={headings.length > 0 ? 'grid gap-10 lg:grid-cols-12' : ''}>
            {/* Sticky TOC on desktop when headings exist */}
            {headings.length > 0 && (
              <aside className="lg:order-2 lg:col-span-4">
                <div className="rounded-2xl border border-border bg-card p-5 shadow-xs lg:sticky lg:top-24">
                  <p className="font-mono mb-3 text-xs font-semibold uppercase tracking-wider text-primary">
                    {t('articles.table_of_contents')}
                  </p>
                  <nav className="space-y-2 border-s-2 border-primary/20 ps-3">
                    {headings.map((h) => (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        className="block text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {h.text}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>
            )}

            <div className={headings.length > 0 ? 'lg:order-1 lg:col-span-8' : 'mx-auto max-w-4xl'}>
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
                <div
                  dir="auto"
                  className="prose prose-neutral max-w-none text-base leading-relaxed text-foreground/85 dark:prose-invert [&_h2]:font-heading [&_h3]:font-heading [&_h2]:text-foreground [&_h3]:text-foreground [&_p]:leading-relaxed [&_a]:text-primary [&_a:hover]:underline [&_img]:rounded-xl"
                >
                  <div dangerouslySetInnerHTML={{ __html: contentWithIds }} />
                </div>

                {Array.isArray(article.tags) && article.tags.length > 0 && (
                  <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-border pt-6">
                    <Tag className="me-1 h-4 w-4 text-primary" aria-hidden />
                    {article.tags.map((tag: { id: string; title: string }) => (
                      <span
                        key={tag.id}
                        className="rounded-md border border-primary/20 bg-brand-soft px-3 py-1 text-xs font-medium text-primary"
                      >
                        {tag.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Corporate CTA */}
              <div className="relative mt-10 overflow-hidden rounded-2xl border border-[#086634]/30 bg-[#080B09] p-8 text-slate-100 shadow-lg sm:p-10">
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#10B981] to-[#064B2B]"
                />
                <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                  <div className="max-w-lg">
                    <span dir="ltr" className="font-mono text-[11px] font-semibold text-emerald-400">
                      AbarEnergy • TECHNICAL DESK
                    </span>
                    <p className="font-heading mt-1 text-xl font-bold text-white">
                      {t('articles.cta_title')}
                    </p>
                    <p className="mt-2 text-sm text-slate-300">{t('articles.cta_desc')}</p>
                  </div>
                  <LocalizedLink
                    href="/contact"
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#086634] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#064B2B]"
                  >
                    <span>{t('contact.title')}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden />
                  </LocalizedLink>
                </div>
              </div>

              {/* Related Articles */}
              {related.length > 0 && (
                <section className="mt-14 border-t border-border pt-10">
                  <h2 className="font-heading mb-6 text-xl font-bold text-foreground">
                    {t('articles.related')}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {related.map((a) => (
                      <LocalizedLink key={a.id} href={`/articles/${a.slug}`} className="group block">
                        <div className="card-engineering flex h-full flex-col justify-between p-4">
                          <div>
                            {a.category_title && (
                              <p className="text-[11px] font-semibold text-primary">
                                {a.category_title}
                              </p>
                            )}
                            <h3
                              dir="auto"
                              className="font-heading mt-1.5 text-sm font-bold text-foreground transition-colors line-clamp-2 group-hover:text-primary"
                            >
                              {a.title}
                            </h3>
                          </div>
                          {(a.publish_date || a.created_at) && (
                            <p className="mt-3 text-[11px] text-muted-foreground">
                              {new Date(a.publish_date || a.created_at || '').toLocaleDateString(
                                intlLocale,
                                { year: 'numeric', month: 'short' },
                              )}
                            </p>
                          )}
                        </div>
                      </LocalizedLink>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
