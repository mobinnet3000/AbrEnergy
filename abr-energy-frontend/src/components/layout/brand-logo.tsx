'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '@/i18n';
import { useSiteSettings } from '@/hooks/use-api';
import { resolveMediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

// Phase 12.29 — Official brand logo asset with resilient fallback.
export const DEFAULT_LOGO_SRC = '/abar-energy-logo.png';
export const LOGO_WIDTH = 607;
export const LOGO_HEIGHT = 246;

export function BrandLogo({
  className,
  nameClassName,
  priority = false,
}: {
  className?: string;
  nameClassName?: string;
  priority?: boolean;
}) {
  const { locale } = useLocale();
  const { data: settings } = useSiteSettings();
  const [imgError, setImgError] = useState(false);

  const cmsLogo = !imgError && settings?.logo ? resolveMediaUrl(settings.logo as string) : '';
  const src = cmsLogo || DEFAULT_LOGO_SRC;
  const brandName = 'AbarEnergy';

  return (
    <Link
      href={`/${locale}`}
      data-testid="brand-logo"
      className={cn(
        'group flex items-center gap-2 sm:gap-2.5 rounded-lg outline-none transition focus-visible:ring-2 focus-visible:ring-[#086634] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent dark:focus-visible:ring-emerald-400',
        className,
      )}
    >
      {/* object-contain + intrinsic ratio: never stretch, crop, or blur.
          Adaptive light chip keeps dark-green mark legible on dark/light headers. */}
      <span className="flex shrink-0 items-center justify-center rounded-xl bg-white/95 p-1 ring-1 ring-[#086634]/12 shadow-xs dark:bg-white/95 dark:ring-white/15">
        <Image
          src={src}
          alt={brandName}
          width={LOGO_WIDTH}
          height={LOGO_HEIGHT}
          priority={priority}
          onError={() => setImgError(true)}
          className="h-6 w-auto max-w-[4.5rem] object-contain sm:h-8 sm:max-w-[6.5rem]"
        />
      </span>
      <span
        aria-hidden
        dir="ltr"
        className={cn('font-heading font-bold text-base tracking-tight sm:text-xl select-none', nameClassName)}
      >
        {brandName}
      </span>
    </Link>
  );
}
