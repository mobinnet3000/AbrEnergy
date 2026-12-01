'use client';

import React from 'react';
import { useLocale } from '@/i18n';
import type { ApplianceIconKey } from '../types';

interface ApplianceSvgProps {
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

function handleSvgKeyDown(e: React.KeyboardEvent<SVGGElement>, onClick?: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onClick?.();
  }
}

// Badge indicating quantity, power, and active state
function ApplianceBadge({
  quantity,
  power_w,
  isActive = true,
  offLabel,
  x = 0,
  y = -35,
}: {
  quantity: number;
  power_w: number;
  isActive?: boolean;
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

  const pillWidth = Math.max(64, Math.min(112, label.length * 7.2 + 16));

  return (
    <g transform={`translate(${x}, ${y})`} className="pointer-events-none select-none transition-transform duration-300">
      {/* Pill shadow & body */}
      <rect
        x={-pillWidth / 2}
        y="-14"
        width={pillWidth}
        height="22"
        rx="11"
        fill={isActive ? '#064E3B' : '#334155'}
        fillOpacity="0.92"
        stroke={isActive ? '#10B981' : '#64748B'}
        strokeWidth="1.5"
        className="filter drop-shadow-md"
      />
      <text
        x="0"
        y="1"
        fill="#FFFFFF"
        fontSize="10"
        fontWeight="bold"
        fontFamily="monospace"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {label}
      </text>
    </g>
  );
}

interface InternalSvgProps extends ApplianceSvgProps {
  offLabel: string;
  inactiveLabel: string;
  qtyUnit: string;
}

function buildAriaLabel(name: string, quantity: number, power_w: number, isActive: boolean, qtyUnit: string, inactiveLabel: string): string {
  const base = `${name}: ${quantity} ${qtyUnit}, ${power_w}W`;
  return isActive ? base : `${base} (${inactiveLabel})`;
}

// 1. Isometric Lamp / Lighting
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      {/* Light glow on the floor (only when active) */}
      {isActive && (
        <ellipse
          cx="0"
          cy="55"
          rx="42"
          ry="22"
          fill="url(#lamp-radial-glow)"
          fillOpacity={isHovered || isSelected ? 0.8 : 0.55}
        />
      )}

      {/* Ceiling Cord */}
      <line x1="0" y1="-50" x2="0" y2="-15" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />

      {/* Lampshade Top Ring */}
      <ellipse cx="0" cy="-15" rx="14" ry="7" fill="#047857" stroke="#059669" strokeWidth="1.5" />

      {/* Lampshade Cone */}
      <path
        d="M -14,-15 L -26,10 C -15,16 15,16 26,10 L 14,-15 Z"
        fill="url(#lamp-metal-grad)"
        stroke="#10B981"
        strokeWidth="1.5"
      />

      {/* Bulb Core */}
      <circle cx="0" cy="12" r="7" fill={isActive ? '#FDE047' : '#64748B'} className={isActive ? 'animate-pulse' : ''} />
      {isActive && <circle cx="0" cy="12" r="14" fill="#FEF08A" fillOpacity="0.4" />}

      {/* Multiple fixtures indicator if quantity > 1 (bounded smart clustering) */}
      {quantity > 1 && (
        <g transform="translate(24, -8) scale(0.65)" opacity="0.8">
          {isActive && <ellipse cx="0" cy="55" rx="30" ry="15" fill="url(#lamp-radial-glow)" fillOpacity="0.3" />}
          <path d="M -12,-15 L -22,10 C -12,15 12,15 22,10 L 12,-15 Z" fill="#059669" />
          <circle cx="0" cy="12" r="5" fill={isActive ? '#FDE047' : '#64748B'} />
        </g>
      )}
      {quantity >= 6 && (
        <g transform="translate(-24, -6) scale(0.55)" opacity="0.7">
          {isActive && <ellipse cx="0" cy="55" rx="28" ry="14" fill="url(#lamp-radial-glow)" fillOpacity="0.25" />}
          <path d="M -12,-15 L -22,10 C -12,15 12,15 22,10 L 12,-15 Z" fill="#059669" />
          <circle cx="0" cy="12" r="5" fill={isActive ? '#FDE047' : '#64748B'} />
        </g>
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-38} />
    </g>
  );
}

// 2. Isometric Refrigerator & Freezer
export function IsometricRefrigerator({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      {/* Floor Shadow */}
      <polygon points="0,52 35,32 0,12 -35,32" fill="#0F172A" fillOpacity="0.4" />

      {/* Main Fridge Body */}
      <polygon points="0,-45 28,-61 0,-77 -28,-61" fill="#475569" stroke="#64748B" strokeWidth="1.2" />
      <polygon points="-28,-61 0,-45 0,25 -28,9" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
      <polygon points="0,-45 28,-61 28,9 0,25" fill="url(#fridge-front-grad)" stroke="#38BDF8" strokeWidth="1.2" />

      {/* Door Division Line */}
      <line x1="0" y1="-20" x2="28" y2="-36" stroke="#0F172A" strokeWidth="2" />

      {/* Door Handles */}
      <line x1="4" y1="-40" x2="4" y2="-25" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="4" y1="-14" x2="4" y2="10" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />

      {/* Digital Temp Display Screen */}
      <polygon points="12,-48 22,-54 22,-48 12,-42" fill="#0369A1" />
      <circle cx="17" cy="-49" r="1.5" fill={isActive ? '#38BDF8' : '#64748B'} />

      {/* Ventilation Grille Base */}
      <line x1="3" y1="20" x2="25" y2="7" stroke="#1E293B" strokeWidth="1.5" />
      <line x1="3" y1="23" x2="25" y2="10" stroke="#1E293B" strokeWidth="1.5" />

      {/* Secondary appliance visual if qty > 1 */}
      {quantity > 1 && (
        <g transform="translate(-25, -12) scale(0.7)" opacity="0.75">
          <polygon points="0,-45 28,-61 0,-77 -28,-61" fill="#475569" />
          <polygon points="-28,-61 0,-45 0,25 -28,9" fill="#1E293B" />
          <polygon points="0,-45 28,-61 28,9 0,25" fill="#334155" />
        </g>
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-86} />
    </g>
  );
}

// 3. Isometric Television & Audio
export function IsometricTV({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      {/* Base Console Stand */}
      <polygon points="0,32 30,15 0,-2 -30,15" fill="#1E293B" stroke="#334155" strokeWidth="1" />
      <polygon points="-30,15 0,32 0,38 -30,21" fill="#0F172A" />
      <polygon points="0,32 30,15 30,21 0,38" fill="#1E293B" />

      {/* Soundbar on Console */}
      <polygon points="-16,15 16,-3 16,1 -16,19" fill="#047857" stroke="#10B981" strokeWidth="1" />

      {/* TV Screen Stand Pole */}
      <rect x="-3" y="-5" width="6" height="15" fill="#64748B" />

      {/* Screen Frame */}
      <polygon points="-38,0 32,-40 32,-90 -38,-50" fill="#0F172A" stroke="#475569" strokeWidth="2" />

      {/* Display Glass */}
      <polygon
        points="-35,-2 29,-39 29,-87 -35,-48"
        fill={isActive ? 'url(#tv-screen-grad)' : '#1E293B'}
        stroke={isActive ? '#38BDF8' : '#475569'}
        strokeWidth="1"
      />

      {isActive && (
        <>
          <line x1="-20" y1="-25" x2="15" y2="-45" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.8" />
          <circle cx="-5" cy="-45" r="8" fill="#10B981" fillOpacity="0.7" />
        </>
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-98} />
    </g>
  );
}

// 4. Isometric Air Conditioner (Split)
export function IsometricAirConditioner({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      {/* Indoor Unit Body */}
      <polygon points="0,-25 34,-44 0,-63 -34,-44" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
      <polygon points="-34,-44 0,-25 0,-5 -34,-24" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />
      <polygon points="0,-25 34,-44 34,-24 0,-5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />

      {/* Air Deflector Louver Blade */}
      <polygon points="2,-4 32,-21 32,-17 2,0" fill={isActive ? '#0284C7' : '#64748B'} stroke={isActive ? '#38BDF8' : '#94A3B8'} strokeWidth="1" />

      {/* Digital Temperature Display */}
      <polygon points="18,-35 26,-40 26,-34 18,-29" fill={isActive ? '#0EA5E9' : '#64748B'} />
      <circle cx="22" cy="-34" r="1.5" fill={isActive ? '#FFFFFF' : '#CBD5E1'} />

      {/* Aerodynamic Cool Breeze Waves — ONLY rendered and animated when active */}
      {isActive && (
        <g data-testid="ac-breeze-waves">
          <path
            d="M 5,6 Q 15,22 8,38"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="4 2"
            className="animate-pulse"
          />
          <path
            d="M 18,-2 Q 28,14 21,30"
            fill="none"
            stroke="#67E8F9"
            strokeWidth="2"
            strokeDasharray="4 2"
            className="animate-pulse"
          />
        </g>
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-72} />
    </g>
  );
}

// 5. Isometric Evaporative Cooler
export function IsometricCooler({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <polygon points="0,-15 32,-33 0,-51 -32,-33" fill="#0284C7" stroke="#0369A1" strokeWidth="1.5" />
      <circle cx="0" cy="-33" r="5" fill={isActive ? '#38BDF8' : '#64748B'} />
      <polygon points="-32,-33 0,-15 0,25 -32,7" fill="#075985" stroke="#0369A1" strokeWidth="1.2" />
      {[-18, -8, 2, 12].map((y) => (
        <line key={y} x1="-28" y1={y - 12} x2="-4" y2={y + 2} stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.7" />
      ))}
      <polygon points="0,-15 32,-33 32,7 0,25" fill="#0C4A6E" stroke="#0369A1" strokeWidth="1.2" />
      <ellipse cx="16" cy="-2" rx="9" ry="12" fill="#0369A1" stroke="#38BDF8" strokeWidth="1.5" />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-60} />
    </g>
  );
}

// 6. Isometric Computer & Workstation
export function IsometricComputer({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <polygon points="0,22 36,1 0,-20 -36,1" fill="#334155" stroke="#475569" strokeWidth="1.5" />
      <polygon points="-36,1 0,22 0,28 -36,7" fill="#1E293B" />
      <polygon points="0,22 36,1 36,7 0,28" fill="#0F172A" />
      <line x1="-30" y1="5" x2="-30" y2="45" stroke="#64748B" strokeWidth="2.5" />
      <line x1="30" y1="5" x2="30" y2="45" stroke="#64748B" strokeWidth="2.5" />
      <polygon points="20,-2 28,-7 28,-35 20,-30" fill="#0F172A" stroke="#10B981" strokeWidth="1" />
      <circle cx="24" cy="-25" r="1.5" fill={isActive ? '#10B981' : '#64748B'} />
      <polygon points="-24,-5 12,-26 12,-60 -24,-39" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
      <polygon points="-22,-8 10,-27 10,-57 -22,-38" fill={isActive ? 'url(#pc-screen-grad)' : '#1E293B'} />
      <polygon points="-16,7 2,-3 12,2 -6,12" fill="#0F172A" stroke="#64748B" strokeWidth="1" />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-70} />
    </g>
  );
}

// 7. Isometric Electric Kettle & Kitchen
export function IsometricKettle({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <ellipse cx="0" cy="18" rx="16" ry="8" fill="#1E293B" stroke="#10B981" strokeWidth="1.5" />
      <path
        d="M -14,18 L -14,-15 C -14,-22 14,-22 14,-15 L 14,18 C 14,24 -14,24 -14,18 Z"
        fill="url(#kettle-steel-grad)"
        stroke="#94A3B8"
        strokeWidth="1.2"
      />
      <line x1="0" y1="-8" x2="0" y2="10" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M 14,-10 C 25,-12 25,12 14,14" fill="none" stroke="#0F172A" strokeWidth="3" />
      <polygon points="-14,-10 -22,-18 -18,-20 -12,-14" fill="#64748B" />
      {isActive && (
        <path d="M -18,-25 Q -22,-35 -16,-45" fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 2" />
      )}

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-52} />
    </g>
  );
}

// 8. Isometric Microwave Oven
export function IsometricMicrowave({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <polygon points="0,-12 28,-28 0,-44 -28,-28" fill="#475569" stroke="#64748B" strokeWidth="1.2" />
      <polygon points="-28,-28 0,-12 0,16 -28,0" fill="#1E293B" stroke="#334155" strokeWidth="1.2" />
      <polygon points="0,-12 28,-28 28,0 0,16" fill="#334155" stroke="#64748B" strokeWidth="1.2" />
      <polygon points="3,-9 20,-19 20, -3 3,7" fill="#0F172A" stroke={isActive ? '#10B981' : '#64748B'} strokeWidth="1" />
      <polygon points="22,-20 27,-23 27,-3 22,0" fill="#022C22" stroke="#059669" strokeWidth="0.8" />
      <circle cx="24.5" cy="-16" r="1" fill={isActive ? '#34D399' : '#64748B'} />
      <circle cx="24.5" cy="-11" r="1" fill={isActive ? '#34D399' : '#64748B'} />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-56} />
    </g>
  );
}

// 9. Isometric Domestic Water Pump
export function IsometricWaterPump({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <polygon points="0,20 30,5 0,-10 -30,5" fill="#1E293B" stroke="#059669" strokeWidth="1.5" />
      <path
        d="M -22,5 L -22,-15 C -22,-25 2,-25 2,-15 L 2,5 C 2,15 -22,15 -22,5 Z"
        fill="#047857"
        stroke="#10B981"
        strokeWidth="1.5"
      />
      {[-16, -10, -4].map((x) => (
        <line key={x} x1={x} y1="-18" x2={x} y2="10" stroke="#065F46" strokeWidth="2" />
      ))}
      <ellipse cx="14" cy="-5" rx="10" ry="14" fill="#064E3B" stroke="#34D399" strokeWidth="1.5" />
      <rect x="10" y="-30" width="7" height="18" fill="#64748B" stroke="#94A3B8" strokeWidth="1" />
      <circle cx="13.5" cy="-35" r="7" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
      <line x1="13.5" y1="-35" x2="16.5" y2="-38" stroke="#EF4444" strokeWidth="1.5" />

      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-54} />
    </g>
  );
}

// 10. Generic / Fallback Isometric Appliance
export function IsometricGeneric({
  name,
  quantity,
  power_w,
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
      className="cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
      role="button"
      tabIndex={0}
      aria-label={buildAriaLabel(name, quantity, power_w, isActive, qtyUnit, inactiveLabel)}
    >
      <polygon points="0,-10 24,-24 0,-38 -24,-24" fill="#059669" stroke="#10B981" strokeWidth="1.5" />
      <polygon points="-24,-24 0,-10 0,16 -24,2" fill="#047857" stroke="#10B981" strokeWidth="1.5" />
      <polygon points="0,-10 24,-24 24,2 0,16" fill="#065F46" stroke="#10B981" strokeWidth="1.5" />
      <circle cx="0" cy="-24" r="5" fill={isActive ? '#34D399' : '#64748B'} className={isActive ? 'animate-pulse' : ''} />
      <ApplianceBadge quantity={quantity} power_w={power_w} isActive={isActive} offLabel={offLabel} y={-50} />
    </g>
  );
}

// Master Component: Dispatches according to icon key
export function IsometricAppliance(props: ApplianceSvgProps) {
  const { t } = useLocale();
  const isActive = props.isActive !== false;
  const offLabel = t('calculator.off_badge');
  const inactiveLabel = t('calculator.inactive_badge');
  const qtyUnit = t('calculator.tooltip_qty_unit');

  const internalProps: InternalSvgProps = {
    ...props,
    offLabel,
    inactiveLabel,
    qtyUnit,
  };

  let inner: React.ReactNode;
  switch (props.icon) {
    case 'lighting':
      inner = <IsometricLamp {...internalProps} />;
      break;
    case 'refrigerator':
      inner = <IsometricRefrigerator {...internalProps} />;
      break;
    case 'tv':
      inner = <IsometricTV {...internalProps} />;
      break;
    case 'ac':
      inner = <IsometricAirConditioner {...internalProps} />;
      break;
    case 'cooler':
      inner = <IsometricCooler {...internalProps} />;
      break;
    case 'computer':
      inner = <IsometricComputer {...internalProps} />;
      break;
    case 'kettle':
      inner = <IsometricKettle {...internalProps} />;
      break;
    case 'microwave':
      inner = <IsometricMicrowave {...internalProps} />;
      break;
    case 'pump':
      inner = <IsometricWaterPump {...internalProps} />;
      break;
    default:
      inner = <IsometricGeneric {...internalProps} />;
      break;
  }

  return (
    <g
      opacity={isActive ? 1 : 0.42}
      style={isActive ? undefined : { filter: 'grayscale(0.85)' }}
    >
      {inner}
    </g>
  );
}
