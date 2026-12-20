'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, Layers, Package } from 'lucide-react';
import { useLocale } from '@/i18n';
import { usePublicProductCategories, usePublicProducts } from '@/hooks/use-api';
import { CardLoading, InternalPageHeader, InternalPageShell } from '@/components/shared';
import { ErrorState } from '@/components/shared/states';
import {
  parseCatalogCategory,
  parseCatalogFeatured,
  parseCatalogOrdering,
  parseCatalogPage,
  parseCatalogSearch,
  buildCatalogQuery,
} from '@/lib/catalog-query';
import { hasValidSlug } from '@/lib/slug';
import {
  DEFAULT_PRODUCT_FILTERS,
  ProductCategoryNavigation,
  ProductEmptyState,
  ProductFilters,
  ProductGrid,
  flattenCategoryTree,
  type ProductFilterState,
} from '@/components/products/public';
import type { ProductListItem } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
const PAGE_SIZE = 20;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(val: string): boolean {
  return UUID_REGEX.test(val);
}

function formatLocaleDigits(n: number | string, locale: string): string {
  const numLocale = locale === 'en' ? 'en-US' : locale === 'ar' ? 'ar-EG' : 'fa-IR';
  return Number(n).toLocaleString(numLocale);
}

export function ProductsClient() {
  const { t, locale, isRTL } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = parseCatalogSearch(searchParams.get('search'));
  const urlCategoryRaw = parseCatalogCategory(searchParams.get('category'));
  const urlFeatured = parseCatalogFeatured(searchParams.get('featured'));
  const urlOrdering = parseCatalogOrdering(searchParams.get('ordering'));
  const urlPage = parseCatalogPage(searchParams.get('page'));

  const {
    data: categoriesData,
    isLoading: categoriesLoading,
  } = usePublicProductCategories();
  const categories = useMemo(
    () => (Array.isArray(categoriesData) ? categoriesData : (categoriesData?.results ?? [])),
    [categoriesData],
  );

  const flatCategories = useMemo(() => flattenCategoryTree(categories), [categories]);
  const rootCategoryCount = useMemo(
    () => flatCategories.filter(({ depth, category }) => depth === 0 && hasValidSlug(category.slug)).length,
    [flatCategories],
  );

  // Resolve urlCategory (which may be a slug or a UUID) to the exact category.id expected by DRF.
  const resolvedCategoryId = useMemo(() => {
    if (!urlCategoryRaw) return '';
    const match = flatCategories.find(
      ({ category: c }) =>
        c.id === urlCategoryRaw || c.slug === urlCategoryRaw || c.slug_t === urlCategoryRaw,
    );
    if (match) return match.category.id;
    return isUuid(urlCategoryRaw) ? urlCategoryRaw : (flatCategories.length > 0 ? '' : urlCategoryRaw);
  }, [flatCategories, urlCategoryRaw]);

  const [filters, setFilters] = useState<ProductFilterState>(() => ({
    search: urlSearch,
    categoryId: resolvedCategoryId,
    featuredOnly: urlFeatured,
    ordering: urlOrdering,
  }));
  const [page, setPage] = useState(urlPage);

  // Canonical query snapshot of the URL to prevent navigation loops
  const urlSnapshotRef = useRef('');

  /* eslint-disable react-hooks/set-state-in-effect -- The address bar is
  external state: adopt its snapshot into local state when navigation changes
  it underneath us. Every setter is a guarded no-op when already equal, so
  this converges without looping. */
  useEffect(() => {
    const canonicalQuery = buildCatalogQuery({
      search: urlSearch,
      category: urlCategoryRaw,
      featured: urlFeatured,
      ordering: urlOrdering,
      page: urlPage,
    });
    urlSnapshotRef.current = canonicalQuery;

    const targetCat = resolvedCategoryId || urlCategoryRaw;
    setFilters((prev) => {
      if (
        prev.search === urlSearch &&
        prev.categoryId === targetCat &&
        prev.featuredOnly === urlFeatured &&
        prev.ordering === urlOrdering
      ) {
        return prev;
      }
      return {
        search: urlSearch,
        categoryId: targetCat,
        featuredOnly: urlFeatured,
        ordering: urlOrdering,
      };
    });
    setPage((p) => (p === urlPage ? p : urlPage));
  }, [urlSearch, urlCategoryRaw, resolvedCategoryId, urlFeatured, urlOrdering, urlPage]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const syncUrl = (nextFilters: ProductFilterState, nextPage: number, method: 'push' | 'replace') => {
    const nextQuery = buildCatalogQuery({
      search: nextFilters.search,
      category: nextFilters.categoryId,
      featured: nextFilters.featuredOnly,
      ordering: nextFilters.ordering,
      page: nextPage,
    });
    if (nextQuery !== urlSnapshotRef.current) {
      urlSnapshotRef.current = nextQuery;
      const targetUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      if (method === 'push') {
        router.push(targetUrl);
      } else {
        router.replace(targetUrl);
      }
    }
  };

  const applyFilters = (next: ProductFilterState) => {
    setFilters(next);
    setPage(1);
    syncUrl(next, 1, 'replace');
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    syncUrl(filters, nextPage, 'push');
  };

  const params = useMemo(() => {
    const p: Record<string, string> = { page: String(page) };
    if (filters.search.trim()) p.search = filters.search.trim();
    if (filters.categoryId) p.category = filters.categoryId;
    if (filters.featuredOnly) p.is_featured = 'true';
    if (filters.ordering) p.ordering = filters.ordering;
    return p;
  }, [filters, page]);

  const {
    data: productsData,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = usePublicProducts(params);

  const products: ProductListItem[] = productsData?.results ?? [];
  const count: number = productsData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const categoryTitles = useMemo(() => {
    const map = new Map<string, string>();
    for (const { category } of flatCategories) {
      map.set(category.id, category.title);
    }
    return map;
  }, [flatCategories]);

  return (
    <InternalPageShell>
      {/* Engineering Catalog Hero */}
      <section className="relative border-b border-border bg-surface-subtle/75 tech-grid-bg">
        <div className="container-page">
          <div className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
            <InternalPageHeader
              breadcrumbs={[
                { label: t('products.home_crumb'), href: '/' },
                { label: t('products.title') },
              ]}
              eyebrow={`AbarEnergy • ${t('products.label')}`}
              title={t('products.title')}
              subtitle={t('products.subtitle')}
              actions={
                <LocalizedLink
                  href="/products/category"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/30 bg-card px-4 text-sm font-semibold text-primary shadow-xs transition hover:border-primary hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Layers className="h-4 w-4" aria-hidden />
                  {t('products.categories_label')}
                  <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
                </LocalizedLink>
              }
            />

            {/* Real-data Telemetry Strip */}
            <div className="mb-8 hidden grid-cols-2 gap-3 lg:grid">
              <div className="card-engineering min-w-[140px] px-4 py-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Package className="h-3.5 w-3.5 text-primary" aria-hidden />
                  <span>{t('products.title')}</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums-tech">
                  {productsLoading ? '—' : formatLocaleDigits(count, locale)}
                </p>
              </div>
              <div className="card-engineering min-w-[140px] px-4 py-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Layers className="h-3.5 w-3.5 text-primary" aria-hidden />
                  <span>{t('products.filter_category')}</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums-tech">
                  {categoriesLoading ? '—' : formatLocaleDigits(rootCategoryCount, locale)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Explorer */}
      <section className="border-b border-border py-8 md:py-10">
        <div className="container-page">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-primary" aria-hidden />
              <h2 className="font-heading text-lg font-bold text-foreground sm:text-xl">
                {t('products.filter_category')}
              </h2>
            </div>
            <LocalizedLink
              href="/products/category"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:text-brand-strong hover:underline"
            >
              {t('products.view_all_categories')}
              <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
            </LocalizedLink>
          </div>
          {categoriesLoading ? (
            <CardLoading count={4} />
          ) : (
            <ProductCategoryNavigation categories={categories} tone="light" />
          )}
        </div>
      </section>

      {/* Filters + Product Grid */}
      <section className="section-padding">
        <div className="container-page flex flex-col gap-6">
          <ProductFilters filters={filters} onChange={applyFilters} categories={categories} />

          {productsLoading ? (
            <CardLoading count={6} />
          ) : productsError ? (
            <ErrorState
              title={t('common.error')}
              message={t('products.load_failed')}
              action={
                page > 1
                  ? { label: t('common.first_page') || 'بازگشت به صفحه اول', onClick: () => goToPage(1) }
                  : { label: t('products.retry'), onClick: () => refetchProducts() }
              }
            />
          ) : products.length === 0 ? (
            <ProductEmptyState
              action={
                filters.search || filters.categoryId || filters.featuredOnly || filters.ordering
                  ? { label: t('products.clear_filters'), onClick: () => applyFilters({ ...DEFAULT_PRODUCT_FILTERS }) }
                  : undefined
              }
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
                <p
                  className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
                  role="status"
                  aria-live="polite"
                >
                  <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                  <span className="font-mono font-bold text-foreground tabular-nums-tech">
                    {formatLocaleDigits(count, locale)}
                  </span>
                  <span>{t('products.results_count')}</span>
                </p>
                {totalPages > 1 && (
                  <span className="font-mono text-xs text-muted-foreground tabular-nums-tech">
                    {t('products.page_of')} {formatLocaleDigits(page, locale)} / {formatLocaleDigits(totalPages, locale)}
                  </span>
                )}
              </div>

              <ProductGrid products={products} categoryTitles={categoryTitles} tone="light" />

              {totalPages > 1 && (
                <nav
                  className="mt-6 flex items-center justify-center gap-2"
                  aria-label={t('products.ordering_label')}
                >
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => goToPage(Math.max(1, page - 1))}
                    aria-label={t('common.previous')}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition enabled:hover:border-primary/50 enabled:hover:bg-brand-soft enabled:hover:text-primary disabled:opacity-35"
                  >
                    {isRTL ? <ChevronRight className="h-4 w-4" aria-hidden /> : <ChevronLeft className="h-4 w-4" aria-hidden />}
                  </button>
                  <span
                    className="rounded-xl border border-border bg-surface-subtle px-4 py-2 font-mono text-sm font-semibold text-foreground tabular-nums-tech"
                    aria-current="page"
                  >
                    {t('products.page_of')} {formatLocaleDigits(page, locale)} / {formatLocaleDigits(totalPages, locale)}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => goToPage(Math.min(totalPages, page + 1))}
                    aria-label={t('common.next')}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition enabled:hover:border-primary/50 enabled:hover:bg-brand-soft enabled:hover:text-primary disabled:opacity-35"
                  >
                    {isRTL ? <ChevronLeft className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </InternalPageShell>
  );
}
