'use client';

import React from 'react';

/**
 * Custom botanical SVG illustration of a 15-year-old Zagros / Persian Oak
 * (Quercus brantii Lindl.) for the Energy Card environmental impact section.
 * Visual illustration only; not presented as scientific evidence.
 */
export function ZagrosOakIllustration({ className = 'h-24 w-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Quercus brantii Lindl. (Zagros Oak) 15-year-old illustration"
    >
      <defs>
        <radialGradient id="oakGlow" cx="50%" cy="42%" r="50%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oakCanopyBack" x1="20" y1="16" x2="100" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#047857" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="oakCanopyFront" x1="28" y1="22" x2="92" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#059669" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="oakTrunk" x1="60" y1="54" x2="60" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>

      {/* Ambient canopy glow */}
      <circle cx="60" cy="52" r="50" fill="url(#oakGlow)" />

      {/* Ground hill (Zagros rocky foothill) */}
      <path
        d="M16 104C32 95 88 95 104 104"
        stroke="#34d399"
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <ellipse cx="60" cy="104" rx="34" ry="4.5" fill="#022c22" fillOpacity="0.55" />

      {/* Trunk and spreading Zagros branches */}
      <path
        d="M57 103C57 90 56 76 55 62C51 54 44 48 38 44M63 103C63 90 64 76 65 61C70 53 77 48 83 45M60 72C60 62 60 52 60 42"
        stroke="url(#oakTrunk)"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Outer oak crown */}
      <path
        d="M60 16C48 16 39 22 36 30C27 31 21 38 22 47C22 56 29 63 39 64C44 68 51 70 60 70C69 70 76 68 81 64C91 63 98 56 98 47C99 38 93 31 84 30C81 22 72 16 60 16Z"
        fill="url(#oakCanopyBack)"
        stroke="#a7f3d0"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />

      {/* Inner sunlit foliage clusters */}
      <path
        d="M60 22C51 22 45 27 43 34C36 35 32 41 33 48C34 54 40 58 47 58C51 61 55 62 60 62C65 62 69 61 73 58C80 58 86 54 87 48C88 41 84 35 77 34C75 27 69 22 60 22Z"
        fill="url(#oakCanopyFront)"
      />

      {/* Acorn accents (Quercus brantii signature) */}
      <g>
        <ellipse cx="42" cy="46" rx="2.3" ry="3.2" fill="#fbbf24" />
        <path d="M39.5 44C41 42.5 43 42.5 44.5 44" stroke="#92400e" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="77" cy="43" rx="2.3" ry="3.2" fill="#fbbf24" />
        <path d="M74.5 41C76 39.5 78 39.5 79.5 41" stroke="#92400e" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
