'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useLocale } from '@/i18n';
import { resolveMediaUrl } from '@/lib/media-url';
import { ProductPrice } from '@/components/products/public/ProductPrice';
import { TechnicalBlueprintPlaceholder } from '@/components/shared/technical-blueprint-placeholder';
import type { HomepageVisual, ProductCategory, ProductListItem } from '@/types';

/**
 * Phase 12.42 — Elevated Floating Engineering Showcase for the Hero.
 *
 * Presents featured equipment/solutions or the engineering blueprint fallback
 * as a layered, floating centerpiece with logo-green (#086634) ambient aura,
 * delicate engineering framing, subtle continuous float, and restrained
 * desktop pointer-tilt (respecting `prefers-reduced-motion` and touch).
 */
export function HomepageShowcase({
  products,
  visuals,
}: {
  products: ProductListItem[];
  categories?: ProductCategory[];
  visuals?: HomepageVisual[] | null;
}) {
  const { t, isRTL } = useLocale();
  const [stageIndex, setStageIndex] = useState(0);
  const tiltRef = useRef<HTMLDivElement>(null);
  const canTiltRef = useRef(false);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    canTiltRef.current = !reduced && fine && window.innerWidth >= 1024;
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTiltRef.current || !tiltRef.current) return;
    const rect = tiltRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-ny * 5).toFixed(2);
    const ry = (nx * 6).toFixed(2);
    tiltRef.current.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (!tiltRef.current) return;
    tiltRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
  }, []);

  const count = products.length;
  const safeIndex = count === 0 ? 0 : Math.min(Math.max(stageIndex, 0), count - 1);
  const stage = count === 0 ? null : products[safeIndex];
  const floatingVisuals = (visuals ?? []).filter((v) => v.image_url?.trim()).slice(0, 2);

  const goStage = useCallback(
    (index: number) => {
      if (count === 0) return;
      setStageIndex(((index % count) + count) % count);
    },
    [count],
  );

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <div
      className="relative mx-auto w-full max-w-[540px] py-3"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Soft ambient logo-green (#086634) & solar illumination behind the floating centerpiece */}
      <div
        aria-hidden="true"
        className="hp-hero-showcase-aura pointer-events-none absolute -inset-6 rounded-[2.5rem] sm:-inset-8"
      />

      {/* Restrained engineering coordinate frame ticks */}
      <div
        aria-hidden="true"
        className="pointer-events-none mb-2.5 flex items-center justify-between px-1 text-[10px] font-mono uppercase tracking-[0.22em] text-[#086634]/75 dark:text-emerald-400/75"
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#086634] dark:bg-emerald-400" />
          <span className="normal-case">AbarEnergy • PV / EPC</span>
        </span>
        <span className="hidden sm:inline text-muted-foreground/70">SOLAR ARCHITECTURE</span>
      </div>

      {/* Floating wrapper with gentle continuous drift + pointer tilt */}
      <div className="hp-hero-float">
        <div
          ref={tiltRef}
          data-testid="hero-showcase"
          className="card-engineering relative overflow-hidden rounded-2xl border border-[#086634]/20 bg-card/95 shadow-[0_28px_70px_-18px_rgba(8,102,52,0.22),0_12px_28px_-10px_rgba(8,11,9,0.12)] backdrop-blur-sm transition-transform duration-300 ease-out dark:border-emerald-400/20 dark:shadow-[0_28px_70px_-18px_rgba(16,185,129,0.2),0_16px_36px_-12px_rgba(0,0,0,0.65)]"
        >
          {/* Subtle top green accent bar echoing the logo */}
          <div className="h-1 w-full bg-gradient-to-r from-[#086634] via-[#064B2B] to-[#080B09] dark:from-emerald-400 dark:via-[#086634] dark:to-emerald-900" aria-hidden="true" />

          {!stage ? (
            <div className="aspect-[4/3] bg-gradient-to-br from-[#F4F8F5] via-white to-[#EAF4EE] dark:from-[#0F1A14] dark:via-[#111C16] dark:to-[#0B1120]">
              <TechnicalBlueprintPlaceholder
                variant="solar"
                tag="EPC • PV"
                title={t('common.site_slogan')}
              />
            </div>
          ) : (
            <>
              {/* Visual Stage */}
              <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border/80 bg-gradient-to-br from-[#F4F8F5] via-white to-[#EAF4EE] dark:from-[#0F1A14] dark:via-[#111C16] dark:to-[#0B1120]">
                {stage.cover_image_url?.trim() ? (
                  <Image
                    key={stage.id}
                    src={resolveMediaUrl(stage.cover_image_url)}
                    alt={stage.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 520px"
                    className="object-cover transition-transform duration-700 hover:scale-[1.03]"
                    priority
                  />
                ) : (
                  <TechnicalBlueprintPlaceholder variant="solar" tag="AbarEnergy • PV" />
                )}

                {/* Corner precision ticks */}
                <span aria-hidden="true" className="pointer-events-none absolute start-3 top-3 h-3 w-3 border-s-2 border-t-2 border-[#086634]/45 dark:border-emerald-400/50" />
                <span aria-hidden="true" className="pointer-events-none absolute end-3 bottom-3 h-3 w-3 border-e-2 border-b-2 border-[#086634]/45 dark:border-emerald-400/50" />

                {count > 1 && (
                  <span
                    dir="ltr"
                    className="tabular-nums-tech absolute end-3 top-3 rounded-full border border-[#086634]/20 bg-card/90 px-2.5 py-1 font-mono text-xs font-semibold text-foreground shadow-xs backdrop-blur-md"
                  >
                    {safeIndex + 1} / {count}
                  </span>
                )}
              </div>

              {/* Product Info Footer */}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#086634] dark:text-emerald-400">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>{t('products.featured_badge')}</span>
                    </div>
                    <h2
                      data-testid="hero-product-title"
                      className="font-heading text-lg font-bold text-foreground line-clamp-1"
                    >
                      {stage.title}
                    </h2>
                    <div className="mt-1.5">
                      <ProductPrice price={stage.price} size="md" tone="light" />
                    </div>
                  </div>
                  {count > 1 && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => goStage(safeIndex - 1)}
                        aria-label={t('common.previous')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-[#086634]/40 hover:bg-[#EAF4EE] hover:text-[#086634] dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
                      >
                        {isRTL ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => goStage(safeIndex + 1)}
                        aria-label={t('common.next')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-[#086634]/40 hover:bg-[#EAF4EE] hover:text-[#086634] dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
                      >
                        {isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/80 pt-3.5">
                  <Link
                    href={`/products/${stage.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#086634] transition-colors hover:text-[#064B2B] dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    <span>{t('products.view_details')}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  {count > 1 && (
                    <div className="flex items-center gap-1.5" role="tablist" aria-label={t('home.featured_title')}>
                      {products.slice(0, 6).map((p, i) => (
                        <button
                          key={p.id}
                          type="button"
                          role="tab"
                          aria-selected={i === safeIndex}
                          aria-label={p.title}
                          onClick={() => goStage(i)}
                          className={`h-2 rounded-full transition-all ${
                            i === safeIndex
                              ? 'w-5 bg-[#086634] dark:bg-emerald-400'
                              : 'w-2 bg-border hover:bg-muted-foreground'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Optional CMS floating satellite visuals (only when real CMS media exists) */}
      {floatingVisuals.map((v, idx) => (
        <div
          key={v.id}
          aria-hidden="true"
          data-testid="hero-floating-visual"
          className={`pointer-events-none absolute hidden lg:block overflow-hidden rounded-xl border border-[#086634]/25 bg-card/90 p-1 shadow-lg backdrop-blur-sm ${
            idx === 0 ? '-bottom-3 -start-5 w-24' : 'top-12 -end-5 w-20'
          }`}
        >
          <Image
            src={resolveMediaUrl(v.image_url) || v.image_url}
            alt=""
            width={96}
            height={72}
            className="h-16 w-full rounded-lg object-cover"
          />
        </div>
      ))}
    </div>
  );
}
