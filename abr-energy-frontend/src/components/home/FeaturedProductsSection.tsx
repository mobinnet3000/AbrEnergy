'use client';
import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useFeaturedPublicProducts, usePublicProductCategories } from '@/hooks/use-api';
import { useLocale } from '@/i18n';
import { CardLoading } from '@/components/shared';
import { ProductCard, flattenCategoryTree } from '@/components/products/public';
import { homepageCopy } from '@/lib/homepage';
import { hasValidSlug } from '@/lib/slug';
import { isHomepagePreviewEnabled, previewProducts } from '@/lib/homepage-preview';
import type { HomepageSection, ProductListItem } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
function featuredItems(data: unknown): ProductListItem[] {
  if (Array.isArray(data)) return data as ProductListItem[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: ProductListItem[] }).results;
  }
  return [];
}

export function FeaturedProductsSection({ cms }: {
  cms?: { items?: ProductListItem[] | null; section?: HomepageSection | null; pending?: boolean } | null;
}) {
  const { locale, t, isRTL } = useLocale();
  const preview = isHomepagePreviewEnabled();
  const cmsGiven = cms?.items !== undefined && cms?.items !== null;
  const isPending = cms?.pending === true;
  const { data, isLoading } = useFeaturedPublicProducts(undefined, { enabled: !cmsGiven && !isPending });
  const { data: categoriesData } = usePublicProductCategories();

  const hookProducts = useMemo(() => featuredItems(data), [data]);
  const baseProducts = cmsGiven ? (cms.items as ProductListItem[]) : hookProducts;
  const products = (baseProducts.length > 0 || !preview ? baseProducts : previewProducts).filter(
    (p) => hasValidSlug(p.slug),
  );
  const loading = cmsGiven ? false : isLoading;
  const cmsDisabled = !!cms?.section && cms.section.enabled === false;

  const title = homepageCopy(cms?.section?.title, t('home.featured_title'), locale);
  const subtitle = homepageCopy(cms?.section?.subtitle, t('home.featured_subtitle'), locale);

  const categoryTitles = useMemo(() => {
    const map = new Map<string, string>();
    const roots = Array.isArray(categoriesData)
      ? categoriesData
      : Array.isArray(categoriesData?.results)
        ? categoriesData.results
        : [];
    for (const { category } of flattenCategoryTree(roots)) {
      map.set(category.id, category.title);
    }
    return map;
  }, [categoriesData]);

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const filterOptions = useMemo(() => {
    const used = new Set<string>();
    const options: { id: string; title: string }[] = [];
    for (const p of products) {
      if (!p.category || used.has(p.category)) continue;
      const catTitle = categoryTitles.get(p.category);
      if (!catTitle) continue;
      used.add(p.category);
      options.push({ id: p.category, title: catTitle });
    }
    return options;
  }, [products, categoryTitles]);

  const activeFilter = filterOptions.some((o) => o.id === categoryFilter) ? categoryFilter : 'all';
  const visibleProducts = useMemo(
    () => (activeFilter === 'all' ? products : products.filter((p) => p.category === activeFilter)),
    [products, activeFilter],
  );

  const selectFilter = useCallback((id: string) => {
    setCategoryFilter(id);
  }, []);

  if (loading) {
    return (
      <section data-section="featured" aria-busy="true" className="section-padding border-b border-border bg-surface-subtle">
        <div className="container-page">
          <CardLoading count={4} />
        </div>
      </section>
    );
  }

  if (cmsDisabled || products.length === 0) return null;

  const showFilter = filterOptions.length > 1;
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="featured"
      data-testid="featured-products"
      aria-labelledby="homepage-featured-heading"
      className="section-padding border-b border-border/80 bg-surface-subtle/75"
    >
      <div className="container-page">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase text-primary">
              {t('products.label')}
            </p>
            <h2 id="homepage-featured-heading" className="font-heading text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground md:text-base">
              {subtitle}
            </p>
          </div>
          <LocalizedLink
            href="/products"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:text-brand-strong transition-colors"
          >
            <span>{t('common.view_all')}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden />
          </LocalizedLink>
        </div>

        {showFilter && (
          <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label={t('products.filter_category')}>
            <button
              type="button"
              onClick={() => selectFilter('all')}
              aria-pressed={activeFilter === 'all'}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeFilter === 'all'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40'
              }`}
            >
              {t('products.all_categories')}
            </button>
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectFilter(opt.id)}
                aria-pressed={activeFilter === opt.id}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeFilter === opt.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40'
                }`}
              >
                {opt.title}
              </button>
            ))}
          </div>
        )}

        <div data-testid="featured-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.slice(0, 8).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryTitle={product.category ? categoryTitles.get(product.category) : undefined}
              tone="light"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
