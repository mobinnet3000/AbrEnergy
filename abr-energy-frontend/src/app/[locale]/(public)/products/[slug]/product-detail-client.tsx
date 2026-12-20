'use client';
import { useMemo } from 'react';
import { ArrowLeft, CheckCircle2, FileText, Layers, Phone, Star } from 'lucide-react';
import type { AxiosError } from 'axios';
import { useLocale } from '@/i18n';
import { usePublicProduct, usePublicProductCategories } from '@/hooks/use-api';
import { InternalPageShell, PageLoading, FallbackLanguageBanner } from '@/components/shared';
import { ErrorState, NotFoundState } from '@/components/shared/states';
import { sanitizeHtml } from '@/lib/sanitize';
import {
  ProductAttributes,
  ProductBreadcrumbs,
  ProductDocuments,
  ProductGallery,
  ProductPrice,
  ProductSpecifications,
  RelatedProducts,
  flattenCategoryTree,
} from '@/components/products/public';
import type { ProductDetail } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
function statusOf(error: unknown): number | undefined {
  return (error as AxiosError)?.response?.status;
}

/**
 * Structured data for the product detail page. Price offers are exposed
 * ONLY for states backed by a real backend price (regular/discounted with
 * a numeric final_price) — never invented for contact/scheduled/expired.
 */
function ProductJsonLd({ product }: { product: ProductDetail }) {
  const state = product.price?.state;
  const finalPrice = product.price?.final_price;
  const numeric = finalPrice != null && finalPrice !== '' && !Number.isNaN(Number(finalPrice));
  const withOffer = (state === 'regular' || state === 'discounted') && numeric;

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    ...(product.short_description ? { description: product.short_description } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.cover_image_url ? { image: [product.cover_image_url] } : {}),
    ...(withOffer
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: product.price?.currency || 'IRR',
            price: String(finalPrice),
          },
        }
      : {}),
  };
  return (
    <script
      type="application/ld+json"
      // Safe: JSON.stringify of backend-supplied strings, no HTML parsing.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export function ProductDetailClient({ slug, previewProduct }: { slug: string; previewProduct?: ProductDetail | null }) {
  const { t } = useLocale();
  const isPreview = previewProduct !== undefined;
  const { data, isLoading, isError, error, refetch } = usePublicProduct(slug, { enabled: !isPreview });
  const product = (isPreview ? previewProduct : (data as ProductDetail | undefined)) as ProductDetail | undefined;

  const { data: categoriesData } = usePublicProductCategories();
  const categoryTree = useMemo(
    () => (Array.isArray(categoriesData) ? categoriesData : (categoriesData?.results ?? [])),
    [categoriesData],
  );
  const flat = useMemo(() => flattenCategoryTree(categoryTree), [categoryTree]);
  const byId = useMemo(() => {
    const map = new Map<string, import('@/types').ProductCategory>();
    for (const { category: node } of flat) map.set(node.id, node);
    return map;
  }, [flat]);

  const activeCategory = product?.category ? byId.get(product.category) : undefined;
  const categoryTitle = activeCategory?.title;
  const categorySlug = activeCategory?.slug;

  const categoryCrumbs = useMemo(() => {
    if (!activeCategory) return [];
    const chain: { label: string; href: string }[] = [];
    let current: import('@/types').ProductCategory | undefined = activeCategory;
    const guard = new Set<string>();
    while (current && !guard.has(current.id)) {
      guard.add(current.id);
      chain.unshift({ label: current.title, href: `/products/category/${current.slug}` });
      current = current.parent ? byId.get(current.parent) : undefined;
    }
    return chain;
  }, [activeCategory, byId]);

  if (isLoading) {
    return (
      <InternalPageShell>
        <div className="container-page py-16">
          <PageLoading />
        </div>
      </InternalPageShell>
    );
  }

  if (isError || !product) {
    const status = statusOf(error);
    const gone = status === 404 || (!isError && !product);
    const is429 = status === 429;
    return (
      <InternalPageShell>
        <div className="container-page py-16">
          {gone ? (
            <NotFoundState title={t('products.product_not_found')} message={t('products.product_gone_hint')} />
          ) : (
            <ErrorState
              title={is429 ? (t('common.rate_limit_title') || 'محدودیت درخواست') : t('common.error')}
              message={is429 ? (t('common.rate_limit_hint') || 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.') : t('products.load_failed')}
              action={{ label: t('products.retry'), onClick: () => refetch() }}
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

  const descriptionHtml = sanitizeHtml(product.description ?? '');
  const featuresHtml = sanitizeHtml(product.features ?? '');

  return (
    <InternalPageShell>
      <ProductJsonLd product={product} />

      {/* Product Engineering Hero */}
      <section className="border-b border-border bg-surface-subtle/75 pb-10 pt-6 tech-grid-bg sm:pb-12 sm:pt-8">
        <div className="container-page flex flex-col gap-6">
          <ProductBreadcrumbs
            trail={[
              { label: t('products.home_crumb'), href: '/' },
              { label: t('products.title'), href: '/products' },
              { label: t('products.categories_crumb'), href: '/products/category' },
              ...categoryCrumbs,
              { label: product.title },
            ]}
          />

          <FallbackLanguageBanner isFallback={product.is_fallback} />

          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <ProductGallery images={product.images ?? []} productTitle={product.title} />
            </div>

            <div className="flex flex-col gap-5 lg:col-span-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-brand-soft px-3 py-1 text-xs font-semibold text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
                  AbarEnergy
                </span>
                {product.is_featured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <Star className="h-3 w-3" aria-hidden />
                    {t('products.featured_badge')}
                  </span>
                )}
              </div>

              <h1 dir="auto" className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                {product.title}
              </h1>

              {product.short_description && (
                <p dir="auto" className="text-sm leading-7 text-muted-foreground sm:text-base">
                  {product.short_description}
                </p>
              )}

              {/* Engineering Identity Strip */}
              <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <dt className="text-xs font-medium text-muted-foreground">{t('products.sku_label')}</dt>
                  <dd className="font-mono text-sm font-bold text-foreground tabular-nums-tech" dir="ltr">
                    {product.sku}
                  </dd>
                </div>
                {categoryTitle && (
                  <div className="flex flex-col gap-1">
                    <dt className="text-xs font-medium text-muted-foreground">{t('products.category_label')}</dt>
                    <dd className="flex items-center gap-1.5 text-sm font-semibold">
                      <Layers className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                      {categorySlug ? (
                        <LocalizedLink href={`/products/category/${categorySlug}`} className="text-primary hover:underline">
                          {categoryTitle}
                        </LocalizedLink>
                      ) : (
                        <span className="text-foreground">{categoryTitle}</span>
                      )}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Pricing Card */}
              <div className="card-engineering border-s-4 border-s-primary p-5">
                <ProductPrice price={product.price} size="lg" tone="light" />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-1">
                <LocalizedLink
                  href="/contact"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs transition hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-primary sm:flex-initial"
                >
                  {t('products.cta_consult')}
                  <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
                </LocalizedLink>
                <LocalizedLink
                  href="/contact"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-brand-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  {t('products.cta_contact')}
                </LocalizedLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scannable Technical Content */}
      <section className="section-padding">
        <div className="container-page flex flex-col gap-10">
          {(descriptionHtml || featuresHtml) && (
            <div className={descriptionHtml && featuresHtml ? 'grid gap-6 lg:grid-cols-2' : 'grid gap-6'}>
              {descriptionHtml && (
                <div className="card-engineering overflow-hidden">
                  <div className="flex items-center gap-2.5 border-b border-border bg-surface-subtle px-6 py-4">
                    <FileText className="h-4.5 w-4.5 text-primary" aria-hidden />
                    <h2 className="font-heading text-lg font-bold text-foreground">{t('products.description_title')}</h2>
                  </div>
                  <div
                    dir="auto"
                    className="prose prose-neutral dark:prose-invert max-w-none p-6 text-sm leading-8 text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                  />
                </div>
              )}
              {featuresHtml && (
                <div className="card-engineering overflow-hidden">
                  <div className="flex items-center gap-2.5 border-b border-border bg-surface-subtle px-6 py-4">
                    <CheckCircle2 className="h-4.5 w-4.5 text-primary" aria-hidden />
                    <h2 className="font-heading text-lg font-bold text-foreground">{t('products.features_title')}</h2>
                  </div>
                  <div
                    dir="auto"
                    className="prose prose-neutral dark:prose-invert max-w-none p-6 text-sm leading-8 text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: featuresHtml }}
                  />
                </div>
              )}
            </div>
          )}

          <ProductSpecifications specs={product.specifications ?? []} />
          <ProductAttributes values={product.attribute_values ?? []} />
          <ProductDocuments documents={product.documents ?? []} />
          <RelatedProducts items={product.related ?? []} />

          {/* Industrial Obsidian CTA */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-[#080B09] p-8 text-center text-white shadow-sm md:p-12">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(16, 185, 129, 0.18), transparent 70%)',
              }}
            />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                AbarEnergy Engineering Desk
              </span>
              <h2 className="font-heading mt-4 text-2xl font-bold md:text-3xl">{t('products.cta_title')}</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-neutral-300">{t('products.cta_desc')}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <LocalizedLink
                  href="/contact"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-brand-strong"
                >
                  {t('products.cta_consult')}
                  <ArrowLeft className="h-4 w-4 rtl:rotate-0 rotate-180" aria-hidden />
                </LocalizedLink>
                <LocalizedLink
                  href="/products"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-medium text-white transition hover:bg-white/15"
                >
                  {t('products.all_products')}
                </LocalizedLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </InternalPageShell>
  );
}
