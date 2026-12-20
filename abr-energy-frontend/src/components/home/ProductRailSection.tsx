'use client';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { usePublicProductCategories } from '@/hooks/use-api';
import { useLocale } from '@/i18n';
import { CardLoading } from '@/components/shared';
import { ProductCategoryNavigation, flattenCategoryTree } from '@/components/products/public';
import { homepageCopy } from '@/lib/homepage';
import { hasValidSlug } from '@/lib/slug';
import { isHomepagePreviewEnabled, previewCategories } from '@/lib/homepage-preview';
import type { HomepageSection, ProductCategory } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
export function ProductRailSection({ cms }: {
  cms?: { items?: ProductCategory[] | null; section?: HomepageSection | null; pending?: boolean } | null;
}) {
  const { locale, t, isRTL } = useLocale();
  const cmsGiven = cms?.items !== undefined && cms?.items !== null;
  const isPending = cms?.pending === true;
  const { data, isLoading } = usePublicProductCategories({ enabled: !cmsGiven && !isPending });

  const hookRoots: ProductCategory[] = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
  const loading = cmsGiven ? false : isLoading;

  if (cms?.section && cms.section.enabled === false) return null;

  const baseRoots = cmsGiven ? (cms.items as ProductCategory[]) : hookRoots;
  const preview = isHomepagePreviewEnabled();
  const roots = baseRoots.length > 0 || !preview ? baseRoots : previewCategories;
  const title = homepageCopy(cms?.section?.title, t('home.categories_title'), locale);
  const subtitle = homepageCopy(cms?.section?.subtitle, t('home.categories_subtitle'), locale);

  if (loading) {
    return (
      <section data-section="categories" aria-busy="true" className="section-padding border-b border-border bg-background">
        <div className="container-page">
          <CardLoading count={4} />
        </div>
      </section>
    );
  }

  if (roots.length === 0) return null;

  const flatCats = flattenCategoryTree(roots);
  const pipeClamp = flatCats.find(({ category }) => category.title.includes('بست لوله') && hasValidSlug(category.slug))?.category;
  const familyRoots = roots.filter((r) => !r.parent && hasValidSlug(r.slug));
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="categories"
      aria-labelledby="homepage-categories-heading"
      data-testid="product-rail"
      className="section-padding border-b border-border/80 bg-background/60"
    >
      <div className="container-page">
        <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase text-primary">
              {t('products.label')}
            </p>
            <h2 id="homepage-categories-heading" className="font-heading text-foreground">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground md:text-base">
              {subtitle}
            </p>
          </div>
          <LocalizedLink
            href="/products"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-strong"
          >
            <span>{t('home.categories_cta')}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden />
          </LocalizedLink>
        </div>

        <div className="mb-8 flex flex-wrap items-center gap-2" aria-label={t('menu.quick_access')}>
          {familyRoots.map((family) => (
            <LocalizedLink
              key={family.id}
              href={`/products/category/${family.slug}`}
              className="rounded-lg border border-primary/20 bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary hover:text-primary-foreground"
            >
              {family.title}
            </LocalizedLink>
          ))}
          {pipeClamp && (
            <LocalizedLink
              href={`/products/category/${pipeClamp.slug}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-3.5 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <span>{t('menu.quick_pipe_clamp')}</span>
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden />
            </LocalizedLink>
          )}
        </div>

        <ProductCategoryNavigation categories={roots} tone="light" showPills={false} />
      </div>
    </section>
  );
}
