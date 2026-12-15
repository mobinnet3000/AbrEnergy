'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';
import { DEFAULT_LOGO_SRC, LOGO_HEIGHT, LOGO_WIDTH } from '@/components/layout/brand-logo';

interface BrandLoadingProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

/**
 * Logo-based solar orbital loading indicator for AbarEnergy.
 * Respects `prefers-reduced-motion` via `motion-safe:`.
 */
export function BrandLoading({
  label,
  fullScreen = false,
  className,
}: BrandLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="brand-loading"
      className={cn(
        'flex flex-col items-center justify-center gap-4 select-none',
        fullScreen ? 'min-h-[60vh] py-20' : 'py-14',
        className,
      )}
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Outer solar ring */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-[#086634]/15 border-t-[#086634] border-r-emerald-400 motion-safe:animate-spin dark:border-emerald-500/20 dark:border-t-emerald-400"
          style={{ animationDuration: '1.35s' }}
        />
        {/* Inner ambient halo */}
        <span
          aria-hidden="true"
          className="absolute inset-2 rounded-full bg-emerald-500/10 motion-safe:animate-pulse"
        />
        {/* Brand logo chip */}
        <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/95 p-2 shadow-sm ring-1 ring-[#086634]/15">
          <Image
            src={DEFAULT_LOGO_SRC}
            alt="AbarEnergy"
            width={LOGO_WIDTH}
            height={LOGO_HEIGHT}
            priority
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      {label ? (
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
      ) : (
        <span className="sr-only">Loading AbarEnergy...</span>
      )}
    </div>
  );
}
