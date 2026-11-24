'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Image as ImageIcon,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '@/api/axios';
import { InternalPageShell, InternalPageHeader } from '@/components/shared';
import { useLocale } from '@/i18n';
import type { GalleryImage } from '@/types';

export default function GalleryPage() {
  const { t } = useLocale();
  const { data, isLoading, isError, refetch } = useQuery<
    GalleryImage[] | { results: GalleryImage[] }
  >({
    queryKey: ['gallery'],
    queryFn: () => axiosInstance.get('/gallery/').then((r) => r.data),
  });
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const images: GalleryImage[] = useMemo(() => {
    const raw = Array.isArray(data) ? data : (data as { results: GalleryImage[] })?.results ?? [];
    // Ensure only image files are rendered (exclude PDFs if any were erroneously linked)
    return raw.filter((img) => img.image_url && !img.image_url.toLowerCase().endsWith('.pdf'));
  }, [data]);

  const categories = useMemo(() => {
    const cats = [...new Set(images.map((img) => img.category_title).filter(Boolean))];
    return ['All', ...cats];
  }, [images]);

  const filtered = useMemo(
    () =>
      activeCategory === 'All'
        ? images
        : images.filter((img) => img.category_title === activeCategory),
    [activeCategory, images],
  );

  const openLightbox = useCallback((i: number) => setLightboxIdx(i), []);
  const closeLightbox = useCallback(() => setLightboxIdx(null), []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (lightboxIdx === null) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev !== null ? Math.min(prev + 1, filtered.length - 1) : null));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) => (prev !== null ? Math.max(prev - 1, 0) : null));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxIdx, closeLightbox, filtered.length]);

  return (
    <InternalPageShell>
      {/* Header */}
      <section className="bg-surface-subtle/60">
        <div className="container-page">
          <InternalPageHeader
            breadcrumbs={[
              { label: t('common.back_home'), href: '/' },
              { label: t('nav.gallery') },
            ]}
            eyebrow={t('gallery.visual_showcase')}
            title={t('nav.gallery')}
            subtitle={t('gallery.subtitle')}
          />
        </div>
      </section>

      {/* Main Grid */}
      <section className="section-padding">
        <div className="container-page">
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-dashed border-destructive/40 bg-card p-12 text-center">
              <AlertCircle className="mx-auto mb-3 h-10 w-10 text-destructive/80" />
              <p className="mb-4 text-sm font-semibold text-foreground">{t('common.error')}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-brand-strong"
              >
                <RefreshCw className="h-3.5 w-3.5" /> {t('products.retry')}
              </button>
            </div>
          ) : images.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card py-20 text-center">
              <ImageIcon className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{t('gallery.not_found')}</p>
            </div>
          ) : (
            <>
              {/* Category Filters */}
              {categories.length > 1 && (
                <div className="mb-8 flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                        activeCategory === cat
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      {cat === 'All' ? t('common.view_all') : cat}
                    </button>
                  ))}
                </div>
              )}

              {filtered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-card py-16 text-center">
                  <p className="text-sm text-muted-foreground">{t('gallery.no_images_category')}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {filtered.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      className="card-engineering group flex flex-col overflow-hidden text-start"
                      onClick={() => openLightbox(i)}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-surface-subtle">
                        {!failedImages[img.id] ? (
                          <img
                            src={img.image_url}
                            alt={img.alt_text || img.title || t('gallery.title')}
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [img.id]: true }))
                            }
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                            <ImageIcon className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <p
                          dir="auto"
                          className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary"
                        >
                          {img.title || t('gallery.title')}
                        </p>
                        {img.category_title && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {img.category_title}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxIdx !== null && filtered[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
            onClick={closeLightbox}
          >
            <button
              type="button"
              onClick={closeLightbox}
              className="absolute right-6 top-6 z-10 rounded-full bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
              aria-label={t('common.close')}
            >
              <X className="h-5 w-5" />
            </button>
            {lightboxIdx > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(lightboxIdx - 1);
                }}
                className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                aria-label={t('common.previous')}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
            {lightboxIdx < filtered.length - 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(lightboxIdx + 1);
                }}
                className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                aria-label={t('common.next')}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
            <div
              className="flex max-h-[85vh] max-w-4xl flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={filtered[lightboxIdx].image_url}
                alt={filtered[lightboxIdx].alt_text || filtered[lightboxIdx].title}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
              <div className="mt-4 text-center text-white">
                <h3 className="font-heading text-lg font-semibold">
                  {filtered[lightboxIdx].title}
                </h3>
                {filtered[lightboxIdx].caption && (
                  <p className="mt-1 max-w-xl text-sm text-white/70">
                    {filtered[lightboxIdx].caption}
                  </p>
                )}
                {filtered[lightboxIdx].category_title && (
                  <p className="mt-1 text-xs text-emerald-400">
                    {filtered[lightboxIdx].category_title}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </InternalPageShell>
  );
}