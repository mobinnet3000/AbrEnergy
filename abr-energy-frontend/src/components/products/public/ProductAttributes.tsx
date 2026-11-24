'use client';
import { SlidersHorizontal } from 'lucide-react';
import { useLocale } from '@/i18n';
import { formatPrice } from '@/lib/product-form';
import type { ProductAttributeValueItem } from '@/types';

/** Render a backend attribute display value (boolean needs localization). */
export function renderAttributeDisplay(
  value: ProductAttributeValueItem,
  yesLabel: string,
  noLabel: string,
): string {
  if (value.data_type === 'boolean') {
    if (typeof value.display === 'boolean') return value.display ? yesLabel : noLabel;
    if (value.value_boolean !== null && value.value_boolean !== undefined) {
      return value.value_boolean ? yesLabel : noLabel;
    }
    return '';
  }
  if (value.data_type === 'number' && value.value_number !== null && value.value_number !== undefined) {
    const num = formatPrice(value.value_number);
    return value.unit ? `${num} ${value.unit}` : num;
  }
  return String(value.display ?? value.value_text ?? '');
}

/**
 * Dynamic attribute list. Field names come from the backend definitions —
 * nothing like power/voltage/dimensions is hardcoded here.
 * Fully theme-aware.
 */
export function ProductAttributes({ values }: { values: ProductAttributeValueItem[] }) {
  const { t } = useLocale();
  if (!values || values.length === 0) return null;

  return (
    <section aria-labelledby="product-attrs-heading" className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
          <SlidersHorizontal className="h-4.5 w-4.5" aria-hidden />
        </span>
        <h2 id="product-attrs-heading" className="font-heading text-xl font-bold text-foreground md:text-2xl">
          {t('products.attributes_title')}
        </h2>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {values.map((value) => (
          <li
            key={value.id}
            className="card-engineering flex items-center justify-between gap-3 px-4 py-3.5"
          >
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              {value.name}
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums-tech" dir="auto">
              {renderAttributeDisplay(value, t('products.boolean_yes'), t('products.boolean_no'))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
