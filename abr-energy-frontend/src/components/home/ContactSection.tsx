'use client';
import { ArrowLeft, ArrowRight, Phone } from 'lucide-react';
import { useLocale } from '@/i18n';
import { homepageCopy } from '@/lib/homepage';
import type { HomepageContact } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
export function ContactSection({ cms }: { cms?: HomepageContact | null }) {
  const { locale, t, isRTL } = useLocale();

  if (cms && cms.enabled === false) return null;

  const title = homepageCopy(cms?.title, t('home.contact_title'), locale);
  const text = homepageCopy(cms?.description, t('home.contact_text'), locale);
  const ctaLabel = homepageCopy(cms?.cta_label, t('home.contact_cta'), locale);
  const ctaUrl = cms?.cta_url?.trim() ? cms.cta_url : '/contact';
  const quoteLabel = homepageCopy(cms?.secondary_cta?.label, t('home.contact_quote'), locale);
  const quoteUrl = cms?.secondary_cta?.url?.trim() ? cms.secondary_cta.url : '/contact';
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="contact"
      data-testid="contact-panel"
      aria-labelledby="homepage-contact-heading"
      className="section-padding bg-surface-subtle/75"
    >
      <div className="container-page">
        <div className="mx-auto max-w-4xl rounded-xl border border-border bg-card p-8 md:p-12 shadow-xs">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-primary/20 bg-brand-soft text-primary">
                <Phone className="h-5 w-5" aria-hidden />
              </div>
              <h2 id="homepage-contact-heading" className="font-heading text-foreground">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground md:text-base">
                {text}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <LocalizedLink
                href={ctaUrl}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-strong"
              >
                <span>{ctaLabel}</span>
                <ArrowIcon className="h-4 w-4" aria-hidden />
              </LocalizedLink>
              <LocalizedLink
                href={quoteUrl}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                {quoteLabel}
              </LocalizedLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
