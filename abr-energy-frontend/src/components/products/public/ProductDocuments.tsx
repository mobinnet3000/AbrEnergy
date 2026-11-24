'use client';
import { Download, FileText } from 'lucide-react';
import { useLocale } from '@/i18n';
import type { ProductDocumentItem } from '@/types';

const DOC_TYPE_LABEL_KEY: Record<string, string> = {
  catalog: 'admin.doc_type_catalog',
  datasheet: 'admin.doc_type_datasheet',
  installation_guide: 'admin.doc_type_installation_guide',
  spec_sheet: 'admin.doc_type_spec_sheet',
  other: 'admin.doc_type_other',
};

/**
 * Active downloadable product documents supplied by the API
 * (catalog, datasheet, installation guide, spec sheet, ...).
 * Fully theme-aware.
 */
export function ProductDocuments({ documents }: { documents: ProductDocumentItem[] }) {
  const { t } = useLocale();
  const active = (documents ?? []).filter((d) => d.is_active);
  if (active.length === 0) return null;

  return (
    <section aria-labelledby="product-docs-heading" className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
          <FileText className="h-4.5 w-4.5" aria-hidden />
        </span>
        <h2 id="product-docs-heading" className="font-heading text-xl font-bold text-foreground md:text-2xl">
          {t('products.documents_title')}
        </h2>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {active.map((doc) => (
          <li
            key={doc.id}
            className="card-engineering flex items-center gap-4 p-4"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-brand-soft text-primary">
              <FileText className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-foreground">{doc.title}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-medium">
                  {t(DOC_TYPE_LABEL_KEY[doc.doc_type] ?? 'admin.doc_type_other')}
                </span>
                {doc.description && <span className="truncate">{doc.description}</span>}
              </p>
            </div>
            <a
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              download
              aria-label={`${t('products.document_download')}: ${doc.title}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Download className="h-4 w-4" aria-hidden />
              {t('products.document_download')}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
