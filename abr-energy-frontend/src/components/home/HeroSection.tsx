'use client';
import { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Sun, Zap, Wrench, ShieldCheck } from 'lucide-react';
import { useFeaturedPublicProducts, useSiteSettings } from '@/hooks/use-api';
import { HomepageShowcase } from '@/components/home/HomepageShowcase';
import { useLocale } from '@/i18n';
import { homepageCopy } from '@/lib/homepage';
import { isHomepagePreviewEnabled, previewCategories, previewProducts, previewVisuals } from '@/lib/homepage-preview';
import type { HomepageHero, HomepageVisual, ProductCategory, ProductListItem } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
const HERO_POINTS = [
  { key: 'home.hero_point_1', Icon: Sun },
  { key: 'home.hero_point_2', Icon: Zap },
  { key: 'home.hero_point_3', Icon: Wrench },
] as const;

function isExternalUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

function featuredItems(data: unknown): ProductListItem[] {
  if (Array.isArray(data)) return data as ProductListItem[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: ProductListItem[] }).results;
  }
  return [];
}

export function HeroSection({
  hero,
  featured,
  visuals,
  categories,
  pending = false,
}: {
  hero?: HomepageHero | null;
  featured?: ProductListItem[] | null;
  visuals?: HomepageVisual[] | null;
  categories?: ProductCategory[] | null;
  pending?: boolean;
}) {
  const { locale, t, isRTL } = useLocale();
  const { data: settings } = useSiteSettings();
  const { data: featuredData } = useFeaturedPublicProducts(undefined, {
    enabled: !pending && (featured === undefined || featured === null),
  });

  const preview = isHomepagePreviewEnabled();
  const products = useMemo<ProductListItem[]>(() => {
    if (featured !== undefined && featured !== null) return featured.length > 0 || !preview ? featured : previewProducts;
    const hook = featuredItems(featuredData);
    if (hook.length > 0) return hook;
    return preview ? previewProducts : hook;
  }, [featured, featuredData, preview]);

  const categoryList = useMemo<ProductCategory[]>(() => {
    if (categories !== undefined && categories !== null) return categories.length > 0 || !preview ? categories : previewCategories;
    return preview ? previewCategories : [];
  }, [categories, preview]);

  const visualList = useMemo<HomepageVisual[] | null | undefined>(() => {
    if (visuals !== undefined && visuals !== null) return visuals.length > 0 || !preview ? visuals : previewVisuals;
    return preview ? previewVisuals : visuals;
  }, [visuals, preview]);

  if (hero && hero.enabled === false) return null;

  const normalizedEnglishBrand = (settings?.company_name_en || 'AbarEnergy').replace(/abrenergy/gi, 'AbarEnergy');
  const eyebrowDefault =
    locale === 'en'
      ? normalizedEnglishBrand
      : locale === 'ar'
        ? `${t('common.site_name')} — ${normalizedEnglishBrand}`
        : `${normalizedEnglishBrand} — ${settings?.company_name || 'ابر انرژی'}`;
  const eyebrow = hero ? homepageCopy(hero.eyebrow, eyebrowDefault, locale) : eyebrowDefault;
  const slogan = hero ? homepageCopy(hero.title, t('home.hero_slogan'), locale) : t('home.hero_slogan');
  const leadDefault =
    locale === 'fa' ? ((settings?.hero_subtitle as string) || t('home.hero_lead')) : t('home.hero_lead');
  const lead = hero ? homepageCopy(hero.subtitle, leadDefault, locale) : leadDefault;

  const primary = hero?.primary_cta;
  const secondary = hero?.secondary_cta;
  const showPrimary = !hero || primary?.enabled !== false;
  const showSecondary = !hero || secondary?.enabled !== false;
  const primaryLabel = hero ? homepageCopy(primary?.label, t('home.hero_cta_products'), locale) : t('home.hero_cta_products');
  const primaryUrl = hero && primary?.url?.trim() ? primary.url : '/products';
  const secondaryLabel = hero ? homepageCopy(secondary?.label, t('home.cta_calculator'), locale) : t('home.cta_calculator');
  const secondaryUrl = hero && secondary?.url?.trim() ? secondary.url : '/calculator';

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="hero"
      aria-labelledby="homepage-hero-heading"
      className="relative border-b border-border/80 bg-background/55 tech-grid-bg pt-24 pb-12 md:pt-28 md:pb-16 lg:pt-32 lg:pb-20"
    >
      <div className="container-page">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Primary Content Column (60%) */}
          <div data-testid="brand-slogan-bar" className="lg:col-span-7 min-w-0 text-start">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-primary">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
              <span dir="auto">{eyebrow}</span>
            </div>

            <h1
              id="homepage-hero-heading"
              data-testid="hero-slogan"
              dir="auto"
              className="font-heading text-[1.875rem] font-extrabold leading-[1.35] text-foreground sm:text-4xl lg:text-5xl text-balance"
            >
              {slogan}
            </h1>

            <p
              dir="auto"
              className="mt-4 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg"
            >
              {lead}
            </p>

            {(showPrimary || showSecondary) && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {showPrimary && (
                  isExternalUrl(primaryUrl) ? (
                    <a
                      href={primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="hero-cta-primary"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#086634] px-6 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(8,102,52,0.45)] transition-all hover:bg-[#064B2B] dark:bg-primary dark:text-primary-foreground dark:hover:bg-brand-strong"
                    >
                      <span>{primaryLabel}</span>
                      <ArrowIcon className="h-4 w-4" aria-hidden />
                    </a>
                  ) : (
                    <LocalizedLink
                      href={primaryUrl}
                      data-testid="hero-cta-primary"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#086634] px-6 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(8,102,52,0.45)] transition-all hover:bg-[#064B2B] dark:bg-primary dark:text-primary-foreground dark:hover:bg-brand-strong"
                    >
                      <span>{primaryLabel}</span>
                      <ArrowIcon className="h-4 w-4" aria-hidden />
                    </LocalizedLink>
                  )
                )}
                {showSecondary && (
                  isExternalUrl(secondaryUrl) ? (
                    <a
                      href={secondaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="hero-cta-secondary"
                      className="inline-flex h-11 items-center justify-center rounded-lg border border-[#080B09]/15 bg-card/90 px-6 text-sm font-semibold text-foreground transition-colors hover:border-[#086634]/40 hover:bg-[#EAF4EE]/60 dark:border-border dark:hover:bg-surface-subtle"
                    >
                      {secondaryLabel}
                    </a>
                  ) : (
                    <LocalizedLink
                      href={secondaryUrl}
                      data-testid="hero-cta-secondary"
                      className="inline-flex h-11 items-center justify-center rounded-lg border border-[#080B09]/15 bg-card/90 px-6 text-sm font-semibold text-foreground transition-colors hover:border-[#086634]/40 hover:bg-[#EAF4EE]/60 dark:border-border dark:hover:bg-surface-subtle"
                    >
                      {secondaryLabel}
                    </LocalizedLink>
                  )
                )}
              </div>
            )}

            {/* Engineering Credibility Strip */}
            <ul
              className="mt-8 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-3"
              aria-label={t('home.hero_badge')}
            >
              {HERO_POINTS.map(({ key, Icon }) => (
                <li key={key} className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Engineering Showcase Column (40%) */}
          <div className="lg:col-span-5 min-w-0">
            <HomepageShowcase products={products} categories={categoryList} visuals={visualList} />
          </div>
        </div>
      </div>
    </section>
  );
}
