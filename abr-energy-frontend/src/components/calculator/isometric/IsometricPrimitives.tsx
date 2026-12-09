'use client';

import React from 'react';

// ============================================================================
// Centralized Isometric Projection (29.36 deg / 320:180 = 0.5625 slope)
// +u: down-right (east/front-right)
// +v: down-left  (south/front-left)
// +z: straight up
// ============================================================================
export const ISO_SLOPE = 0.5625;

export function iso(u: number, v: number, z = 0): [number, number] {
  return [u - v, (u + v) * ISO_SLOPE - z];
}

export function pts(coords: Array<[number, number, number?]>): string {
  return coords
    .map(([u, v, z = 0]) => {
      const [x, y] = iso(u, v, z);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function isoPt(u: number, v: number, z = 0): string {
  const [x, y] = iso(u, v, z);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

// ============================================================================
// Architectural Box Primitive with Optional Top-Edge Bevel Highlight
// Key Light: Upper-Left-Front -> Top brightest, Left mid-lit, Right shaded
// ============================================================================
export interface IsoBoxProps {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  z0: number;
  z1: number;
  topFill: string;
  leftFill: string;
  rightFill: string;
  stroke?: string;
  strokeWidth?: number;
  bevelHighlight?: string;
  opacity?: number;
}

export function IsoBox({
  u0,
  u1,
  v0,
  v1,
  z0,
  z1,
  topFill,
  leftFill,
  rightFill,
  stroke = 'rgba(15, 23, 42, 0.14)',
  strokeWidth = 0.65,
  bevelHighlight,
  opacity = 1,
}: IsoBoxProps) {
  return (
    <g opacity={opacity}>
      {/* Top face (z = z1) */}
      <polygon
        points={pts([
          [u0, v0, z1],
          [u1, v0, z1],
          [u1, v1, z1],
          [u0, v1, z1],
        ])}
        fill={topFill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {/* Front-left face (v = v1) */}
      <polygon
        points={pts([
          [u0, v1, z1],
          [u1, v1, z1],
          [u1, v1, z0],
          [u0, v1, z0],
        ])}
        fill={leftFill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {/* Front-right face (u = u1) */}
      <polygon
        points={pts([
          [u1, v0, z1],
          [u1, v1, z1],
          [u1, v1, z0],
          [u1, v0, z0],
        ])}
        fill={rightFill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {/* Subtle specular edge along the key-lit top-front ridges */}
      {bevelHighlight && (
        <polyline
          points={pts([
            [u0, v1, z1],
            [u1, v1, z1],
            [u1, v0, z1],
          ])}
          fill="none"
          stroke={bevelHighlight}
          strokeWidth="0.7"
          strokeOpacity="0.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

// ============================================================================
// Layered Physical Contact & Directional Cast Shadow
// Consistent key light from upper-left casts soft shadow toward (+u, +v)
// ============================================================================
export function ContactShadow({
  wu,
  wv,
  castU = 5,
  castV = 3,
  opacity = 0.2,
}: {
  wu: number;
  wv: number;
  castU?: number;
  castV?: number;
  opacity?: number;
}) {
  return (
    <g className="pointer-events-none">
      {/* Soft directional cast shadow */}
      <polygon
        points={pts([
          [-wu + 1, -wv + 1, 0],
          [wu + castU, -wv + castV, 0],
          [wu + castU, wv + castV, 0],
          [-wu + castU * 0.4, wv + castV, 0],
        ])}
        fill="#0F172A"
        fillOpacity={opacity * 0.55}
      />
      {/* Tight ambient occlusion directly beneath footprint */}
      <polygon
        points={pts([
          [-wu - 0.8, -wv - 0.8, 0],
          [wu + 0.8, -wv - 0.8, 0],
          [wu + 0.8, wv + 0.8, 0],
          [-wu - 0.8, wv + 0.8, 0],
        ])}
        fill="#0F172A"
        fillOpacity={opacity}
      />
    </g>
  );
}

// ============================================================================
// Isometric Ellipse / Recessed Ring Helper (mapped onto a vertical plane)
// plane: 'left' (v = const, normal along +v) | 'right' (u = const, normal along +u)
// ============================================================================
export function IsometricEllipsePoints(
  centerU: number,
  centerV: number,
  centerZ: number,
  radiusAxis: number,
  radiusZ: number,
  plane: 'left' | 'right' | 'top',
  segments = 20,
): string {
  const coords: Array<[number, number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    if (plane === 'left') {
      coords.push([centerU + c * radiusAxis, centerV, centerZ + s * radiusZ]);
    } else if (plane === 'right') {
      coords.push([centerU, centerV + c * radiusAxis, centerZ + s * radiusZ]);
    } else {
      coords.push([centerU + c * radiusAxis, centerV + s * radiusZ, centerZ]);
    }
  }
  return pts(coords);
}

// ============================================================================
// Centralized Material & Lighting SVG Definitions
// ============================================================================
export function IsometricMaterialDefs({ isNightMode }: { isNightMode: boolean }) {
  return (
    <defs>
      {/* Studio Backdrop Radial Vignette */}
      <radialGradient id="studio-backdrop-grad" cx="50%" cy="42%" r="65%">
        <stop offset="0%" stopColor={isNightMode ? '#111C33' : '#FAF9F6'} />
        <stop offset="65%" stopColor={isNightMode ? '#0B1324' : '#F1F5F2'} />
        <stop offset="100%" stopColor={isNightMode ? '#070D19' : '#E5EBE7'} />
      </radialGradient>

      {/* Architectural Concrete Plinth & Foundation */}
      <linearGradient id="arch-plinth-top" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#1E293B' : '#EAE6DF'} />
        <stop offset="100%" stopColor={isNightMode ? '#141D2E' : '#DDD7CD'} />
      </linearGradient>
      <linearGradient id="arch-plinth-left" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#162033' : '#CFC8BC'} />
        <stop offset="100%" stopColor={isNightMode ? '#0F172A' : '#B8B0A2'} />
      </linearGradient>
      <linearGradient id="arch-plinth-right" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#0F172A' : '#B8B0A2'} />
        <stop offset="100%" stopColor={isNightMode ? '#090E1A' : '#9E9689'} />
      </linearGradient>

      {/* Warm Natural Oak Flooring (Living Room) */}
      <linearGradient id="oak-floor-base" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#2A221B' : '#F2E5D3'} />
        <stop offset="55%" stopColor={isNightMode ? '#231C16' : '#E8D5BC'} />
        <stop offset="100%" stopColor={isNightMode ? '#1C1611' : '#DFC7A9'} />
      </linearGradient>

      {/* Honed Porcelain Stone Flooring (Kitchen) */}
      <linearGradient id="stone-floor-base" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#1A2426' : '#F3F4F1'} />
        <stop offset="60%" stopColor={isNightMode ? '#141D1F' : '#E7EAE6'} />
        <stop offset="100%" stopColor={isNightMode ? '#101819' : '#DCE0DB'} />
      </linearGradient>

      {/* Plaster Interior Walls */}
      <linearGradient id="wall-left-plaster" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#1D2638' : '#F9F8F5'} />
        <stop offset="100%" stopColor={isNightMode ? '#151D2C' : '#EEECE6'} />
      </linearGradient>
      <linearGradient id="wall-right-plaster" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#141C2B' : '#EAE7E0'} />
        <stop offset="100%" stopColor={isNightMode ? '#0F1522' : '#DCD8CE'} />
      </linearGradient>

      {/* Architectural Roof Slab (Slate / Warm Concrete Parapet) */}
      <linearGradient id="roof-slab-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#1B2838' : '#E5EAE8'} />
        <stop offset="50%" stopColor={isNightMode ? '#162230' : '#D8E0DD'} />
        <stop offset="100%" stopColor={isNightMode ? '#111A26' : '#CBD5D1'} />
      </linearGradient>

      {/* Window Glass with Architectural Sky Reflection */}
      <linearGradient id="window-glass-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={isNightMode ? '#1E3A5F' : '#CDE7F5'} stopOpacity="0.92" />
        <stop offset="45%" stopColor={isNightMode ? '#152A47' : '#E8F4FA'} stopOpacity="0.82" />
        <stop offset="100%" stopColor={isNightMode ? '#0B1628' : '#B6D9EC'} stopOpacity="0.9" />
      </linearGradient>

      {/* Monocrystalline PV Solar Cell Pattern */}
      <pattern id="solar-cell-pattern" width="12" height="8" patternUnits="userSpaceOnUse">
        <rect width="12" height="8" fill="#0B1F4D" stroke="#1E3A8A" strokeWidth="0.55" />
        <line x1="6" y1="0" x2="6" y2="8" stroke="#3B82F6" strokeWidth="0.35" strokeOpacity="0.55" />
        <line x1="0" y1="4" x2="12" y2="4" stroke="#60A5FA" strokeWidth="0.25" strokeOpacity="0.35" />
      </pattern>

      {/* Appliance Material Finishes */}
      <radialGradient id="lamp-radial-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FDE047" stopOpacity="0.65" />
        <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="lamp-shade-grad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="45%" stopColor="#FFFBEB" />
        <stop offset="100%" stopColor="#F5D076" />
      </linearGradient>

      {/* Brushed Stainless Steel */}
      <linearGradient id="iso-steel-front" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E6EBF0" />
        <stop offset="45%" stopColor="#CFD7E0" />
        <stop offset="100%" stopColor="#9AA6B5" />
      </linearGradient>
      <linearGradient id="iso-steel-side" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#B4BFC9" />
        <stop offset="100%" stopColor="#7E8B9B" />
      </linearGradient>
      <linearGradient id="iso-steel-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
        <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>

      {/* Satin White Enamel */}
      <linearGradient id="iso-white-front" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#F1F5F9" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient id="iso-white-side" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>

      {/* Dark Graphite / Anodized Chassis */}
      <linearGradient id="iso-graphite-front" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#1E293B" />
      </linearGradient>

      {/* Walnut / Natural Wood Cabinetry */}
      <linearGradient id="iso-wood-top" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#CFA173" />
        <stop offset="100%" stopColor="#B07F50" />
      </linearGradient>
      <linearGradient id="iso-wood-front" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#9B6A3F" />
        <stop offset="100%" stopColor="#774D29" />
      </linearGradient>
      <linearGradient id="iso-wood-side" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#7E522E" />
        <stop offset="100%" stopColor="#5D3A1F" />
      </linearGradient>

      {/* Deep Glass & Display Screens */}
      <linearGradient id="iso-drum-glass" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
        <stop offset="45%" stopColor="#0F172A" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#020617" stopOpacity="0.96" />
      </linearGradient>

      <linearGradient id="tv-screen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="45%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>

      <linearGradient id="tv-screen-glow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
        <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#0284C7" stopOpacity="0.04" />
      </linearGradient>

      <linearGradient id="pc-screen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#065F46" />
        <stop offset="50%" stopColor="#064E3B" />
        <stop offset="100%" stopColor="#022C22" />
      </linearGradient>

      <linearGradient id="kettle-steel-grad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#B8C2CC" />
        <stop offset="32%" stopColor="#F8FAFC" />
        <stop offset="72%" stopColor="#94A3B8" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>

      {/* Soft Studio Model Drop Shadow */}
      <filter id="building-shadow" x="-12%" y="-12%" width="124%" height="130%">
        <feDropShadow
          dx="8"
          dy="16"
          stdDeviation="14"
          floodColor="#0F172A"
          floodOpacity={isNightMode ? '0.55' : '0.18'}
        />
      </filter>

      {/* Subtle Ambient Occlusion Blur */}
      <filter id="soft-ao-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.5" />
      </filter>
    </defs>
  );
}
