'use client';

import React from 'react';
import { useLocale } from '@/i18n';
import type { ApplianceIconKey } from '../types';
import {
  iso,
  pts,
  isoPt,
  IsoBox,
  ContactShadow,
  IsometricEllipsePoints,
} from './IsometricPrimitives';

export interface ApplianceSvgProps {
  icon: ApplianceIconKey;
  quantity: number;
  power_w: number;
  usage_hours: number;
  name: string;
  variantName?: string;
  isSelected?: boolean;
  isHovered?: boolean;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

interface InternalSvgProps extends ApplianceSvgProps {
  offLabel: string;
  inactiveLabel: string;
  qtyUnit: string;
}

function handleSvgKeyDown(e: React.KeyboardEvent<SVGGElement>, onClick?: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onClick?.();
  }
}

function buildAriaLabel(
  name: string,
  quantity: number,
  power_w: number,
  isActive: boolean,
  qtyUnit: string,
  inactiveLabel: string,
): string {
  const base = `${name}: ${quantity} ${qtyUnit}, ${power_w}W`;
  return isActive ? base : `${base} (${inactiveLabel})`;
}

/**
 * Refined micro-badge: hidden at rest to avoid visual clutter,
 * revealed smoothly on hover/selection or when inactive.
 */
function ApplianceBadge({
  quantity,
  power_w,
  isActive = true,
  isSelected = false,
  isHovered = false,
  offLabel,
  x = 0,
  y = -58,
}: {
  quantity: number;
  power_w: number;
  isActive?: boolean;
  isSelected?: boolean;
  isHovered?: boolean;
  offLabel: string;
  x?: number;
  y?: number;
}) {
  const label = !isActive
    ? quantity > 1
      ? `×${quantity} • ${offLabel}`
      : offLabel
    : quantity > 1
      ? `×${quantity} • ${power_w}W`
      : `${power_w}W`;

  const visible = isSelected || isHovered || !isActive;
  const pillWidth = Math.max(54, Math.min(104, label.length * 6.5 + 14));

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="pointer-events-none select-none transition-opacity duration-200"
      opacity={visible ? 1 : 0}
    >
      <rect
        x={-pillWidth / 2}
        y="-11"
        width={pillWidth}
        height="19"
        rx="9.5"
        fill={isActive ? '#064E3B' : '#334155'}
        fillOpacity="0.92"
        stroke={isActive ? '#10B981' : '#64748B'}
        strokeWidth="1"
      />
      <text
        x="0"
        y="-0.5"
        fill="#FFFFFF"
        fontSize="9"
        fontWeight="600"
        fontFamily="monospace"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {label}
      </text>
    </g>
  );
}

// ============================================================================
// 1. Isometric Architectural Floor Lamp & Lighting
// ============================================================================
export function IsometricLamp({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      {isActive && (
        <ellipse
          cx="0"
          cy="2"
          rx="30"
          ry="17"
          fill="url(#lamp-radial-glow)"
          fillOpacity={isHovered || isSelected ? 0.8 : 0.55}
        />
      )}

      {/* Directional Cast Shadow + Contact AO */}
      <ellipse cx="3" cy="2.5" rx="13" ry="7" fill="#0F172A" fillOpacity="0.18" />
      <ellipse cx="0" cy="1.5" rx="10" ry="5.5" fill="#0F172A" fillOpacity="0.24" />

      {/* Weighted Brushed-Brass Circular Base */}
      <ellipse cx="0" cy="1" rx="10" ry="5.5" fill="#334155" stroke="#1E293B" strokeWidth="0.6" />
      <ellipse cx="0" cy="-0.8" rx="10" ry="5.5" fill="#64748B" stroke="#475569" strokeWidth="0.6" />
      <ellipse cx="0" cy="-1.2" rx="4" ry="2.2" fill="#CBD5E1" />

      {/* Slender Architectural Stem with Specular Highlight */}
      <line x1="0" y1="-1" x2="0" y2="-41" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="-0.6" y1="-2" x2="-0.6" y2="-40" stroke="#E2E8F0" strokeWidth="0.65" strokeLinecap="round" />

      {/* Inner Warm Bulb Glow */}
      {isActive && <ellipse cx="0" cy="-35" rx="10.5" ry="5.8" fill="#FEF08A" fillOpacity="0.62" />}

      {/* Drum Lampshade */}
      <path
        d="M -12.5,-34 L -9.5,-50 C -9.5,-53 9.5,-53 9.5,-50 L 12.5,-34 C 12.5,-29 -12.5,-29 -12.5,-34 Z"
        fill={isActive ? 'url(#lamp-shade-grad)' : '#CBD5E1'}
        stroke="#94A3B8"
        strokeWidth="0.65"
      />
      <ellipse
        cx="0"
        cy="-50"
        rx="9.5"
        ry="4.5"
        fill={isActive ? '#FEF9C3' : '#E2E8F0'}
        stroke="#94A3B8"
        strokeWidth="0.6"
      />
      <ellipse
        cx="0"
        cy="-34"
        rx="12.5"
        ry="5.2"
        fill="none"
        stroke={isActive ? '#FDE047' : '#94A3B8'}
        strokeWidth="0.7"
        strokeOpacity="0.55"
      />

      {quantity > 1 && (
        <g transform="translate(19, 4) scale(0.56)">
          <ellipse cx="1" cy="1.5" rx="9" ry="5" fill="#0F172A" fillOpacity="0.2" />
          <ellipse cx="0" cy="0" rx="8" ry="4.5" fill="#475569" />
          <line x1="0" y1="0" x2="0" y2="-24" stroke="#64748B" strokeWidth="2.5" />
          <path
            d="M -10,-20 L -7,-32 C -7,-34 7,-34 7,-32 L 10,-20 C 10,-17 -10,-17 -10,-20 Z"
            fill={isActive ? 'url(#lamp-shade-grad)' : '#CBD5E1'}
            stroke="#94A3B8"
            strokeWidth="0.7"
          />
        </g>
      )}

      <ApplianceBadge
        quantity={quantity}
        power_w={power_w}
        isActive={isActive}
        isSelected={isSelected}
        isHovered={isHovered}
        offLabel={offLabel}
        x={0}
        y={-64}
      />
    </g>
  );
}

// ============================================================================
// 2. Isometric Refrigerator (Variant-Aware Industrial Design)
// ============================================================================
type FridgeVariantKind = 'mini' | 'single' | 'combo' | 'side-by-side' | 'chest';

function detectFridgeVariant(variantName?: string, power_w?: number): FridgeVariantKind {
  const v = (variantName || '').toLowerCase();
  if (v.includes('صندوقی') || v.includes('chest')) return 'chest';
  if (v.includes('ساید') || v.includes('side-by-side') || v.includes('side by side') || v.includes('32')) return 'side-by-side';
  if (v.includes('هتلی') || v.includes('کوچک') || v.includes('mini') || v.includes('5ft') || v.includes('۵ فوت')) return 'mini';
  if (v.includes('تک درب') || v.includes('single') || v.includes('12ft') || v.includes('۱۰ تا ۱۲')) return 'single';
  if (v.includes('دوقلو') || v.includes('کمبو') || v.includes('combo') || v.includes('16ft')) return 'combo';
  if (power_w && power_w <= 95) return 'mini';
  if (power_w && power_w >= 230) return 'side-by-side';
  return 'combo';
}

export function IsometricRefrigerator({
  name,
  variantName,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  const kind = detectFridgeVariant(variantName, power_w);

  if (kind === 'chest') {
    return (
      <g
        onClick={onClick}
        onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
        className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
        role="button"
        tabIndex={0}
        aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
      >
        <ContactShadow wu={19} wv={12} castU={6} castV={4} />
        {/* Leveled Feet */}
        <IsoBox u0={-17} u1={-13} v0={7} v1={10} z0={0} z1={2} topFill="#334155" leftFill="#1E293B" rightFill="#0F172A" />
        <IsoBox u0={13} u1={17} v0={7} v1={10} z0={0} z1={2} topFill="#334155" leftFill="#1E293B" rightFill="#0F172A" />
        {/* Main Insulated Body */}
        <IsoBox
          u0={-18} u1={18} v0={-11} v1={11} z0={2} z1={23}
          topFill="#F8FAFC" leftFill="url(#iso-white-front)" rightFill="url(#iso-white-side)"
          bevelHighlight="#FFFFFF"
        />
        {/* Hinged Top Lid */}
        <IsoBox
          u0={-18.5} u1={18.5} v0={-11.5} v1={11.5} z0={23.5} z1={27}
          topFill="#FFFFFF" leftFill="#E2E8F0" rightFill="#CBD5E1"
          bevelHighlight="#FFFFFF"
        />
        {/* Lid Handle & Thermostat Panel */}
        <IsoBox u0={-6} u1={6} v0={11.2} v1={12.4} z0={23.8} z1={25.5} topFill="#CBD5E1" leftFill="#64748B" rightFill="#475569" />
        <polygon points={pts([[10, 11.1, 6], [15, 11.1, 6], [15, 11.1, 10], [10, 11.1, 10]])} fill="#1E293B" />
        <circle cx={iso(12.5, 11.2, 8)[0]} cy={iso(12.5, 11.2, 8)[1]} r="1.1" fill={isActive ? '#10B981' : '#64748B'} />
        {/* Side Louvers */}
        <line x1={iso(18.1, -6, 6)[0]} y1={iso(18.1, -6, 6)[1]} x2={iso(18.1, 6, 6)[0]} y2={iso(18.1, 6, 6)[1]} stroke="#64748B" strokeWidth="0.9" />
        <line x1={iso(18.1, -6, 8.5)[0]} y1={iso(18.1, -6, 8.5)[1]} x2={iso(18.1, 6, 8.5)[0]} y2={iso(18.1, 6, 8.5)[1]} stroke="#64748B" strokeWidth="0.9" />
        <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-46} />
      </g>
    );
  }

  const wu = kind === 'side-by-side' ? 16.5 : kind === 'mini' ? 10.5 : 13;
  const wv = kind === 'side-by-side' ? 12.5 : kind === 'mini' ? 9.5 : 11.5;
  const height = kind === 'mini' ? 28 : kind === 'single' ? 45 : kind === 'side-by-side' ? 54 : 50;

  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={wu} wv={wv} castU={6} castV={4} />

      {/* Recessed Leveling Plinth */}
      <IsoBox u0={-wu + 1} u1={wu - 1} v0={-wv + 1} v1={wv - 1} z0={0} z1={2} topFill="#1E293B" leftFill="#1E293B" rightFill="#0F172A" />

      {/* Main Brushed-Steel Cabinet */}
      <IsoBox
        u0={-wu} u1={wu} v0={-wv} v1={wv} z0={2} z1={height}
        topFill="#F1F5F9"
        leftFill="url(#iso-steel-front)"
        rightFill="url(#iso-steel-side)"
        bevelHighlight="#FFFFFF"
      />

      {/* Specular Vertical Sheen on Front Face */}
      <polygon
        points={pts([[-wu + 1.5, wv + 0.1, height - 1.5], [0, wv + 0.1, height - 1.5], [-4, wv + 0.1, 3], [-wu + 1.5, wv + 0.1, 3]])}
        fill="url(#iso-steel-sheen)"
        className="pointer-events-none"
      />

      {kind === 'side-by-side' ? (
        <>
          {/* Vertical Center Door Gap */}
          <line x1={iso(0, wv + 0.2, 2.5)[0]} y1={iso(0, wv + 0.2, 2.5)[1]} x2={iso(0, wv + 0.2, height - 0.8)[0]} y2={iso(0, wv + 0.2, height - 0.8)[1]} stroke="#334155" strokeWidth="1.2" />
          {/* Extruded Dual Handles */}
          <IsoBox u0={-2.8} u1={-1.6} v0={wv} v1={wv + 1.3} z0={18} z1={42} topFill="#F8FAFC" leftFill="#CBD5E1" rightFill="#64748B" />
          <IsoBox u0={1.6} u1={2.8} v0={wv} v1={wv + 1.3} z0={18} z1={42} topFill="#F8FAFC" leftFill="#CBD5E1" rightFill="#64748B" />
          {/* Recessed Water & Ice Dispenser Alcove */}
          <polygon
            points={pts([[-wu + 3.2, wv + 0.2, 25], [-4.5, wv + 0.2, 25], [-4.5, wv + 0.2, 39], [-wu + 3.2, wv + 0.2, 39]])}
            fill="#0F172A"
            stroke="#64748B"
            strokeWidth="0.6"
          />
          <line x1={iso(-wu + 4.2, wv + 0.3, 37)[0]} y1={iso(-wu + 4.2, wv + 0.3, 37)[1]} x2={iso(-5.5, wv + 0.3, 37)[0]} y2={iso(-5.5, wv + 0.3, 37)[1]} stroke={isActive ? '#38BDF8' : '#475569'} strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : kind === 'combo' ? (
        <>
          {/* Horizontal Freezer / Fridge Split Seam */}
          <line
            x1={iso(-wu, wv + 0.2, height * 0.66)[0]} y1={iso(-wu, wv + 0.2, height * 0.66)[1]}
            x2={iso(wu, wv + 0.2, height * 0.66)[0]} y2={iso(wu, wv + 0.2, height * 0.66)[1]}
            stroke="#334155" strokeWidth="1.3"
          />
          {/* 3D Brushed Steel Handles */}
          <IsoBox u0={-wu + 2} u1={-wu + 3.3} v0={wv} v1={wv + 1.3} z0={height * 0.69} z1={height - 3.5} topFill="#F8FAFC" leftFill="#CBD5E1" rightFill="#64748B" />
          <IsoBox u0={-wu + 2} u1={-wu + 3.3} v0={wv} v1={wv + 1.3} z0={14} z1={height * 0.62} topFill="#F8FAFC" leftFill="#CBD5E1" rightFill="#64748B" />
          {/* Digital Display Strip */}
          <polygon
            points={pts([[-3, wv + 0.2, height * 0.66 + 4], [4, wv + 0.2, height * 0.66 + 4], [4, wv + 0.2, height * 0.66 + 8], [-3, wv + 0.2, height * 0.66 + 8]])}
            fill="#0F172A"
          />
          <circle cx={iso(0.5, wv + 0.3, height * 0.66 + 6)[0]} cy={iso(0.5, wv + 0.3, height * 0.66 + 6)[1]} r="1.2" fill={isActive ? '#38BDF8' : '#64748B'} />
        </>
      ) : (
        <>
          {/* Single Door / Mini Bar Handle */}
          <IsoBox u0={-wu + 2} u1={-wu + 3.2} v0={wv} v1={wv + 1.2} z0={height * 0.36} z1={height - 4} topFill="#F8FAFC" leftFill="#CBD5E1" rightFill="#64748B" />
          <circle cx={iso(wu - 3, wv + 0.2, height - 4)[0]} cy={iso(wu - 3, wv + 0.2, height - 4)[1]} r="1.1" fill={isActive ? '#10B981' : '#64748B'} />
        </>
      )}

      <ApplianceBadge
        quantity={quantity}
        power_w={power_w}
        isActive={isActive}
        isSelected={isSelected}
        isHovered={isHovered}
        offLabel={offLabel}
        x={0}
        y={-(height + 16)}
      />
    </g>
  );
}

// ============================================================================
// 3. Isometric Television (Ultra-Thin Display, Bezel Depth, Stand & Soundbar)
// ============================================================================
type TvVariantKind = '32' | '43' | '55' | 'legacy';

function detectTvVariant(variantName?: string, power_w?: number): TvVariantKind {
  const v = (variantName || '').toLowerCase();
  if (v.includes('قدیمی') || v.includes('lcd') || v.includes('legacy')) return 'legacy';
  if (v.includes('55') || v.includes('۵۵') || v.includes('4k')) return '55';
  if (v.includes('32') || v.includes('۳۲')) return '32';
  if (power_w && power_w >= 130) return 'legacy';
  if (power_w && power_w >= 100) return '55';
  if (power_w && power_w <= 55) return '32';
  return '43';
}

export function IsometricTV({
  name,
  variantName,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  const tvKind = detectTvVariant(variantName, power_w);
  const screenHalfW = tvKind === '55' ? 23 : tvKind === '32' ? 15.5 : 19;
  const screenTopZ = tvKind === '55' ? 44 : tvKind === '32' ? 35 : 39;
  const panelDepth = tvKind === 'legacy' ? 3.8 : 1.6;

  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={26} wv={10} castU={6} castV={4} />

      {/* Brushed-Steel Console Legs */}
      <IsoBox u0={-22} u1={-20} v0={6} v1={8} z0={0} z1={3} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
      <IsoBox u0={20} u1={22} v0={6} v1={8} z0={0} z1={3} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
      <IsoBox u0={-22} u1={-20} v0={-8} v1={-6} z0={0} z1={3} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />

      {/* Walnut Media Console */}
      <IsoBox
        u0={-24} u1={24} v0={-9} v1={9} z0={3} z1={14}
        topFill="url(#iso-wood-top)"
        leftFill="url(#iso-wood-front)"
        rightFill="url(#iso-wood-side)"
        bevelHighlight="#E5C097"
      />
      {/* Recessed Open Media Shelf + Drawer Seam */}
      <polygon points={pts([[-10, 9.1, 8], [10, 9.1, 8], [10, 9.1, 12], [-10, 9.1, 12]])} fill="#1E293B" />
      <line x1={iso(-11, 9.1, 4.5)[0]} y1={iso(-11, 9.1, 4.5)[1]} x2={iso(-11, 9.1, 12.5)[0]} y2={iso(-11, 9.1, 12.5)[1]} stroke="#452712" strokeWidth="0.7" />
      <line x1={iso(11, 9.1, 4.5)[0]} y1={iso(11, 9.1, 4.5)[1]} x2={iso(11, 9.1, 12.5)[0]} y2={iso(11, 9.1, 12.5)[1]} stroke="#452712" strokeWidth="0.7" />

      {/* Brushed-Aluminum TV Pedestal Base & Neck */}
      <IsoBox u0={-7} u1={7} v0={-3} v1={3} z0={14} z1={15.3} topFill="#CBD5E1" leftFill="#94A3B8" rightFill="#64748B" />
      <IsoBox u0={-1.8} u1={1.8} v0={-2.5} v1={0} z0={15.3} z1={20} topFill="#64748B" leftFill="#475569" rightFill="#334155" />

      {/* Ultra-Thin TV Chassis & Anodized Bezel */}
      <IsoBox
        u0={-screenHalfW} u1={screenHalfW} v0={-panelDepth} v1={0.8} z0={19} z1={screenTopZ}
        topFill="#475569"
        leftFill="#1E293B"
        rightFill="#0F172A"
        bevelHighlight="#94A3B8"
      />

      {/* Deep Glass Screen */}
      <polygon
        points={pts([
          [-screenHalfW + 1.1, 0.9, screenTopZ - 1.1],
          [screenHalfW - 1.1, 0.9, screenTopZ - 1.1],
          [screenHalfW - 1.1, 0.9, 20.6],
          [-screenHalfW + 1.1, 0.9, 20.6],
        ])}
        fill="url(#tv-screen-grad)"
      />

      {/* Active Screen Illumination & Glass Specular Reflection */}
      {isActive && (
        <polygon
          points={pts([
            [-screenHalfW + 1.5, 1.0, screenTopZ - 1.5],
            [screenHalfW - 1.5, 1.0, screenTopZ - 1.5],
            [screenHalfW - 1.5, 1.0, 21.0],
            [-screenHalfW + 1.5, 1.0, 21.0],
          ])}
          fill="url(#tv-screen-glow)"
        />
      )}
      <polygon
        points={pts([
          [-screenHalfW + 1.4, 1.05, screenTopZ - 1.4],
          [-2, 1.05, screenTopZ - 1.4],
          [-10, 1.05, 21.2],
          [-screenHalfW + 1.4, 1.05, 21.2],
        ])}
        fill="#FFFFFF"
        fillOpacity="0.11"
      />

      {/* Sleek Soundbar on Console */}
      <IsoBox u0={-13} u1={13} v0={3.2} v1={6.2} z0={14} z1={16.5} topFill="#334155" leftFill="#1E293B" rightFill="#0F172A" />
      <circle cx={iso(0, 6.3, 15.2)[0]} cy={iso(0, 6.3, 15.2)[1]} r="0.9" fill={isActive ? '#10B981' : '#64748B'} />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-(screenTopZ + 14)} />
    </g>
  );
}

// ============================================================================
// 4. Isometric Air Conditioner (Wall-Mounted Indoor Split Unit)
// ============================================================================
export function IsometricAirConditioner({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      {/* Wall Mounting Shadow */}
      <polygon points={pts([[-20, -6, 30], [22, -6, 30], [22, -6, 44], [-20, -6, 44]])} fill="#0F172A" fillOpacity="0.14" />

      {/* Wall Bracket */}
      <IsoBox u0={-18} u1={18} v0={-6} v1={-4.5} z0={33} z1={45} topFill="#94A3B8" leftFill="#64748B" rightFill="#475569" />

      {/* Split Indoor Unit Main Casing (Satin White) */}
      <IsoBox
        u0={-20} u1={20} v0={-4.5} v1={5.5} z0={32} z1={46}
        topFill="#FFFFFF"
        leftFill="url(#iso-white-front)"
        rightFill="url(#iso-white-side)"
        bevelHighlight="#FFFFFF"
      />
      {/* Front Intake Panel Separation Seam */}
      <line x1={iso(-19, 5.6, 41.5)[0]} y1={iso(-19, 5.6, 41.5)[1]} x2={iso(19, 5.6, 41.5)[0]} y2={iso(19, 5.6, 41.5)[1]} stroke="#CBD5E1" strokeWidth="0.9" />

      {/* Recessed Lower Air Outlet & Adjustable Louvers */}
      <polygon points={pts([[-17.5, 5.55, 32.6], [17.5, 5.55, 32.6], [17.5, 5.55, 35.8], [-17.5, 5.55, 35.8]])} fill="#1E293B" />
      <line x1={iso(-16.5, 5.7, 34.2)[0]} y1={iso(-16.5, 5.7, 34.2)[1]} x2={iso(16.5, 5.7, 34.2)[0]} y2={iso(16.5, 5.7, 34.2)[1]} stroke="#E2E8F0" strokeWidth="1.2" />

      {/* Digital Display & Status LED */}
      <polygon points={pts([[10, 5.6, 38], [15, 5.6, 38], [15, 5.6, 40.5], [10, 5.6, 40.5]])} fill="#0F172A" />
      <circle cx={iso(12.5, 5.7, 39.2)[0]} cy={iso(12.5, 5.7, 39.2)[1]} r="1.1" fill={isActive ? '#38BDF8' : '#64748B'} />

      {/* Subtle Laminar Cool Airflow */}
      {isActive && (
        <g data-testid="ac-breeze-waves" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.45" fill="none">
          <path d={`M ${isoPt(-8, 6.5, 32)} Q ${isoPt(-8, 12, 24)} ${isoPt(-8, 16, 17)}`} />
          <path d={`M ${isoPt(0, 6.5, 32)} Q ${isoPt(0, 12, 24)} ${isoPt(0, 16, 17)}`} />
          <path d={`M ${isoPt(8, 6.5, 32)} Q ${isoPt(8, 12, 24)} ${isoPt(8, 16, 17)}`} />
        </g>
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-58} />
    </g>
  );
}

// ============================================================================
// 5. Isometric Evaporative Cooler
// ============================================================================
export function IsometricCooler({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={17} wv={17} castU={6} castV={4} />

      {/* Steel Support Legs */}
      <IsoBox u0={-16} u1={-13} v0={13} v1={16} z0={0} z1={4} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
      <IsoBox u0={13} u1={16} v0={13} v1={16} z0={0} z1={4} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
      <IsoBox u0={13} u1={16} v0={-16} v1={-13} z0={0} z1={4} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />

      {/* Enamel Cabinet */}
      <IsoBox
        u0={-16} u1={16} v0={-16} v1={16} z0={4} z1={34}
        topFill="#F8FAFC" leftFill="url(#iso-white-front)" rightFill="url(#iso-white-side)"
        bevelHighlight="#FFFFFF"
      />
      {/* Top Water-Cap Lid */}
      <IsoBox u0={-16.8} u1={16.8} v0={-16.8} v1={16.8} z0={34} z1={36.8} topFill="#E2E8F0" leftFill="#CBD5E1" rightFill="#94A3B8" />

      {/* Recessed Air Duct Outlet (Front-Left) */}
      <IsoBox u0={-10} u1={10} v0={15.8} v1={18} z0={12} z1={28} topFill="#94A3B8" leftFill="#334155" rightFill="#1E293B" />
      {[15, 19, 23].map((z) => (
        <line key={z} x1={iso(-8.5, 18.1, z)[0]} y1={iso(-8.5, 18.1, z)[1]} x2={iso(8.5, 18.1, z)[0]} y2={iso(8.5, 18.1, z)[1]} stroke="#CBD5E1" strokeWidth="1" />
      ))}

      {/* Louvered Wet-Pad Panel (Front-Right) */}
      <polygon points={pts([[16.1, -12, 8], [16.1, 12, 8], [16.1, 12, 30], [16.1, -12, 30]])} fill="#475569" />
      {[11, 14, 17, 20, 23, 26].map((z) => (
        <line key={z} x1={iso(16.2, -10.5, z)[0]} y1={iso(16.2, -10.5, z)[1]} x2={iso(16.2, 10.5, z)[0]} y2={iso(16.2, 10.5, z)[1]} stroke="#94A3B8" strokeWidth="0.9" />
      ))}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-50} />
    </g>
  );
}

// ============================================================================
// 6. Isometric Computer Workstation / Laptop / Modem
// ============================================================================
type ComputerVariantKind = 'desktop' | 'laptop' | 'modem';

function detectComputerVariant(variantName?: string, name?: string, power_w?: number): ComputerVariantKind {
  const pool = `${variantName || ''} ${name || ''}`.toLowerCase();
  if (pool.includes('مودم') || pool.includes('modem') || pool.includes('router') || (power_w && power_w <= 25)) return 'modem';
  if (pool.includes('لپ‌تاپ') || pool.includes('لپ تاپ') || pool.includes('laptop')) return 'laptop';
  return 'desktop';
}

export function IsometricComputer({
  name,
  variantName,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  const kind = detectComputerVariant(variantName, name, power_w);

  if (kind === 'modem') {
    return (
      <g
        onClick={onClick}
        onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
        className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
        role="button"
        tabIndex={0}
        aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
      >
        <ContactShadow wu={11} wv={7} castU={4} castV={3} />
        <IsoBox u0={-10} u1={10} v0={-6} v1={6} z0={0} z1={4.5} topFill="#334155" leftFill="#1E293B" rightFill="#0F172A" bevelHighlight="#64748B" />
        {/* Dual Antennas */}
        <line x1={iso(-7, -5, 4.5)[0]} y1={iso(-7, -5, 4.5)[1]} x2={iso(-8, -5, 19)[0]} y2={iso(-8, -5, 19)[1]} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        <line x1={iso(7, -5, 4.5)[0]} y1={iso(7, -5, 4.5)[1]} x2={iso(8, -5, 19)[0]} y2={iso(8, -5, 19)[1]} stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        {/* Status LEDs */}
        {[-4, -1, 2, 5].map((u) => (
          <circle key={u} cx={iso(u, 6.1, 2.2)[0]} cy={iso(u, 6.1, 2.2)[1]} r="0.9" fill={isActive ? '#10B981' : '#64748B'} />
        ))}
        <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-32} />
      </g>
    );
  }

  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={22} wv={12} castU={6} castV={4} />

      {/* Slender Steel Desk Legs */}
      <IsoBox u0={-20} u1={-18.5} v0={9} v1={10.5} z0={0} z1={18} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
      <IsoBox u0={18.5} u1={20} v0={9} v1={10.5} z0={0} z1={18} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
      <IsoBox u0={18.5} u1={20} v0={-10.5} v1={-9} z0={0} z1={18} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />

      {/* Oak Tabletop */}
      <IsoBox
        u0={-21} u1={21} v0={-11} v1={11} z0={18} z1={20.2}
        topFill="url(#iso-wood-top)" leftFill="url(#iso-wood-front)" rightFill="url(#iso-wood-side)"
        bevelHighlight="#E5C097"
      />

      {kind === 'laptop' ? (
        <>
          <IsoBox u0={-8} u1={8} v0={-2} v1={7} z0={20.2} z1={21.4} topFill="#CBD5E1" leftFill="#94A3B8" rightFill="#64748B" />
          <IsoBox u0={-8} u1={8} v0={-3} v1={-1.6} z0={21.4} z1={33} topFill="#475569" leftFill="#1E293B" rightFill="#0F172A" />
          <polygon points={pts([[-7.2, -1.5, 32.2], [7.2, -1.5, 32.2], [7.2, -1.5, 22.2], [-7.2, -1.5, 22.2]])} fill="url(#pc-screen-grad)" />
        </>
      ) : (
        <>
          {/* Under-desk PC Tower */}
          <IsoBox u0={11} u1={18} v0={-8} v1={8} z0={0} z1={16} topFill="#334155" leftFill="#1E293B" rightFill="#0F172A" />
          <circle cx={iso(14.5, 8.1, 13)[0]} cy={iso(14.5, 8.1, 13)[1]} r="1.1" fill={isActive ? '#10B981' : '#64748B'} />
          {/* Brushed-Aluminum Monitor Stand */}
          <IsoBox u0={-5} u1={5} v0={-5} v1={-1} z0={20.2} z1={21.2} topFill="#CBD5E1" leftFill="#94A3B8" rightFill="#64748B" />
          <IsoBox u0={-1.5} u1={1.5} v0={-5.5} v1={-3.5} z0={21.2} z1={26} topFill="#94A3B8" leftFill="#64748B" rightFill="#475569" />
          {/* Ultrawide Display */}
          <IsoBox u0={-14} u1={14} v0={-5} v1={-3} z0={25} z1={42} topFill="#475569" leftFill="#1E293B" rightFill="#0F172A" bevelHighlight="#94A3B8" />
          <polygon points={pts([[-13, -2.9, 41], [13, -2.9, 41], [13, -2.9, 26.2], [-13, -2.9, 26.2]])} fill="url(#pc-screen-grad)" />
          {/* Keyboard & Mouse */}
          <IsoBox u0={-8} u1={5} v0={1} v1={5.5} z0={20.2} z1={21.1} topFill="#334155" leftFill="#1E293B" rightFill="#0F172A" />
          <IsoBox u0={7.5} u1={10.5} v0={2} v1={5} z0={20.2} z1={21.2} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />
        </>
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-54} />
    </g>
  );
}

// ============================================================================
// 7. Isometric Electric Kettle & Tea Maker
// ============================================================================
export function IsometricKettle({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ellipse cx="2" cy="2" rx="12" ry="6.5" fill="#0F172A" fillOpacity="0.18" />
      {/* 360 Power Base */}
      <ellipse cx="0" cy="0" rx="10" ry="5.5" fill="#1E293B" />
      <ellipse cx="0" cy="-2" rx="10" ry="5.5" fill="#334155" stroke="#475569" strokeWidth="0.6" />
      {/* Brushed Stainless Body */}
      <path
        d="M -9,-2 L -7,-22 C -7,-25 7,-25 7,-22 L 9,-2 C 9,2 -9,2 -9,-2 Z"
        fill="url(#kettle-steel-grad)"
        stroke="#64748B"
        strokeWidth="0.6"
      />
      <ellipse cx="0" cy="-22" rx="7" ry="3.5" fill="#1E293B" stroke="#475569" strokeWidth="0.6" />
      {/* Ergonomic Matte Handle */}
      <path d="M 7.5,-20 C 14,-20 14,-6 8.5,-5" fill="none" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
      {/* Pouring Spout */}
      <path d="M -7,-19 L -12,-22 L -7.5,-15 Z" fill="#94A3B8" stroke="#64748B" strokeWidth="0.5" />
      {/* Power LED */}
      <circle cx="0" cy="-3.5" r="1.5" fill={isActive ? '#F59E0B' : '#64748B'} />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-40} />
    </g>
  );
}

// ============================================================================
// 8. Isometric Microwave Oven
// ============================================================================
export function IsometricMicrowave({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={15} wv={10} castU={5} castV={3} />
      {/* Rubberized Feet */}
      <IsoBox u0={-13} u1={-11} v0={7} v1={9} z0={0} z1={1.5} topFill="#1E293B" leftFill="#0F172A" rightFill="#0F172A" />
      <IsoBox u0={11} u1={13} v0={7} v1={9} z0={0} z1={1.5} topFill="#1E293B" leftFill="#0F172A" rightFill="#0F172A" />

      {/* Brushed Steel Housing */}
      <IsoBox
        u0={-14} u1={14} v0={-9} v1={9} z0={1.5} z1={19}
        topFill="#F1F5F9" leftFill="url(#iso-steel-front)" rightFill="url(#iso-steel-side)"
        bevelHighlight="#FFFFFF"
      />
      {/* Recessed Dark Glass Window */}
      <polygon points={pts([[-12, 9.1, 4], [4, 9.1, 4], [4, 9.1, 16.5], [-12, 9.1, 16.5]])} fill={isActive ? '#334155' : '#0F172A'} stroke="#475569" strokeWidth="0.7" />
      {isActive && (
        <polygon points={pts([[-10.5, 9.2, 5.5], [2.5, 9.2, 5.5], [2.5, 9.2, 15], [-10.5, 9.2, 15]])} fill="#FDE047" fillOpacity="0.22" />
      )}
      {/* Door Handle & Control Keypad */}
      <IsoBox u0={4.8} u1={5.8} v0={9} v1={10} z0={4.5} z1={16} topFill="#E2E8F0" leftFill="#CBD5E1" rightFill="#64748B" />
      <polygon points={pts([[7, 9.1, 4], [12.5, 9.1, 4], [12.5, 9.1, 16.5], [7, 9.1, 16.5]])} fill="#1E293B" />
      <circle cx={iso(9.8, 9.2, 14)[0]} cy={iso(9.8, 9.2, 14)[1]} r="1" fill={isActive ? '#10B981' : '#64748B'} />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-34} />
    </g>
  );
}

// ============================================================================
// 9. Isometric Domestic Water Pump (with Cooling Fins & Pressure Gauge)
// ============================================================================
export function IsometricWaterPump({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={17} wv={10} castU={5} castV={3} />
      {/* Bolted Steel Skid */}
      <IsoBox u0={-16} u1={16} v0={-9} v1={9} z0={0} z1={3.5} topFill="#475569" leftFill="#334155" rightFill="#1E293B" bevelHighlight="#94A3B8" />
      {/* Finned Motor Housing */}
      <IsoBox u0={-12} u1={5} v0={-6.5} v1={6.5} z0={3.5} z1={18} topFill="#10B981" leftFill="#059669" rightFill="#047857" bevelHighlight="#34D399" />
      {/* Cooling Fin Ribs */}
      {[-9, -6, -3, 0, 3].map((u) => (
        <line key={u} x1={iso(u, 6.6, 5)[0]} y1={iso(u, 6.6, 5)[1]} x2={iso(u, 6.6, 16.5)[0]} y2={iso(u, 6.6, 16.5)[1]} stroke="#064E3B" strokeWidth="0.9" />
      ))}
      {/* Cast-Iron Volute Pump Head */}
      <IsoBox u0={5} u1={13} v0={-5.5} v1={5.5} z0={4.5} z1={17} topFill="#94A3B8" leftFill="#64748B" rightFill="#475569" />
      {/* Pressure Gauge */}
      <line x1={iso(9, 0, 17)[0]} y1={iso(9, 0, 17)[1]} x2={iso(9, 0, 22)[0]} y2={iso(9, 0, 22)[1]} stroke="#64748B" strokeWidth="2" />
      <circle cx={iso(9, 0, 24)[0]} cy={iso(9, 0, 24)[1]} r="4.5" fill="#F8FAFC" stroke="#334155" strokeWidth="1.2" />
      <line x1={iso(9, 0, 24)[0]} y1={iso(9, 0, 24)[1]} x2={iso(9, 0, 24)[0] + 2} y2={iso(9, 0, 24)[1] - 2} stroke="#EF4444" strokeWidth="1" />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-40} />
    </g>
  );
}

// ============================================================================
// 10. Isometric Washing Machine (Recessed Multi-Layer Porthole & Drum)
// ============================================================================
export function IsometricWashingMachine({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={13.5} wv={13.5} castU={6} castV={4} />

      {/* Dark Graphite Plinth Base */}
      <IsoBox u0={-12.5} u1={12.5} v0={-12.5} v1={12.5} z0={0} z1={2} topFill="#1E293B" leftFill="#1E293B" rightFill="#0F172A" />

      {/* Satin White Enamel Body */}
      <IsoBox
        u0={-13} u1={13} v0={-13} v1={13} z0={2} z1={30}
        topFill="#FFFFFF" leftFill="url(#iso-white-front)" rightFill="url(#iso-white-side)"
        bevelHighlight="#FFFFFF"
      />

      {/* Top Control Console */}
      <line x1={iso(-12.5, 13.1, 24.5)[0]} y1={iso(-12.5, 13.1, 24.5)[1]} x2={iso(12.5, 13.1, 24.5)[0]} y2={iso(12.5, 13.1, 24.5)[1]} stroke="#CBD5E1" strokeWidth="0.9" />
      {/* Detergent Drawer */}
      <polygon points={pts([[-11.2, 13.1, 25.4], [-3.2, 13.1, 25.4], [-3.2, 13.1, 28.8], [-11.2, 13.1, 28.8]])} fill="#F1F5F9" stroke="#94A3B8" strokeWidth="0.6" />
      {/* Tactile Rotary Program Dial */}
      <polygon points={IsometricEllipsePoints(1.2, 13.15, 27.1, 1.8, 1.8, 'left', 14)} fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
      {/* Digital Status Strip */}
      <polygon points={pts([[5, 13.1, 25.8], [10.8, 13.1, 25.8], [10.8, 13.1, 28.4], [5, 13.1, 28.4]])} fill="#0F172A" />
      <circle cx={iso(7.9, 13.2, 27.1)[0]} cy={iso(7.9, 13.2, 27.1)[1]} r="1" fill={isActive ? '#10B981' : '#64748B'} />

      {/* True Isometric Recessed Circular Porthole Door (mapped onto v = 13.1 plane) */}
      {/* 1. Outer Chrome/Graphite Rim */}
      <polygon points={IsometricEllipsePoints(0, 13.15, 13.2, 8.6, 8.6, 'left', 24)} fill="#64748B" stroke="#334155" strokeWidth="0.7" />
      {/* 2. Dark Rubber Gasket Ring */}
      <polygon points={IsometricEllipsePoints(0, 13.2, 13.2, 7.2, 7.2, 'left', 24)} fill="#1E293B" />
      {/* 3. Recessed Drum Glass Cavity */}
      <polygon points={IsometricEllipsePoints(0, 13.25, 13.2, 5.9, 5.9, 'left', 24)} fill="url(#iso-drum-glass)" />
      {/* 4. Internal Stainless Drum Baffle */}
      <line x1={iso(-3.5, 13.3, 12.2)[0]} y1={iso(-3.5, 13.3, 12.2)[1]} x2={iso(3.5, 13.3, 14.2)[0]} y2={iso(3.5, 13.3, 14.2)[1]} stroke="#94A3B8" strokeWidth="1.3" strokeOpacity="0.45" />
      {/* 5. Curved Glass Specular Reflection */}
      <polygon points={IsometricEllipsePoints(-1.8, 13.32, 15.2, 2.5, 1.5, 'left', 14)} fill="#FFFFFF" fillOpacity="0.22" />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-44} />
    </g>
  );
}

// ============================================================================
// 11. Isometric Pedestal Fan (True Isometric Elliptical Cage & Motor Housing)
// ============================================================================
export function IsometricFan({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ellipse cx="2" cy="2" rx="12" ry="6.5" fill="#0F172A" fillOpacity="0.2" />
      {/* Weighted Pedestal Base */}
      <ellipse cx="0" cy="0.5" rx="10" ry="5.5" fill="#334155" />
      <ellipse cx="0" cy="-1.2" rx="10" ry="5.5" fill="#64748B" stroke="#475569" strokeWidth="0.6" />
      {/* Telescopic Stand */}
      <line x1="0" y1="-1" x2="0" y2="-32" stroke="#475569" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="-0.7" y1="-2" x2="-0.7" y2="-31" stroke="#CBD5E1" strokeWidth="0.7" strokeLinecap="round" />

      {/* Rear Cylindrical Motor Housing */}
      <IsoBox u0={-3} u1={3} v0={-6} v1={0} z0={29} z1={35} topFill="#475569" leftFill="#334155" rightFill="#1E293B" />

      {/* Isometric Elliptical Safety Cage (on left plane v = 2) */}
      <polygon points={IsometricEllipsePoints(0, 2, 33, 12.5, 12.5, 'left', 24)} fill="#F8FAFC" fillOpacity="0.16" stroke="#64748B" strokeWidth="1.2" />
      <polygon points={IsometricEllipsePoints(0, 2.2, 33, 8.5, 8.5, 'left', 20)} fill="none" stroke="#94A3B8" strokeWidth="0.6" />

      {/* 3 Isometric Fan Blades */}
      {[0, 120, 240].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const bu = Math.cos(rad) * 9.5;
        const bz = 33 + Math.sin(rad) * 9.5;
        return (
          <line
            key={deg}
            x1={iso(0, 2.3, 33)[0]} y1={iso(0, 2.3, 33)[1]}
            x2={iso(bu, 2.3, bz)[0]} y2={iso(bu, 2.3, bz)[1]}
            stroke={isActive ? '#38BDF8' : '#94A3B8'}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeOpacity="0.82"
          />
        );
      })}
      {/* Chrome Hub Cap */}
      <polygon points={IsometricEllipsePoints(0, 2.5, 33, 2.8, 2.8, 'left', 14)} fill="#1E293B" stroke="#CBD5E1" strokeWidth="0.7" />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-56} />
    </g>
  );
}

// ============================================================================
// 12. Isometric Generic Smart Appliance
// ============================================================================
export function IsometricGeneric({
  name,
  quantity,
  power_w,
  isHovered,
  isSelected,
  isActive = true,
  onClick,
  offLabel,
  inactiveLabel,
  qtyUnit,
}: InternalSvgProps) {
  return (
    <g
      onClick={onClick}
      onKeyDown={(e) => handleSvgKeyDown(e, onClick)}
      className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ContactShadow wu={14} wv={11} castU={5} castV={3} />
      <IsoBox
        u0={-13} u1={13} v0={-10} v1={10} z0={0} z1={23}
        topFill="#F8FAFC" leftFill="url(#iso-steel-front)" rightFill="url(#iso-steel-side)"
        bevelHighlight="#FFFFFF"
      />
      <polygon points={pts([[-8, 10.1, 9], [8, 10.1, 9], [8, 10.1, 18], [-8, 10.1, 18]])} fill="#1E293B" stroke="#475569" strokeWidth="0.6" />
      <circle cx={iso(0, 10.2, 13.5)[0]} cy={iso(0, 10.2, 13.5)[1]} r="2.2" fill={isActive ? '#10B981' : '#64748B'} />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} isSelected={isSelected} isHovered={isHovered} offLabel={offLabel} x={0} y={-38} />
    </g>
  );
}

// ============================================================================
// Unified Appliance Dispatcher
// ============================================================================
export function IsometricAppliance(props: ApplianceSvgProps) {
  const { t } = useLocale();
  const internalProps: InternalSvgProps = {
    ...props,
    offLabel: t('calculator.off_badge'),
    inactiveLabel: t('calculator.inactive_badge'),
    qtyUnit: t('calculator.tooltip_qty_unit'),
  };

  let content: React.ReactNode;
  switch (props.icon) {
    case 'lighting':
      content = <IsometricLamp {...internalProps} />;
      break;
    case 'refrigerator':
      content = <IsometricRefrigerator {...internalProps} />;
      break;
    case 'tv':
      content = <IsometricTV {...internalProps} />;
      break;
    case 'ac':
      content = <IsometricAirConditioner {...internalProps} />;
      break;
    case 'cooler':
      content = <IsometricCooler {...internalProps} />;
      break;
    case 'computer':
      content = <IsometricComputer {...internalProps} />;
      break;
    case 'kettle':
      content = <IsometricKettle {...internalProps} />;
      break;
    case 'microwave':
      content = <IsometricMicrowave {...internalProps} />;
      break;
    case 'pump':
      content = <IsometricWaterPump {...internalProps} />;
      break;
    case 'washing_machine':
      content = <IsometricWashingMachine {...internalProps} />;
      break;
    case 'fan':
      content = <IsometricFan {...internalProps} />;
      break;
    default:
      content = <IsometricGeneric {...internalProps} />;
  }

  return (
    <g
      data-appliance-icon={props.icon}
      data-appliance-active={props.isActive !== false ? 'true' : 'false'}
      style={{
        opacity: props.isActive === false ? 0.5 : 1,
        filter: props.isActive === false ? 'grayscale(0.7)' : undefined,
        transition: 'opacity 250ms ease, filter 250ms ease',
      }}
    >
      {content}
    </g>
  );
}
