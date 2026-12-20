'use client';

import { useMemo } from 'react';
import { ArrowLeft, Folder, Layers, Package, Star } from 'lucide-react';
import { useLocale } from '@/i18n';
import { usePublicProductCategories } from '@/hooks/use-api';
import { CardLoading, InternalPageHeader, InternalPageShell } from '@/components/shared';
import { ErrorState } from '@/components/shared/states';
import { ScrollReveal } from '@/components/home/ScrollReveal';
import { hasValidSlug } from '@/lib/slug';
import { ProductEmptyState } from '@/components/products/public';
import type { ProductCategory } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
function formatLocaleDigits(n: number | string, locale: string): string {
  const numLocale = locale === 'en' ? 'en-US' : locale === 'ar' ? 'ar-EG' : 'fa-IR';
  return Number(n).toLocaleString(numLocale);
}

export function CategoryIndexClient() {
  const { t, locale } = useLocale();
  const {
    data: categoriesData,
    isLoading,
    isError,
    refetch,
  } = usePublicProductCategories();

  const rawCategories: ProductCategory[] = useMemo(() => {
    if (Array.isArray(categoriesData)) return categoriesData as ProductCategory[];
    const res = (categoriesData as { results?: ProductCategory[] } | null)?.results;
    return Array.isArray(res) ? res : [];
  }, [categoriesData]);

  // Group root categories and eliminate duplicates caused by flat lists containing nested children.
  const roots: ProductCategory[] = useMemo(() => {
    const hasRoots = rawCategories.some((c: ProductCategory) => !c.parent);
    const list = hasRoots ? rawCategories.filter((c: ProductCategory) => !c.parent) : rawCategories;
    return [...list]
      .filter((c: ProductCategory) => c.is_active !== false && hasValidSlug(c.slug))
      .sort((a: ProductCategory, b: ProductCategory) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  }, [rawCategories]);

  return (
    <InternalPageShell>
      {/* Engineering Taxonomy Header */}
      <section className="relative border-b border-border bg-surface-subtle/75 tech-grid-bg">
        <div className="container-page relative z-10">
          <InternalPageHeader
            breadcrumbs={[
              { label: t('products.home_crumb'), href: '/' },
              { label: t('products.title'), href: '/products' },
              { label: t('products.categories_crumb') },
            ]}
            eyebrow={`AbarEnergy • ${t('products.categories_label')}`}
            title={t('products.categories_title')}
            subtitle={t('products.categories_subtitle')}
            actions={
              <LocalizedLink
                href="/products"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/30 bg-card px-4 text-sm font-semibold text-primary shadow-xs transition hover:border-primary hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Package className="h-4 w-4" aria-hidden />
                {t('products.all_products')}
                <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
              </LocalizedLink>
            }
          />
        </div>
      </section>

      {/* Main Hierarchy Listing */}
      <section className="section-padding">
        <div className="container-page flex flex-col gap-8">
          {isLoading ? (
            <div data-testid="category-index-loading" className="flex flex-col gap-6">
              <CardLoading count={4} />
            </div>
          ) : isError ? (
            <ErrorState
              title={t('common.error')}
              message={t('products.load_failed')}
              action={{ label: t('products.retry'), onClick: () => refetch() }}
            />
          ) : roots.length === 0 ? (
            <ProductEmptyState />
          ) : (
            <>
              {/* Quick Jump Rail for Root Categories */}
              <nav
                aria-label={t('products.categories_label')}
                className="flex gap-2 overflow-x-auto pb-2 snap-x"
              >
                {roots.map((root) => (
                  <a
                    key={root.id}
                    href={`#cat-${root.slug}`}
                    className="shrink-0 snap-start rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition hover:border-primary/50 hover:bg-brand-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {root.title}
                  </a>
                ))}
              </nav>

              {/* Top-Level Categories with Subcategory Cards */}
              <div className="flex flex-col gap-8">
                {roots.map((root: ProductCategory, index: number) => {
                  const children: ProductCategory[] = (root.children ?? [])
                    .filter((c: ProductCategory) => c.is_active !== false && hasValidSlug(c.slug))
                    .sort((a: ProductCategory, b: ProductCategory) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

                  return (
                    <ScrollReveal key={root.id} variant="slide-up" delay={index * 0.04}>
                      <section
                        id={`cat-${root.slug}`}
                        aria-labelledby={`heading-${root.slug}`}
                        className="card-engineering border-s-4 border-s-primary p-6 md:p-8"
                      >
                        {/* Root Category Header Row */}
                        <div className="flex flex-col gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3.5">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
                              <Folder className="h-6 w-6" aria-hidden />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h2
                                  id={`heading-${root.slug}`}
                                  dir="auto"
                                  className="font-heading text-xl font-bold tracking-tight text-foreground md:text-2xl"
                                >
                                  {root.title}
                                </h2>
                                {root.is_featured && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                    <Star className="h-3 w-3" aria-hidden />
                                    {t('products.featured_badge')}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 font-mono text-xs font-medium text-muted-foreground tabular-nums-tech">
                                {children.length > 0
                                  ? `${formatLocaleDigits(children.length, locale)} ${t('products.subcategories_title')}`
                                  : t('products.no_subcategories')}
                              </p>
                            </div>
                          </div>

                          <LocalizedLink
                            href={`/products/category/${root.slug}`}
                            aria-label={`${t('products.view_category_main')} ${root.title}`}
                            className="inline-flex items-center gap-2 self-start rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-primary sm:self-auto"
                          >
                            {t('products.view_category_main')}
                            <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
                          </LocalizedLink>
                        </div>

                        {/* Nested Subcategories */}
                        {children.length > 0 ? (
                          <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {children.map((child: ProductCategory, childIdx: number) => (
                              <SubcategoryCard key={child.id} category={child} index={childIdx + 1} locale={locale} />
                            ))}
                          </div>
                        ) : (
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-surface-subtle/60 px-5 py-4">
                            <p className="text-sm text-muted-foreground">{t('products.no_subcategories')}</p>
                            <LocalizedLink
                              href={`/products/category/${root.slug}`}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-brand-strong hover:underline"
                            >
                              {t('products.explore_category')}
                              <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
                            </LocalizedLink>
                          </div>
                        )}
                      </section>
                    </ScrollReveal>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </InternalPageShell>
  );
}

function SubcategoryCard({
  category,
  index,
  locale,
}: {
  category: ProductCategory;
  index: number;
  locale: string;
}) {
  const { t } = useLocale();
  const grandChildren = (category.children ?? []).filter(
    (c: ProductCategory) => c.is_active !== false && hasValidSlug(c.slug),
  );

  return (
    <LocalizedLink
      href={`/products/category/${category.slug}`}
      className="group flex h-full flex-col justify-between gap-3 rounded-xl border border-border bg-surface-subtle/50 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card hover:shadow-sm focus-visible:outline-2 focus-visible:outline-primary"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Layers className="h-4 w-4" aria-hidden />
          </span>
          <span
            aria-hidden
            className="font-mono text-xs font-semibold text-muted-foreground tabular-nums-tech"
            dir="ltr"
          >
            {String(index).padStart(2, '0')}
          </span>
        </div>
        <h3 dir="auto" className="font-heading mt-1 text-base font-bold text-foreground transition-colors group-hover:text-primary">
          {category.title}
        </h3>
        {grandChildren.length > 0 && (
          <p className="font-mono text-xs text-muted-foreground tabular-nums-tech">
            {formatLocaleDigits(grandChildren.length, locale)} {t('products.subcategories_title')}
          </p>
        )}
      </div>

      <span className="inline-flex items-center gap-1.5 border-t border-border/60 pt-2.5 text-xs font-semibold text-primary">
        {t('products.view_category')}
        <ArrowLeft
          className="h-3.5 w-3.5 transition-transform duration-300 rtl:rotate-0 rotate-180 rtl:group-hover:-translate-x-1 group-hover:translate-x-1"
          aria-hidden
        />
      </span>
    </LocalizedLink>
  );
}
