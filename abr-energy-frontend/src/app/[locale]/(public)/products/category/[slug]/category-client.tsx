'use client';
import { useMemo } from 'react';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, Layers, Package } from 'lucide-react';
import type { AxiosError } from 'axios';
import { useLocale } from '@/i18n';
import {
  usePublicProductCategories,
  usePublicProductCategory,
  usePublicProducts,
} from '@/hooks/use-api';
import { CardLoading, InternalPageShell, PageLoading } from '@/components/shared';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { ErrorState, NotFoundState } from '@/components/shared/states';
import { ScrollReveal } from '@/components/home/ScrollReveal';
import { sanitizeHtml } from '@/lib/sanitize';
import { resolveMediaUrl } from '@/lib/media-url';
import { parseCatalogPage } from '@/lib/catalog-query';
import {
  ProductBreadcrumbs,
  ProductCategoryNavigation,
  ProductEmptyState,
  ProductGrid,
  flattenCategoryTree,
  type Crumb,
} from '@/components/products/public';
import type { ProductCategory, ProductListItem } from '@/types';

import { LocalizedLink, localizeHref } from '@/i18n/localized-link';
const PAGE_SIZE = 20;

function formatLocaleDigits(n: number | string, locale: string): string {
  const numLocale = locale === 'en' ? 'en-US' : locale === 'ar' ? 'ar-EG' : 'fa-IR';
  return Number(n).toLocaleString(numLocale);
}

function statusOf(error: unknown): number | undefined {
  return (error as AxiosError)?.response?.status;
}

export function CategoryClient({
  slug,
  previewCategory,
}: {
  slug: string;
  previewCategory?: import('@/types').ProductCategoryDetail | null;
}) {
  const { t, locale, isRTL } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = parseCatalogPage(searchParams.get('page'));

  const goToPage = (nextPage: number) => {
    const query = nextPage > 1 ? `?page=${nextPage}` : '';
    router.push(`${pathname}${query}`);
  };

  const isPreview = previewCategory !== undefined;
  const {
    data: fetchedCategory,
    isLoading: categoryLoading,
    isError: categoryError,
    error: categoryErr,
    refetch: refetchCategory,
  } = usePublicProductCategory(slug, { enabled: !isPreview });
  const category = (isPreview ? previewCategory : fetchedCategory) as typeof fetchedCategory;

  const { data: treeData } = usePublicProductCategories();
  const tree = useMemo(
    () => (Array.isArray(treeData) ? treeData : (treeData?.results ?? [])),
    [treeData],
  );

  const flat = useMemo(() => flattenCategoryTree(tree), [tree]);
  const byId = useMemo(() => {
    const map = new Map<string, ProductCategory>();
    for (const { category: node } of flat) map.set(node.id, node);
    return map;
  }, [flat]);

  // Active node within the tree (matches canonical or translated slug).
  const activeNode = useMemo(
    () => flat.find(({ category: node }) => node.slug === slug || node.slug_t === slug)?.category,
    [flat, slug],
  );
  const children = useMemo(() => activeNode?.children ?? [], [activeNode]);

  // Parent breadcrumb chain (root → direct parent), resolved from the tree.
  const parentCrumbs: Crumb[] = useMemo(() => {
    const chain: Crumb[] = [];
    const startId = category?.parent ?? activeNode?.parent ?? null;
    let currentId = startId;
    const guard = new Set<string>();
    while (currentId && !guard.has(currentId)) {
      guard.add(currentId);
      const node = byId.get(currentId);
      if (!node) break;
      chain.unshift({ label: node.title, href: `/products/category/${node.slug}` });
      currentId = node.parent;
    }
    return chain;
  }, [byId, category?.parent, activeNode?.parent]);

  const categoryId = category?.id;
  const productParams = useMemo(
    () => ({ category: categoryId ?? '', page: String(page) }),
    [categoryId, page],
  );
  const {
    data: productsData,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = usePublicProducts(productParams, { enabled: !!categoryId });

  const products: ProductListItem[] = productsData?.results ?? [];
  const count: number = productsData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const categoryTitles = useMemo(() => {
    const map = new Map<string, string>();
    for (const { category: node } of flat) map.set(node.id, node.title);
    return map;
  }, [flat]);

  if (categoryLoading) {
    return (
      <InternalPageShell>
        <div className="container-page py-16">
          <PageLoading />
        </div>
      </InternalPageShell>
    );
  }

  if (categoryError || !category) {
    const status = statusOf(categoryErr);
    const gone = status === 404 || (!categoryError && !category);
    const is429 = status === 429;
    return (
      <InternalPageShell>
        <div className="container-page py-16">
          {gone ? (
            <NotFoundState title={t('products.category_not_found')} message={t('products.product_gone_hint')} />
          ) : (
            <ErrorState
              title={is429 ? (t('common.rate_limit_title') || 'محدودیت درخواست') : t('common.error')}
              message={is429 ? (t('common.rate_limit_hint') || 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.') : t('products.load_failed')}
              action={{ label: t('products.retry'), onClick: () => refetchCategory() }}
            />
          )}
          <div className="flex flex-wrap justify-center gap-3 pb-20">
            <LocalizedLink
              href="/products/category"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
            >
              {t('products.categories_label')}
            </LocalizedLink>
            <LocalizedLink
              href="/products"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground transition hover:bg-muted"
            >
              {t('products.back_to_products')}
            </LocalizedLink>
          </div>
        </div>
      </InternalPageShell>
    );
  }

  const contentHtml = sanitizeHtml(category.content ?? '');

  return (
    <InternalPageShell>
      {/* Engineering Category Hero */}
      <section className="relative border-b border-border bg-surface-subtle/75 pb-10 pt-6 tech-grid-bg sm:pb-12 sm:pt-8">
        <div className="container-page relative z-10 flex flex-col gap-6">
          <ProductBreadcrumbs
            trail={[
              { label: t('products.home_crumb'), href: '/' },
              { label: t('products.title'), href: '/products' },
              { label: t('products.categories_crumb'), href: '/products/category' },
              ...parentCrumbs,
              { label: category.title },
            ]}
          />

          <div className="grid items-center gap-8 lg:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-4">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/25 bg-brand-soft px-3 py-1 text-xs font-semibold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
                <span>AbarEnergy • {t('products.categories_crumb')}</span>
              </div>

              <h1
                dir="auto"
                className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl"
              >
                {category.title}
              </h1>

              {category.description && (
                <p dir="auto" className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                  {category.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs">
                  <Package className="h-4 w-4 text-primary" aria-hidden />
                  <span className="font-mono tabular-nums-tech">
                    {productsLoading ? '—' : formatLocaleDigits(count, locale)}
                  </span>
                  <span className="text-muted-foreground">{t('products.results_count')}</span>
                </span>

                {children.length > 0 && (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs">
                    <Layers className="h-4 w-4 text-primary" aria-hidden />
                    <span className="font-mono tabular-nums-tech">{formatLocaleDigits(children.length, locale)}</span>
                    <span className="text-muted-foreground">{t('products.subcategories_title')}</span>
                  </span>
                )}

                <LocalizedLink
                  href="/products"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-card px-3.5 py-2 text-xs font-semibold text-primary transition hover:border-primary hover:bg-brand-soft"
                >
                  {t('products.all_products')}
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-0 rotate-180" aria-hidden />
                </LocalizedLink>
              </div>
            </div>

            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              {category.cover_image_url ? (
                <Image
                  src={resolveMediaUrl(category.cover_image_url)}
                  alt={category.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 340px"
                  className="object-cover"
                />
              ) : (
                <TechnicalBlueprintPlaceholder variant="solar" title={category.title} />
              )}
            </div>
          </div>

          {contentHtml && (
            <div className="card-engineering p-5 md:p-6">
              <div
                dir="auto"
                className="prose prose-neutral dark:prose-invert max-w-none text-sm leading-relaxed text-foreground/85"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Child categories — emphasized when present */}
      {children.length > 0 && (
        <section className="border-b border-border py-8 md:py-10" aria-label={t('products.children_title')}>
          <div className="container-page flex flex-col gap-5">
            <ScrollReveal variant="slide-up">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full bg-primary" aria-hidden />
                <h2 className="font-heading text-xl font-bold text-foreground md:text-2xl">
                  {t('products.children_title')}
                </h2>
              </div>
            </ScrollReveal>
            <ScrollReveal variant="slide-up" delay={0.05}>
              <ProductCategoryNavigation categories={children} activeSlug={slug} tone="light" showPills={false} />
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Products in this category */}
      <section className="section-padding" aria-label={t('products.products_in_category')}>
        <div className="container-page flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-primary" aria-hidden />
              <h2 className="font-heading text-xl font-bold text-foreground md:text-2xl">
                {t('products.products_in_category')}
              </h2>
            </div>
            {!productsLoading && !productsError && products.length > 0 && (
              <p className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
                <span className="font-mono font-bold text-foreground tabular-nums-tech">
                  {formatLocaleDigits(count, locale)}
                </span>
                <span>{t('products.results_count')}</span>
              </p>
            )}
          </div>

          {productsLoading ? (
            <CardLoading count={6} />
          ) : productsError ? (
            <ErrorState
              title={t('common.error')}
              message={t('products.load_failed')}
              action={{ label: t('products.retry'), onClick: () => refetchProducts() }}
            />
          ) : products.length === 0 ? (
            <ProductEmptyState
              action={{ label: t('products.all_products'), onClick: () => router.push(localizeHref('/products', locale)) }}
            />
          ) : (
            <>
              <ProductGrid products={products} categoryTitles={categoryTitles} tone="light" />
              {totalPages > 1 && (
                <nav className="mt-6 flex items-center justify-center gap-2" aria-label={t('products.page_of')}>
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
