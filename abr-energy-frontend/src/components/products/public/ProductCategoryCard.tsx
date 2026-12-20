'use client';
import { ArrowLeft, Layers, Star } from 'lucide-react';
import { useLocale } from '@/i18n';
import type { ProductCategory } from '@/types';
import { cn } from '@/lib/utils';

import { LocalizedLink } from '@/i18n/localized-link';
interface ProductCategoryCardProps {
  category: ProductCategory;
  /** Surface tone. Default `light` (theme-adaptive via CSS tokens). */
  tone?: 'dark' | 'light';
}

/** Public category card: engineering division header + child pills + CTA. Fully data-driven. */
export function ProductCategoryCard({ category, tone = 'light' }: ProductCategoryCardProps) {
  const { t, locale } = useLocale();
  const href = `/products/category/${category.slug}`;
  const children = category.children ?? [];
  const light = tone === 'light';
  const numLocale = locale === 'en' ? 'en-US' : locale === 'ar' ? 'ar-EG' : 'fa-IR';

  return (
    <LocalizedLink
      href={href}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300',
        'focus-visible:outline-2 focus-visible:outline-primary',
        light
          ? 'border-border bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_10px_24px_-6px_rgba(8,102,52,0.12)]'
          : 'border-white/[0.08] bg-white/[0.02] p-5 backdrop-blur-sm hover:border-emerald-500/30 hover:bg-white/[0.04]',
      )}
    >
      {light && (
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary/0 via-primary/70 to-primary/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-300',
            light
              ? 'border-primary/20 bg-brand-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground'
              : 'border-emerald-500/20 bg-gradient-to-br from-emerald-500/25 to-teal-500/10 text-emerald-300',
          )}
        >
          <Layers className="h-5 w-5" aria-hidden />
        </span>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {children.length > 0 && (
            <span
              className={cn(
                'rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums-tech',
                light
                  ? 'border-border bg-surface-subtle text-muted-foreground'
                  : 'border-white/10 bg-white/5 text-white/60',
              )}
            >
              {children.length.toLocaleString(numLocale)} {t('products.subcategories_title')}
            </span>
          )}
          {category.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              <Star className="h-3 w-3" aria-hidden />
              {t('products.featured_badge')}
            </span>
          )}
        </div>
      </div>

      <h3
        dir="auto"
        className={cn(
          'font-heading mt-4 text-base font-bold transition-colors',
          light
            ? 'text-foreground group-hover:text-primary'
            : 'text-white group-hover:text-emerald-300',
        )}
      >
        {category.title}
      </h3>

      {children.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label={t('products.children_title')}>
          {children.slice(0, 4).map((child) => (
            <span
              key={child.id}
              className={cn(
                'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                light
                  ? 'border-border/80 bg-surface-subtle/80 text-muted-foreground'
                  : 'border-white/[0.08] bg-white/[0.03] text-white/60',
              )}
            >
              {child.title}
            </span>
          ))}
          {children.length > 4 && (
            <span
              dir="ltr"
              className={cn(
                'rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums-tech',
                light ? 'text-primary font-semibold' : 'text-emerald-300',
              )}
            >
              +{children.length - 4}
            </span>
          )}
        </div>
      )}

      <span
        className={cn(
          'mt-auto flex items-center justify-between gap-2 border-t pt-3.5 text-sm font-semibold transition-colors',
          light
            ? 'border-border/70 text-primary group-hover:text-brand-strong'
            : 'border-white/[0.08] text-emerald-400 group-hover:text-emerald-300',
        )}
      >
        <span>{t('products.view_category')}</span>
        <ArrowLeft
          className="h-4 w-4 transition-transform duration-300 rtl:rotate-0 rotate-180 rtl:group-hover:-translate-x-1 group-hover:translate-x-1"
          aria-hidden
        />
      </span>
    </LocalizedLink>
  );
}
