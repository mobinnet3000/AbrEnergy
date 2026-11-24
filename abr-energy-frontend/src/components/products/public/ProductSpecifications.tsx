'use client';
import { ClipboardList } from 'lucide-react';
import { useLocale } from '@/i18n';
import type { ProductSpecificationItem } from '@/types';

/** Group spec rows by section, preserving first-seen section order. */
export function groupPublicSpecs(
  specs: ProductSpecificationItem[],
): { section: string; rows: ProductSpecificationItem[] }[] {
  const groups = new Map<string, ProductSpecificationItem[]>();
  for (const spec of specs ?? []) {
    const key = (spec.section || '').trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(spec);
  }
  return [...groups.entries()]
    .map(([section, rows]) => ({
      section,
      rows: [...rows].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    }))
    .sort((a, b) => a.section.localeCompare(b.section, 'fa'));
}

/**
 * Responsive specification display: engineering datasheet tables grouped by section.
 * Renders backend-supplied rows only — no hardcoded spec fields.
 * Fully theme-aware.
 */
export function ProductSpecifications({ specs }: { specs: ProductSpecificationItem[] }) {
  const { t } = useLocale();
  if (!specs || specs.length === 0) return null;
  const groups = groupPublicSpecs(specs);

  return (
    <section aria-labelledby="product-specs-heading" className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
          <ClipboardList className="h-4.5 w-4.5" aria-hidden />
        </span>
        <h2 id="product-specs-heading" className="font-heading text-xl font-bold text-foreground md:text-2xl">
          {t('products.specs_title')}
        </h2>
      </div>

      <div className="grid gap-5">
        {groups.map((group) => (
          <div
            key={group.section || 'general'}
            className="card-engineering overflow-hidden"
          >
            {group.section && (
              <h3 className="flex items-center gap-2 border-b border-border bg-surface-subtle px-5 py-3 text-sm font-bold text-primary">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
                {group.section}
              </h3>
            )}
            <dl className="divide-y divide-border/70">
              {group.rows.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[1fr] gap-1.5 px-5 py-3.5 transition-colors even:bg-surface-subtle/45 hover:bg-brand-soft/35 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-4"
                >
                  <dt className="text-sm font-medium text-muted-foreground">{row.label}</dt>
                  <dd className="flex flex-wrap items-baseline gap-1.5 font-mono text-sm font-semibold text-foreground tabular-nums-tech" dir="auto">
                    <span>{row.value}</span>
                    {row.unit && (
                      <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground border border-border/60">
                        {row.unit}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
