'use client';
import Image from 'next/image';
import { ArrowLeft, Star } from 'lucide-react';
import { useLocale } from '@/i18n';
import type { ProductListItem } from '@/types';
import { cn } from '@/lib/utils';
import { resolveMediaUrl } from '@/lib/media-url';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import { ProductPrice } from './ProductPrice';

import { LocalizedLink } from '@/i18n/localized-link';
interface ProductCardProps {
  product: ProductListItem;
  /** Resolved category title (public list exposes only the category id). */
  categoryTitle?: string;
  className?: string;
  /** Surface tone. Default `dark` (existing dark catalog pages). */
  tone?: 'dark' | 'light';
}

/**
 * Reusable public product card. Pricing comes straight from the backend
 * `price` (effective state) — never recomputed here.
 */
export function ProductCard({ product, categoryTitle, className, tone = 'dark' }: ProductCardProps) {
  const { t } = useLocale();
  const detailHref = `/products/${product.slug}`;
  const light = tone === 'light';

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300',
        light
          ? 'border-border bg-white dark:bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_12px_28px_-6px_rgba(8,102,52,0.12)] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
          : 'border-white/[0.08] bg-white/[0.02] backdrop-blur-sm hover:border-emerald-500/30 hover:bg-white/[0.04] focus-within:border-emerald-500/40 focus-within:ring-2 focus-within:ring-emerald-500/30',
        className,
      )}
    >
      {light && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-gradient-to-r from-primary/0 via-primary to-primary/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}

      <LocalizedLink
        href={detailHref}
        className="block focus:outline-none"
        aria-label={`${product.title} — ${t('products.view_details')}`}
      >
        <div
          className={cn(
            'relative aspect-[4/3] overflow-hidden border-b',
            light ? 'border-border/60 bg-surface-subtle' : 'border-white/[0.06] bg-white/[0.02]',
          )}
        >
          {product.cover_image_url ? (
            <Image
              src={resolveMediaUrl(product.cover_image_url)}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <TechnicalBlueprintPlaceholder variant="solar" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <div className="absolute top-3 flex flex-wrap gap-1.5 start-3">
            {product.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-800 backdrop-blur-md dark:text-amber-300">
                <Star className="h-3 w-3" aria-hidden />
                {t('products.featured_badge')}
              </span>
            )}
            {product.price?.state === 'discounted' && (
              <span className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                {t('products.discount_badge')}
              </span>
            )}
          </div>
        </div>
      </LocalizedLink>

      <div className="flex flex-1 flex-col gap-2.5 p-5">
        {(categoryTitle || product.category) && (
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide',
                light
                  ? 'bg-brand-soft text-primary'
                  : 'bg-emerald-500/15 text-emerald-300',
              )}
            >
              {categoryTitle ?? ''}
            </span>
          </div>
        )}

        <h3
          dir="auto"
          className={cn(
            'font-heading text-base font-bold leading-snug transition-colors duration-200 line-clamp-2',
            light
              ? 'text-foreground group-hover:text-primary'
              : 'text-white group-hover:text-emerald-300',
          )}
        >
          <LocalizedLink href={detailHref} className="focus:outline-none">
            {product.title}
          </LocalizedLink>
        </h3>

        {product.short_description && (
          <p
            dir="auto"
            className={cn(
              'text-xs leading-6 line-clamp-2',
              light ? 'text-muted-foreground' : 'text-white/50',
            )}
          >
            {product.short_description}
          </p>
        )}

        <div
          className={cn(
            'mt-auto flex flex-col gap-3 border-t pt-3.5',
            light ? 'border-border/70' : 'border-white/[0.08]',
          )}
        >
          <div className="min-w-0">
            <ProductPrice price={product.price} size="sm" tone={light ? 'light' : 'dark'} />
          </div>

          <LocalizedLink
            href={detailHref}
            className={cn(
              'inline-flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all duration-200',
              'focus-visible:outline-2 focus-visible:outline-primary',
              light
                ? 'border-border/80 bg-surface-subtle text-foreground group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground'
                : 'border-white/10 bg-white/[0.04] text-emerald-300 group-hover:border-emerald-500/50 group-hover:bg-emerald-500/15',
            )}
          >
            <span>{t('products.view_details')}</span>
            <ArrowLeft
              className="h-4 w-4 shrink-0 transition-transform duration-200 rtl:rotate-0 rotate-180 rtl:group-hover:-translate-x-1 group-hover:translate-x-1"
              aria-hidden
            />
          </LocalizedLink>
        </div>
      </div>
    </article>
  );
}
