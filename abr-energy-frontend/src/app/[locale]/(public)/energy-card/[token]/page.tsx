'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Calculator, Loader2, ShieldAlert, Sun } from 'lucide-react';
import { InternalPageShell } from '@/components/shared';
import { EnergyCardVisual } from '@/components/calculator/EnergyCardVisual';
import { energyCardApi, type PublicEnergyCard } from '@/api/calculator';
import { useLocale } from '@/i18n';

export default function PublicEnergyCardPage() {
  const params = useParams<{ locale: string; token: string }>();
  const { t, locale, isRTL } = useLocale();
  const [card, setCard] = useState<PublicEnergyCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const token = params?.token || '';

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      try {
        const data = await energyCardApi.getPublicCard(token);
        if (active) setCard(data);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/${locale}/energy-card/${token}`
      : null;

  return (
    <InternalPageShell>
      <section dir={isRTL ? 'rtl' : 'ltr'} className="py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm">{t('common.loading')}</p>
            </div>
          ) : notFound || !card ? (
            <div
              data-testid="public-card-unavailable"
              className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 text-center shadow-sm space-y-4"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h1 className="font-heading text-lg font-bold text-foreground">
                {t('energy_card.public_not_found_title')}
              </h1>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t('energy_card.public_not_found_desc')}
              </p>
              <Link
                href={`/${locale}/calculator`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-brand-strong transition-colors"
              >
                <Calculator className="h-4 w-4" />
                {t('energy_card.try_calculator_cta')}
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-brand-soft px-3 py-1 text-xs font-semibold text-primary">
                  <Sun className="h-3.5 w-3.5" />
                  {t('energy_card.public_page_badge')}
                </span>
                <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
                  {t('energy_card.public_page_title')}
                </h1>
              </div>

              <EnergyCardVisual card={card} shareUrl={shareUrl} />

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href={`/${locale}/calculator`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-brand-strong transition-colors"
                >
                  <Calculator className="h-4 w-4" />
                  {t('energy_card.try_calculator_cta')}
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </InternalPageShell>
  );
}
