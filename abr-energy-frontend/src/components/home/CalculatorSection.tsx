'use client';
import { Calculator, ClipboardList, PanelTop, TrendingUp, ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocale } from '@/i18n';
import { homepageCopy } from '@/lib/homepage';
import type { HomepageTeaser } from '@/types';

import { LocalizedLink } from '@/i18n/localized-link';
const CALC_STEPS = [
  { key: 'home.calculator_step_1', Icon: ClipboardList },
  { key: 'home.calculator_step_2', Icon: PanelTop },
  { key: 'home.calculator_step_3', Icon: TrendingUp },
] as const;

/** Optional CMS marketing copy. Calculation logic stays in /calculator. */
export function CalculatorSection({ cms }: { cms?: HomepageTeaser | null }) {
  const { locale, t, isRTL } = useLocale();

  if (cms && cms.enabled === false) return null;

  const title = homepageCopy(cms?.title, t('home.calculator_title'), locale);
  const text = homepageCopy(cms?.description, t('home.calculator_text'), locale);
  const ctaLabel = homepageCopy(cms?.cta_label, t('home.calculator_cta'), locale);
  const ctaUrl = cms?.cta_url?.trim() ? cms.cta_url : '/calculator';
  const external = ctaUrl.startsWith('http://') || ctaUrl.startsWith('https://');
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      data-section="calculator"
      data-testid="calculator-teaser"
      aria-labelledby="homepage-calculator-heading"
      className="section-padding border-b border-[#086634]/30 bg-secondary bg-gradient-to-br from-[#080B09] via-[#062E1B] to-[#033A22] text-slate-100"
    >
      <div className="container-page">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="mb-4 inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
              <Calculator className="h-4 w-4" aria-hidden />
              <span>{t('nav.calculator')}</span>
            </div>
            <h2 id="homepage-calculator-heading" className="font-heading text-white">
              {title}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300 md:text-base">
              {text}
            </p>
            <div className="mt-6">
              {external ? (
                <a
                  href={ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
                >
                  <Calculator className="h-4 w-4" aria-hidden />
                  <span>{ctaLabel}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden />
                </a>
              ) : (
                <LocalizedLink
                  href={ctaUrl}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
                >
                  <Calculator className="h-4 w-4" aria-hidden />
                  <span>{ctaLabel}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden />
                </LocalizedLink>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <ol className="space-y-3">
              {CALC_STEPS.map(({ key, Icon }, i) => (
                <li
                  key={key}
                  className="flex items-center gap-4 rounded-xl border border-slate-700/80 bg-slate-800/60 p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/15 text-amber-300">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-emerald-400 tabular-nums-tech">
                      0{i + 1}
                    </span>
                    <p className="text-sm font-medium text-slate-100">{t(key)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
