'use client';
import { cn } from '@/lib/utils';

interface TechnicalBlueprintPlaceholderProps {
  title?: string;
  tag?: string;
  variant?: 'solar' | 'project' | 'article';
  className?: string;
}

/**
 * Crisp AbarEnergy engineering schematic fallback when a CMS item
 * does not have a cover photograph. Never fabricates product/project photos
 * or uses unrelated stock imagery.
 */
export function TechnicalBlueprintPlaceholder({
  title,
  tag,
  variant = 'solar',
  className,
}: TechnicalBlueprintPlaceholderProps) {
  return (
    <div
      className={cn(
        'relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EAF4EE] via-[#F4F8F5] to-[#E2EFE7] p-4 text-[#064B2B] select-none dark:from-[#080B09] dark:via-[#0D1912] dark:to-[#07140D] dark:text-[#34D399]',
        className,
      )}
    >
      {/* Top engineering accent bar */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#086634] via-[#064B2B] to-[#080B09] dark:from-[#10B981] dark:via-[#086634] dark:to-[#064B2B]"
      />

      {/* Blueprint grid & precision schematic SVG */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id={`bp-grid-${variant}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="0.8"
            />
          </pattern>
          <linearGradient id={`bp-glow-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#bp-grid-${variant})`} />
        <circle cx="320" cy="60" r="95" fill={`url(#bp-glow-${variant})`} />

        {/* Corner registration marks */}
        <g stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" fill="none">
          <path d="M14 26 L14 14 L26 14" />
          <path d="M386 26 L386 14 L374 14" />
          <path d="M14 274 L14 286 L26 286" />
          <path d="M386 274 L386 286 L374 286" />
        </g>

        {variant === 'solar' && (
          <g stroke="currentColor" strokeOpacity="0.42" fill="none" strokeWidth="1.4">
            {/* PV Array Schematic */}
            <rect
              x="76"
              y="78"
              width="148"
              height="94"
              rx="4"
              fill="currentColor"
              fillOpacity="0.06"
              transform="skewX(-12)"
            />
            <line x1="113" y1="78" x2="113" y2="172" transform="skewX(-12)" />
            <line x1="150" y1="78" x2="150" y2="172" transform="skewX(-12)" />
            <line x1="187" y1="78" x2="187" y2="172" transform="skewX(-12)" />
            <line x1="76" y1="109" x2="224" y2="109" transform="skewX(-12)" />
            <line x1="76" y1="141" x2="224" y2="141" transform="skewX(-12)" />
            {/* Inverter / Grid Bus */}
            <rect x="262" y="102" width="58" height="58" rx="8" fill="currentColor" fillOpacity="0.08" />
            <path d="M279 131 L290 116 L290 128 L304 128 L293 145 L293 133 Z" fill="currentColor" fillOpacity="0.22" />
            <path d="M210 131 L262 131" strokeDasharray="5 3" strokeOpacity="0.6" />
            <circle cx="210" cy="131" r="3" fill="currentColor" />
            <circle cx="262" cy="131" r="3" fill="currentColor" />
            {/* Grounding & Telemetry Line */}
            <path d="M62 214 L338 214" strokeOpacity="0.25" strokeDasharray="3 4" />
          </g>
        )}

        {variant === 'project' && (
          <g stroke="currentColor" strokeOpacity="0.42" fill="none" strokeWidth="1.4">
            {/* Plant Site / Structural Layout */}
            <rect x="56" y="76" width="288" height="148" rx="6" strokeDasharray="6 4" fill="currentColor" fillOpacity="0.04" />
            <rect x="78" y="98" width="74" height="52" rx="3" fill="currentColor" fillOpacity="0.08" />
            <rect x="163" y="98" width="74" height="52" rx="3" fill="currentColor" fillOpacity="0.08" />
            <rect x="248" y="98" width="74" height="52" rx="3" fill="currentColor" fillOpacity="0.08" />
            {/* Sub-grid inside blocks */}
            <line x1="115" y1="98" x2="115" y2="150" strokeOpacity="0.28" />
            <line x1="200" y1="98" x2="200" y2="150" strokeOpacity="0.28" />
            <line x1="285" y1="98" x2="285" y2="150" strokeOpacity="0.28" />
            {/* DC Combiner Bus */}
            <line x1="78" y1="184" x2="322" y2="184" strokeOpacity="0.6" />
            <line x1="115" y1="150" x2="115" y2="184" />
            <line x1="200" y1="150" x2="200" y2="184" />
            <line x1="285" y1="150" x2="285" y2="184" />
            <circle cx="115" cy="184" r="4" fill="currentColor" />
            <circle cx="200" cy="184" r="4" fill="currentColor" />
            <circle cx="285" cy="184" r="4" fill="currentColor" />
          </g>
        )}

        {variant === 'article' && (
          <g stroke="currentColor" strokeOpacity="0.42" fill="none" strokeWidth="1.4">
            <rect x="74" y="64" width="252" height="172" rx="8" fill="currentColor" fillOpacity="0.05" />
            <line x1="100" y1="96" x2="240" y2="96" strokeWidth="2" strokeOpacity="0.45" />
            <line x1="100" y1="118" x2="292" y2="118" strokeOpacity="0.28" />
            <line x1="100" y1="136" x2="264" y2="136" strokeOpacity="0.28" />
            {/* Yield / Irradiance Curve */}
            <path
              d="M100 206 C135 206, 155 162, 195 162 C235 162, 255 196, 300 174"
              strokeWidth="2"
              strokeOpacity="0.7"
            />
            <circle cx="195" cy="162" r="4" fill="currentColor" />
            <circle cx="300" cy="174" r="3.5" fill="currentColor" />
          </g>
        )}
      </svg>

      {/* Top technical tag */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        {tag ? (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#086634]/20 bg-white/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#064B2B] shadow-2xs dark:border-emerald-400/25 dark:bg-[#080B09]/85 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-[#086634] dark:bg-emerald-400" aria-hidden />
            <span>{tag}</span>
          </span>
        ) : (
          <span />
        )}
      </div>

      {/* Bottom caption */}
      {title && (
        <div className="relative z-10 mt-auto pt-4">
          <div className="inline-block max-w-full rounded-md border border-[#086634]/15 bg-white/85 px-2.5 py-1 backdrop-blur-xs dark:border-emerald-400/20 dark:bg-[#080B09]/80">
            <p className="line-clamp-1 font-heading text-xs font-semibold text-[#080B09] dark:text-slate-100">
              {title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
