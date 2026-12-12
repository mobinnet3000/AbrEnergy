'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useLocale } from '@/i18n';
import type { SelectedAppliance, BuildingZoneKey } from '../types';
import { IsometricAppliance } from './IsometricApplianceSvgs';
import { IsometricMaterialDefs } from './IsometricPrimitives';
import { Sun, Moon, Zap, Layers, Compass, ZoomIn, Grid, Home, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type IsometricViewMode = 'overview' | 'closeup' | 'rooftop' | 'interior';

interface IsometricBuildingProps {
  appliances: SelectedAppliance[];
  activeApplianceId?: string | null;
  onSelectAppliance?: (id: string) => void;
  panelCount?: number | null;
  panelRatedPowerW?: number | null;
  readOnly?: boolean;
  className?: string;
}

const MAX_ROOF_VISUAL_PANELS = 12;

/**
 * Bucket real calculated panel count into 4 discrete visual levels (2, 4, 8, 12)
 * or 0 for zero/invalid counts. Never alters real backend engineering counts.
 */
export function bucketVisualPanelCount(realCount: number | null | undefined): number {
  if (realCount === null || realCount === undefined) return 0;
  const num = Number(realCount);
  if (!Number.isFinite(num)) return 0;
  const n = Math.floor(num);
  if (n <= 0) return 0;
  if (n <= 2) return 2;
  if (n <= 5) return 4;
  if (n <= 10) return 8;
  return MAX_ROOF_VISUAL_PANELS;
}

const VIEW_BOX_MAP: Record<IsometricViewMode, string> = {
  overview: '0 0 1000 660',
  closeup: '185 170 570 365',
  rooftop: '215 25 570 360',
  interior: '140 155 720 485',
};

// Grounded architectural room slots in the isometric canvas
const ZONE_ANCHORS: Record<
  BuildingZoneKey,
  { labelKey: string; basePos: [number, number]; slots: Array<[number, number]> }
> = {
  rooftop: {
    labelKey: 'calculator.zone_rooftop',
    basePos: [500, 160],
    slots: [
      [500, 150],
      [440, 185],
      [560, 185],
    ],
  },
  living: {
    labelKey: 'calculator.zone_living',
    basePos: [345, 345],
    slots: [
      [285, 330],
      [374, 346],
      [246, 368],
      [338, 392],
      [318, 304],
      [406, 372],
    ],
  },
  kitchen: {
    labelKey: 'calculator.zone_kitchen',
    basePos: [655, 345],
    slots: [
      [692, 326],
      [615, 360],
      [730, 368],
      [655, 396],
    ],
  },
  climate: {
    labelKey: 'calculator.zone_climate',
    basePos: [500, 430],
    slots: [
      [442, 418],
      [558, 418],
      [500, 452],
    ],
  },
  utility: {
    labelKey: 'calculator.zone_utility',
    basePos: [500, 515],
    slots: [
      [458, 512],
      [542, 512],
    ],
  },
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

interface RoofPanelGeometry {
  points: string;
  frameRimPoints: string;
  shinePoints: string;
  shadowPoints: string;
  strutLeft: [string, string, string, string];
  strutRight: [string, string, string, string];
  railLine: [string, string, string, string];
}

/**
 * Compute isometric parallelogram vertices inside the rooftop parapet
 * with an apparent ~30-degree tilt toward the sun on mounting struts:
 * Top (500, 88), Right (692, 198), Bottom (500, 308), Left (308, 198).
 */
function computeRooftopPanelGeometries(count: number): RoofPanelGeometry[] {
  const visualCount = bucketVisualPanelCount(count);
  if (visualCount <= 0) return [];

  let cols = 2;
  let rows = 1;
  if (visualCount === 2) {
    cols = 2;
    rows = 1;
  } else if (visualCount === 4) {
    cols = 2;
    rows = 2;
  } else if (visualCount === 8) {
    cols = 4;
    rows = 2;
  } else {
    cols = 4;
    rows = 3;
  }

  // Keep clear of the rooftop inverter near (s~0.08, t~0.08)
  const sStart = cols === 2 ? 0.24 : 0.16;
  const sEnd = cols === 2 ? 0.80 : 0.86;
  const tStart = rows === 1 ? 0.34 : 0.20;
  const tEnd = rows === 1 ? 0.68 : 0.86;

  const sSpan = (sEnd - sStart) / cols;
  const tSpan = (tEnd - tStart) / rows;
  const padS = sSpan * 0.12;
  const padT = tSpan * 0.14;

  const projectPt = (s: number, t: number): [number, number] => [
    500 + s * 192 - t * 192,
    88 + s * 110 + t * 110,
  ];

  const fmt = (pt: [number, number]) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`;

  const panels: RoofPanelGeometry[] = [];
  for (let r = 0; r < rows && panels.length < visualCount; r++) {
    for (let c = 0; c < cols && panels.length < visualCount; c++) {
      const s0 = sStart + c * sSpan + padS;
      const s1 = sStart + (c + 1) * sSpan - padS;
      const t0 = tStart + r * tSpan + padT;
      const t1 = tStart + (r + 1) * tSpan - padT;

      const baseP0 = projectPt(s0, t0);
      const baseP1 = projectPt(s1, t0);
      const baseP2 = projectPt(s1, t1);
      const baseP3 = projectPt(s0, t1);

      // Apparent ~30-degree tilt: elevate back edge (t0) by ~0.58 * depth_px (tan 30° ≈ 0.577)
      const depthPx = Math.hypot(baseP3[0] - baseP0[0], baseP3[1] - baseP0[1]);
      const tiltLift = Math.max(8, Math.min(16, depthPx * 0.577));
      const frontClearance = 2.5;

      const p0: [number, number] = [baseP0[0], baseP0[1] - tiltLift];
      const p1: [number, number] = [baseP1[0], baseP1[1] - tiltLift];
      const p2: [number, number] = [baseP2[0], baseP2[1] - frontClearance];
      const p3: [number, number] = [baseP3[0], baseP3[1] - frontClearance];

      // Aluminum frame thickness rim on front-bottom edges
      const rimP2: [number, number] = [p2[0], p2[1] + 2.8];
      const rimP3: [number, number] = [p3[0], p3[1] + 2.8];
      const rimP1: [number, number] = [p1[0], p1[1] + 2.8];

      // Diagonal glass specular reflection
      const shineEnd: [number, number] = [
        p0[0] + (p1[0] - p0[0]) * 0.55,
        p0[1] + (p1[1] - p0[1]) * 0.55,
      ];
      const shineBot: [number, number] = [
        p0[0] + (p3[0] - p0[0]) * 0.65,
        p0[1] + (p3[1] - p0[1]) * 0.65,
      ];

      const railStart = projectPt(s0, (t0 + t1) / 2);
      const railEnd = projectPt(s1, (t0 + t1) / 2);

      panels.push({
        points: `${fmt(p0)} ${fmt(p1)} ${fmt(p2)} ${fmt(p3)}`,
        frameRimPoints: `${fmt(p3)} ${fmt(p2)} ${fmt(p1)} ${fmt(rimP1)} ${fmt(rimP2)} ${fmt(rimP3)}`,
        shinePoints: `${fmt(p0)} ${fmt(shineEnd)} ${fmt(shineBot)}`,
        shadowPoints: `${fmt(baseP0)} ${fmt(baseP1)} ${fmt(baseP2)} ${fmt(baseP3)}`,
        strutLeft: [baseP0[0].toFixed(1), baseP0[1].toFixed(1), p0[0].toFixed(1), p0[1].toFixed(1)],
        strutRight: [baseP1[0].toFixed(1), baseP1[1].toFixed(1), p1[0].toFixed(1), p1[1].toFixed(1)],
        railLine: [
          railStart[0].toFixed(1),
          (railStart[1] + 1).toFixed(1),
          railEnd[0].toFixed(1),
          (railEnd[1] + 1).toFixed(1),
        ],
      });
    }
  }
  return panels;
}

export function IsometricBuilding({
  appliances,
  activeApplianceId,
  onSelectAppliance,
  panelCount = null,
  readOnly = false,
  className = '',
}: IsometricBuildingProps) {
  const { t } = useLocale();
  const [isNightMode, setIsNightMode] = useState(false);
  const [viewMode, setViewMode] = useState<IsometricViewMode>('overview');
  const [hoveredApplianceId, setHoveredApplianceId] = useState<string | null>(null);
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const isCalculated = panelCount !== null && panelCount !== undefined;
  const numericPanelCount = isCalculated ? Math.max(0, Math.floor(Number(panelCount))) : 0;

  const roofPanels = useMemo(() => {
    if (!isCalculated) return [];
    return computeRooftopPanelGeometries(numericPanelCount);
  }, [isCalculated, numericPanelCount]);

  // Group appliances by zone
  const zonePlacements = useMemo(() => {
    const grouped: Record<BuildingZoneKey, SelectedAppliance[]> = {
      rooftop: [],
      living: [],
      kitchen: [],
      climate: [],
      utility: [],
    };

    appliances.forEach((app) => {
      let zone: BuildingZoneKey = app.zone;
      if (!zone || !grouped[zone]) {
        if (app.icon === 'lighting' || app.icon === 'tv' || app.icon === 'computer') zone = 'living';
        else if (app.icon === 'refrigerator' || app.icon === 'kettle' || app.icon === 'microwave') zone = 'kitchen';
        else if (app.icon === 'ac' || app.icon === 'cooler' || app.icon === 'fan') zone = 'climate';
        else if (app.icon === 'pump' || app.icon === 'washing_machine') zone = 'utility';
        else zone = 'living';
      }
      grouped[zone].push(app);
    });

    return grouped;
  }, [appliances]);

  // Deterministic depth-sorted list (Painter's Algorithm by posY)
  const depthSortedAppliances = useMemo(() => {
    const placed: Array<{
      app: SelectedAppliance;
      posX: number;
      posY: number;
      zoneScale: number;
    }> = [];

    (Object.keys(zonePlacements) as BuildingZoneKey[]).forEach((zoneKey) => {
      const zoneConfig = ZONE_ANCHORS[zoneKey];
      const itemsInZone = zonePlacements[zoneKey];
      itemsInZone.forEach((app, index) => {
        const slotIndex = index % zoneConfig.slots.length;
        const [slotX, slotY] = zoneConfig.slots[slotIndex];
        const overflowTier = Math.floor(index / zoneConfig.slots.length);
        const colOffset = overflowTier * 26;
        const rowOffset = overflowTier * 15;
        let posX = slotX + colOffset;
        let posY = slotY + rowOffset;

        // Wall-mounted AC sits naturally against the north-west interior wall
        if (app.icon === 'ac' && overflowTier === 0) {
          posX = 418;
          posY = 216;
        }
        // Countertop kettle & microwave rest on the architectural kitchen counter
        if (zoneKey === 'kitchen' && app.icon === 'kettle' && overflowTier === 0) {
          posX = 636;
          posY = 264;
        } else if (zoneKey === 'kitchen' && app.icon === 'microwave' && overflowTier === 0) {
          posX = 696;
          posY = 296;
        }

        const zoneScale = itemsInZone.length > 5 ? 0.88 : 1;
        placed.push({ app, posX, posY, zoneScale });
      });
    });

    // Sort back-to-front by Y coordinate so foreground appliances naturally occlude background ones
    return placed.sort((a, b) => a.posY - b.posY);
  }, [zonePlacements]);

  const effectiveSelectedId = activeApplianceId ?? localSelectedId;

  const activeApp = useMemo(() => {
    const targetId = hoveredApplianceId || effectiveSelectedId;
    if (!targetId) return null;
    return appliances.find((a) => a.id === targetId) || null;
  }, [appliances, hoveredApplianceId, effectiveSelectedId]);

  const activeCount = appliances.filter((a) => a.isActive !== false).length;
  const activeTypesLabel = t('calculator.active_types_badge')
    .replace('{active}', String(activeCount))
    .replace('{total}', String(appliances.length));

  const rooftopBadgeLabel = isCalculated
    ? t('calculator.zone_rooftop')
    : t('calculator.rooftop_preview_badge');

  const zoneHasActive = {
    living: zonePlacements.living.some((a) => a.isActive !== false),
    kitchen: zonePlacements.kitchen.some((a) => a.isActive !== false),
    climate: zonePlacements.climate.some((a) => a.isActive !== false),
    utility: zonePlacements.utility.some((a) => a.isActive !== false),
  };

  const handleApplianceActivate = (id: string) => {
    if (readOnly) return;
    setLocalSelectedId((prev) => (prev === id ? null : id));
    onSelectAppliance?.(id);
  };

  const viewOptions: Array<{ id: IsometricViewMode; labelKey: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', labelKey: 'calculator.view_overview', Icon: Compass },
    { id: 'closeup', labelKey: 'calculator.view_closeup', Icon: ZoomIn },
    { id: 'rooftop', labelKey: 'calculator.view_rooftop', Icon: Grid },
    { id: 'interior', labelKey: 'calculator.view_interior', Icon: Home },
  ];

  const isInteriorView = viewMode === 'interior';
  const isRoofFaded = viewMode === 'interior' || viewMode === 'closeup';

  return (
    <div
      className={`relative flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-sm ${className}`}
      data-view-mode={viewMode}
    >
      {/* Header & View Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle/80 px-3 sm:px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Zap className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-heading text-xs font-bold text-foreground sm:text-sm truncate">
              {t('calculator.isometric_title')}
            </h3>
            <p className="text-[11px] text-muted-foreground hidden sm:block truncate">
              {t('calculator.isometric_subtitle')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div
            className="flex items-center rounded-lg border border-border bg-background/80 p-0.5 gap-0.5"
            role="group"
            data-testid="isometric-view-switcher"
          >
            {viewOptions.map(({ id, labelKey, Icon }) => {
              const isCurrent = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`view-btn-${id}`}
                  aria-pressed={isCurrent}
                  onClick={() => setViewMode(id)}
                  title={t(labelKey)}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-surface-subtle'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden md:inline">{t(labelKey)}</span>
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsNightMode(!isNightMode)}
            className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground whitespace-nowrap"
            title={isNightMode ? t('calculator.day_mode') : t('calculator.night_mode_tooltip')}
          >
            {isNightMode ? (
              <>
                <Moon className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">{t('calculator.night_mode')}</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                <span className="hidden sm:inline">{t('calculator.day_mode')}</span>
              </>
            )}
          </Button>

          <div className="flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-1 text-[11px] font-mono font-semibold text-primary border border-border whitespace-nowrap shrink-0">
            <Layers className="h-3 w-3 shrink-0" />
            <span>{activeTypesLabel}</span>
          </div>
        </div>
      </div>

      {/* SVG Diorama Canvas */}
      <div className="relative w-full aspect-[16/11] sm:aspect-[16/10] max-h-[620px] transition-colors duration-500 select-none overflow-hidden">
        <svg
          viewBox={VIEW_BOX_MAP[viewMode]}
          className="w-full h-full transition-all duration-500 ease-out"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-labelledby="isometric-title isometric-desc"
        >
          <title id="isometric-title">{t('calculator.svg_title')}</title>
          <desc id="isometric-desc">{t('calculator.svg_desc')}</desc>

          <IsometricMaterialDefs isNightMode={isNightMode} />

          {/* 1. Studio Photography Backdrop */}
          <rect x="-200" y="-200" width="1400" height="1100" fill="url(#studio-backdrop-grad)" />

          {/* Subtle Studio Ground Cast Shadow (Upper-Left Key Light -> Lower-Right Shadow) */}
          <polygon
            points="512,592 872,388 512,184 152,388"
            fill="#0F172A"
            fillOpacity={isNightMode ? '0.45' : '0.11'}
            filter="url(#soft-ao-blur)"
          />

          {/* 2. Architectural Diorama Structure */}
          <g id="building-architecture" filter="url(#building-shadow)">
            {/* Architectural Concrete Plinth / Foundation Base */}
            <polygon
              points="500,564 854,364 500,164 146,364"
              fill="url(#arch-plinth-top)"
              stroke={isNightMode ? '#334155' : '#C8C0B4'}
              strokeWidth="1.2"
            />
            {/* Plinth Front-Left Slab Edge (22px deep) */}
            <polygon points="146,364 500,564 500,586 146,386" fill="url(#arch-plinth-left)" />
            {/* Plinth Front-Right Slab Edge (shaded) */}
            <polygon points="500,564 854,364 854,386 500,586" fill="url(#arch-plinth-right)" />
            {/* Crisp Plinth Chamfer Highlight */}
            <polyline
              points="146,364 500,564 854,364"
              fill="none"
              stroke={isNightMode ? '#475569' : '#FFFFFF'}
              strokeWidth="1"
              strokeOpacity="0.55"
            />

            {/* Main Building Floor Slab */}
            <polygon
              points="500,520 820,340 500,160 180,340"
              fill={isNightMode ? '#141B29' : '#F4F1EA'}
              stroke={isNightMode ? '#293548' : '#D4CEC3'}
              strokeWidth="1.2"
            />
            <polygon points="180,340 500,520 500,536 180,356" fill={isNightMode ? '#0D131F' : '#D5CFC4'} />
            <polygon points="500,520 820,340 820,356 500,536" fill={isNightMode ? '#090E17' : '#BEB7AA'} />

            {/* Living Room Floor (Warm Natural Oak) */}
            <polygon
              points="345,254 496,338 345,422 194,338"
              fill="url(#oak-floor-base)"
              stroke={isNightMode ? '#3D3127' : '#D6C0A3'}
              strokeWidth="1"
            />
            {/* Staggered Oak Plank Lines */}
            <g stroke={isNightMode ? '#3D3127' : '#D3B998'} strokeWidth="0.7" strokeOpacity="0.7">
              <line x1="218" y1="325" x2="369" y2="409" />
              <line x1="242" y1="312" x2="393" y2="396" />
              <line x1="266" y1="298" x2="417" y2="382" />
              <line x1="290" y1="285" x2="441" y2="369" />
              <line x1="314" y1="271" x2="465" y2="355" />
              <line x1="334" y1="260" x2="485" y2="344" />
              {/* Cross plank joints */}
              <line x1="280" y1="360" x2="304" y2="346" />
              <line x1="365" y1="312" x2="389" y2="298" />
              <line x1="340" y1="393" x2="364" y2="379" />
            </g>
            {/* Subtle Woven Living Room Area Rug */}
            <polygon
              points="345,302 418,342 345,382 272,342"
              fill={isNightMode ? '#27303F' : '#E7E2D8'}
              fillOpacity="0.85"
              stroke={isNightMode ? '#3B475C' : '#CFC8BA'}
              strokeWidth="0.9"
            />

            {/* Kitchen Floor (Honed Porcelain Stone) */}
            <polygon
              points="504,338 655,254 806,338 655,422"
              fill="url(#stone-floor-base)"
              stroke={isNightMode ? '#243236' : '#CFD4CE'}
              strokeWidth="1"
            />
            {/* Porcelain Tile Grout Grid */}
            <g stroke={isNightMode ? '#243236' : '#D3D7D1'} strokeWidth="0.75" strokeOpacity="0.75">
              <line x1="542" y1="317" x2="693" y2="401" />
              <line x1="580" y1="296" x2="731" y2="380" />
              <line x1="618" y1="275" x2="769" y2="359" />
              <line x1="542" y1="359" x2="693" y2="275" />
              <line x1="580" y1="380" x2="731" y2="296" />
              <line x1="618" y1="401" x2="769" y2="317" />
            </g>

            {/* Kitchen Architectural Counter Ledge (against back-right wall) */}
            <g id="kitchen-counter">
              <polygon
                points="605,222 765,312 738,327 578,237"
                fill={isNightMode ? '#334155' : '#FFFFFF'}
                stroke={isNightMode ? '#475569' : '#CBD5E1'}
                strokeWidth="0.7"
              />
              <polygon
                points="578,237 738,327 738,354 578,264"
                fill={isNightMode ? '#1E293B' : '#DFDCD4'}
                stroke={isNightMode ? '#334155' : '#C5C0B6'}
                strokeWidth="0.6"
              />
              <polygon
                points="738,327 765,312 765,339 738,354"
                fill={isNightMode ? '#0F172A' : '#C8C3B9'}
              />
            </g>

            {/* Climate & Utility Terrace Pads */}
            <polygon
              points="500,362 608,423 500,484 392,423"
              fill={isNightMode ? '#152724' : '#EAEFE9'}
              stroke={isNightMode ? '#1F3D37' : '#CEDAD0'}
              strokeWidth="0.9"
            />
            <polygon
              points="500,468 594,520 500,572 406,520"
              fill={isNightMode ? '#1B2432' : '#E5E8EB'}
              stroke={isNightMode ? '#2C3A4F' : '#C8CED6'}
              strokeWidth="0.9"
            />

            {/* Wall-to-Floor Ambient Occlusion Strips */}
            <polygon points="194,338 500,166 508,171 202,343" fill="#0F172A" fillOpacity="0.09" />
            <polygon points="500,166 806,338 798,343 492,171" fill="#0F172A" fillOpacity="0.11" />

            {/* Living Room Back Wall (North-West, with Architectural Thickness & Baseboard) */}
            <g id="living-back-wall">
              {/* Main Plaster Wall */}
              <polygon
                points="194,338 500,166 500,66 194,238"
                fill="url(#wall-left-plaster)"
                stroke={isNightMode ? '#293548' : '#D5D0C6'}
                strokeWidth="0.9"
              />
              {/* Baseboard / Skirting Trim */}
              <polygon
                points="194,338 500,166 500,158 194,330"
                fill={isNightMode ? '#293548' : '#FFFFFF'}
                stroke={isNightMode ? '#334155' : '#D5D0C6'}
                strokeWidth="0.5"
              />
              {/* Top Wall Cap (8px architectural thickness) */}
              <polygon
                points="186,233 492,61 500,66 194,238"
                fill={isNightMode ? '#293548' : '#FFFFFF'}
                stroke={isNightMode ? '#334155' : '#D5D0C6'}
                strokeWidth="0.7"
              />
              {/* Left Cutaway End Cap */}
              <polygon
                points="186,233 194,238 194,338 186,333"
                fill={isNightMode ? '#162033' : '#DCD7CD'}
              />

              {/* Recessed Living Room Window */}
              <polygon
                points="250,228 348,173 348,236 250,291"
                fill={isNightMode ? '#0F172A' : '#D7D2C8'}
              />
              <polygon
                points="254,231 344,180 344,233 254,284"
                fill="url(#window-glass-grad)"
                stroke={isNightMode ? '#475569' : '#8C96A3'}
                strokeWidth="1.5"
              />
              {/* Window Sill */}
              <polygon
                points="250,287 348,232 353,235 255,290"
                fill={isNightMode ? '#334155' : '#FFFFFF'}
              />
              {/* Center Mullion & Specular Streak */}
              <line x1="299" y1="205.5" x2="299" y2="258.5" stroke={isNightMode ? '#475569' : '#8C96A3'} strokeWidth="1.4" />
              <polygon points="262,232 284,220 272,268 258,276" fill="#FFFFFF" fillOpacity="0.18" />
            </g>

            {/* Kitchen Back Wall (North-East, Shaded Plaster + Window) */}
            <g id="kitchen-back-wall">
              <polygon
                points="500,166 806,338 806,238 500,66"
                fill="url(#wall-right-plaster)"
                stroke={isNightMode ? '#222D40' : '#C9C4BA'}
                strokeWidth="0.9"
              />
              {/* Baseboard */}
              <polygon
                points="500,166 806,338 806,330 500,158"
                fill={isNightMode ? '#1E293B' : '#F3F1EC'}
              />
              {/* Top Wall Cap */}
              <polygon
                points="500,66 508,61 814,233 806,238"
                fill={isNightMode ? '#293548' : '#FFFFFF'}
                stroke={isNightMode ? '#334155' : '#D5D0C6'}
                strokeWidth="0.7"
              />
              {/* Right Cutaway End Cap */}
              <polygon
                points="806,238 814,233 814,333 806,338"
                fill={isNightMode ? '#0F172A' : '#C5BFB4'}
              />

              {/* Recessed Kitchen Window */}
              <polygon
                points="652,173 750,228 750,291 652,236"
                fill={isNightMode ? '#0B1220' : '#C5C0B5'}
              />
              <polygon
                points="656,180 746,231 746,284 656,233"
                fill="url(#window-glass-grad)"
                stroke={isNightMode ? '#334155' : '#8C96A3'}
                strokeWidth="1.5"
              />
              <line x1="701" y1="205.5" x2="701" y2="258.5" stroke={isNightMode ? '#334155' : '#8C96A3'} strokeWidth="1.4" />
              <polygon points="664,190 686,202 674,242 660,234" fill="#FFFFFF" fillOpacity="0.14" />
            </g>

            {/* Interior Architectural Partition Wall with Doorway */}
            <g id="interior-partition">
              {/* Partition Left Face (with doorway cut) */}
              <polygon
                points="497,166 497,338 492,335 492,282 478,274 478,327 472,324 472,222 497,166"
                fill={isNightMode ? '#1E293B' : '#ECE9E2'}
                stroke={isNightMode ? '#334155' : '#D0CAC0'}
                strokeWidth="0.7"
                opacity="0.92"
              />
              {/* Corner Structural Column */}
              <polygon
                points="495,166 505,166 505,338 495,338"
                fill={isNightMode ? '#293548' : '#E2DED5'}
                stroke={isNightMode ? '#3B475C' : '#C8C2B7'}
                strokeWidth="0.7"
              />
            </g>

            {/* Architectural Zone Labels (hidden on tiny mobile screens where they blur) */}
            <g className="select-none pointer-events-none hidden sm:block">
              <text x="210" y="458" fill={isNightMode ? '#94A3B8' : '#475569'} fontSize="11" fontWeight="600" textAnchor="middle">
                {t('calculator.zone_living')}
              </text>
              <text x="790" y="458" fill={isNightMode ? '#94A3B8' : '#475569'} fontSize="11" fontWeight="600" textAnchor="middle">
                {t('calculator.zone_kitchen')}
              </text>
              <text x="500" y="622" fill={isNightMode ? '#94A3B8' : '#475569'} fontSize="11" fontWeight="600" textAnchor="middle">
                {t('calculator.zone_utility')}
              </text>
            </g>
          </g>

          {/* 3. Empty State or Depth-Sorted Appliances */}
          {appliances.length === 0 ? (
            <g id="empty-state-notice" transform="translate(500, 365)">
              <rect
                x="-190"
                y="-45"
                width="380"
                height="90"
                rx="16"
                fill={isNightMode ? '#0F172A' : '#FFFFFF'}
                fillOpacity="0.95"
                stroke="#10B981"
                strokeWidth="1.5"
                strokeDasharray="6 4"
                className="filter drop-shadow-lg"
              />
              <text
                x="0"
                y="-15"
                fill="#10B981"
                fontSize="13.5"
                fontWeight="bold"
                fontFamily="sans-serif"
                textAnchor="middle"
              >
                {t('calculator.empty_building_title')}
              </text>
              <text
                x="0"
                y="15"
                fill={isNightMode ? '#94A3B8' : '#64748B'}
                fontSize="10.5"
                fontFamily="sans-serif"
                textAnchor="middle"
              >
                {t('calculator.empty_building_desc')}
              </text>
            </g>
          ) : (
            <g id="rendered-appliances">
              {depthSortedAppliances.map(({ app, posX, posY, zoneScale }) => {
                const isSelected = effectiveSelectedId === app.id;
                const isHovered = hoveredApplianceId === app.id;
                const isItemActive = app.isActive !== false;

                return (
                  <g
                    key={app.id}
                    transform={`translate(${posX}, ${posY - (isSelected ? 2.5 : 0)}) scale(${zoneScale})`}
                    onMouseEnter={() => setHoveredApplianceId(app.id)}
                    onMouseLeave={() => setHoveredApplianceId(null)}
                    className="cursor-pointer transition-transform duration-300"
                  >
                    {(isSelected || isHovered) && (
                      <polygon
                        points="0,-16 28,0 0,16 -28,0"
                        fill={isItemActive ? '#10B981' : '#64748B'}
                        fillOpacity={isSelected ? 0.24 : 0.14}
                        stroke={isItemActive ? '#10B981' : '#64748B'}
                        strokeWidth={isSelected ? 1.8 : 1.2}
                        strokeDasharray={isSelected ? undefined : '4 2'}
                      />
                    )}

                    <IsometricAppliance
                      icon={app.icon}
                      quantity={app.quantity}
                      power_w={app.power_w}
                      usage_hours={app.usage_hours}
                      name={app.name}
                      variantName={app.variantName}
                      isSelected={isSelected}
                      isHovered={isHovered}
                      isActive={isItemActive}
                      onClick={() => handleApplianceActivate(app.id)}
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* 4. Rooftop Solar Platform & Energy Conduits (rendered above interior, fades in interior/closeup) */}
          <g
            id="rooftop-solar"
            data-panel-count={isCalculated ? String(numericPanelCount) : 'preview'}
            data-visual-panels={String(roofPanels.length)}
            data-rendered-panels={String(roofPanels.length)}
            className={`transition-opacity duration-300 ${isRoofFaded ? 'opacity-15 pointer-events-none' : 'opacity-100'}`}
          >
            <line x1="500" y1="66" x2="500" y2="80" stroke={isNightMode ? '#334155' : '#94A3B8'} strokeWidth="3" />

            <polygon
              points="500,80 700,195 500,310 300,195"
              fill="url(#roof-slab-grad)"
              stroke={isNightMode ? '#334155' : '#AEB8B4'}
              strokeWidth="1.2"
            />
            <polygon
              points="500,90 684,195 500,300 316,195"
              fill={isNightMode ? '#121D2B' : '#CFD6D3'}
              fillOpacity="0.65"
              stroke={isNightMode ? '#29384D' : '#B8C2BE'}
              strokeWidth="0.9"
            />
            <polygon points="300,195 500,310 500,322 300,207" fill={isNightMode ? '#1F2937' : '#B7C1BD'} />
            <polygon points="500,310 700,195 700,207 500,322" fill={isNightMode ? '#111827' : '#9BA6A1'} />
            <polyline
              points="300,195 500,310 700,195"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="0.8"
              strokeOpacity="0.55"
            />

            {isCalculated ? (
              roofPanels.map((panel, idx) => (
                <g key={idx}>
                  <polygon points={panel.shadowPoints} fill="#0F172A" fillOpacity="0.16" />
                  <line
                    x1={panel.railLine[0]}
                    y1={panel.railLine[1]}
                    x2={panel.railLine[2]}
                    y2={panel.railLine[3]}
                    stroke="#0F172A"
                    strokeOpacity="0.32"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1={panel.strutLeft[0]}
                    y1={panel.strutLeft[1]}
                    x2={panel.strutLeft[2]}
                    y2={panel.strutLeft[3]}
                    stroke="#64748B"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1={panel.strutRight[0]}
                    y1={panel.strutRight[1]}
                    x2={panel.strutRight[2]}
                    y2={panel.strutRight[3]}
                    stroke="#64748B"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <polygon points={panel.frameRimPoints} fill="#64748B" stroke="#475569" strokeWidth="0.5" />
                  <polygon
                    data-testid="rooftop-solar-panel"
                    points={panel.points}
                    fill="url(#solar-cell-pattern)"
                    stroke="#CBD5E1"
                    strokeWidth="1.1"
                  />
                  <polygon points={panel.shinePoints} fill="#FFFFFF" fillOpacity="0.2" className="pointer-events-none" />
                </g>
              ))
            ) : (
              <polygon
                points="440,184 500,150 560,184 500,218"
                fill="none"
                stroke="#10B981"
                strokeWidth="1.4"
                strokeDasharray="5 4"
                opacity="0.7"
              />
            )}

            <g id="rooftop-inverter">
              <polygon points="488,108 500,101 512,108 500,115" fill="#10B981" stroke="#059669" strokeWidth="0.6" />
              <polygon points="488,108 500,115 500,136 488,129" fill="#065F46" stroke="#047857" strokeWidth="0.6" />
              <polygon points="500,115 512,108 512,129 500,136" fill="#047857" stroke="#064E3B" strokeWidth="0.6" />
              <circle
                cx="494"
                cy="118"
                r="2.2"
                fill="#34D399"
                className={numericPanelCount > 0 || !isCalculated ? 'motion-safe:animate-pulse' : ''}
              />
            </g>

            <text
              x="500"
              y="34"
              fill={isNightMode ? '#34D399' : '#047857'}
              fontSize="11"
              fontWeight="bold"
              fontFamily="sans-serif"
              textAnchor="middle"
            >
              {t('calculator.rooftop_pv_label')}
            </text>
            <g transform="translate(500, 52)" data-testid="rooftop-panel-count">
              <rect
                x="-105"
                y="-10"
                width="210"
                height="18"
                rx="9"
                fill={isCalculated ? '#064E3B' : isNightMode ? '#1E293B' : '#FFFFFF'}
                stroke="#10B981"
                strokeWidth="1"
              />
              <text
                x="0"
                y="2"
                fill={isCalculated ? '#FFFFFF' : '#059669'}
                fontSize="9.5"
                fontWeight="bold"
                fontFamily="monospace"
                textAnchor="middle"
              >
                {rooftopBadgeLabel}
              </text>
            </g>
          </g>

          {activeCount > 0 && (
            <g
              id="energy-flow-conduits"
              fill="none"
              stroke="#10B981"
              strokeWidth="1.6"
              strokeDasharray="5 5"
              opacity={isInteriorView ? '0.45' : '0.65'}
              className="pointer-events-none"
            >
              {zoneHasActive.living && (
                <path d="M 500,136 L 500,295 L 345,345">
                  {!prefersReducedMotion && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="2.0s" repeatCount="indefinite" />
                  )}
                </path>
              )}
              {zoneHasActive.kitchen && (
                <path d="M 500,136 L 500,295 L 655,345">
                  {!prefersReducedMotion && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="2.0s" repeatCount="indefinite" />
                  )}
                </path>
              )}
              {zoneHasActive.climate && (
                <path d="M 500,295 L 500,435">
                  {!prefersReducedMotion && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="2.2s" repeatCount="indefinite" />
                  )}
                </path>
              )}
              {zoneHasActive.utility && (
                <path d="M 500,435 L 500,520">
                  {!prefersReducedMotion && (
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="2.4s" repeatCount="indefinite" />
                  )}
                </path>
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Active Appliance Inspection Card (docked below canvas on mobile, floating card on desktop) */}
      {activeApp && (
        <div
          data-testid="isometric-appliance-tooltip"
          className="border-t border-primary/20 bg-card/95 p-3.5 sm:absolute sm:bottom-3 sm:end-3 sm:w-80 sm:rounded-xl sm:border sm:border-primary/30 sm:backdrop-blur-md sm:shadow-xl transition-all duration-300"
        >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                {activeApp.categoryName && (
                  <span className="inline-block rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {activeApp.categoryName}
                  </span>
                )}
                <h4 className="font-heading text-sm font-bold text-foreground truncate">
                  {activeApp.name} {activeApp.variantName && `(${activeApp.variantName})`}
                </h4>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-primary whitespace-nowrap">
                  ×{activeApp.quantity} {t('calculator.tooltip_qty_unit')}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHoveredApplianceId(null);
                    setLocalSelectedId(null);
                    onSelectAppliance?.('');
                  }}
                  aria-label={t('common.close')}
                  className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-surface-subtle"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/50 pt-2 text-center text-xs">
              <div className="rounded bg-surface-subtle p-1.5">
                <span className="block text-[10px] text-muted-foreground">{t('calculator.tooltip_power_each')}</span>
                <span className="font-mono font-bold text-foreground" dir="ltr">{activeApp.power_w} W</span>
              </div>
              <div className="rounded bg-surface-subtle p-1.5">
                <span className="block text-[10px] text-muted-foreground">{t('calculator.tooltip_hours_day')}</span>
                <span className="font-mono font-bold text-foreground" dir="ltr">{activeApp.usage_hours} h</span>
              </div>
              <div className="rounded bg-emerald-500/10 p-1.5 border border-emerald-500/20">
                <span className="block text-[10px] text-emerald-700 dark:text-emerald-300">{t('calculator.tooltip_total_daily')}</span>
                <span className="font-mono font-bold text-primary" dir="ltr">
                  {activeApp.isActive === false
                    ? `0 Wh (${t('calculator.inactive_badge')})`
                    : `${(activeApp.power_w * activeApp.quantity * activeApp.usage_hours).toLocaleString('en-US')} Wh`}
                </span>
              </div>
            </div>
          </div>
        )}

      {/* Textual Accessibility Table for Screen Readers (WCAG 2.1 Compliance) */}
      <div className="sr-only">
        <h4>{t('calculator.sr_table_title')}</h4>
        <table>
          <thead>
            <tr>
              <th>{t('calculator.appliance_name')}</th>
              <th>{t('calculator.sr_col_variant')}</th>
              <th>{t('calculator.quantity')}</th>
              <th>{t('calculator.power_w')}</th>
              <th>{t('calculator.usage_hours')}</th>
              <th>{t('calculator.appliance_energy')}</th>
              <th>{t('calculator.sr_col_zone')}</th>
            </tr>
          </thead>
          <tbody>
            {appliances.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.variantName || '-'}</td>
                <td>{a.quantity}</td>
                <td>{a.power_w} W</td>
                <td>{a.usage_hours} {t('calculator.hours_unit')}</td>
                <td>{a.power_w * a.quantity * a.usage_hours} Wh/day</td>
                <td>{t(ZONE_ANCHORS[a.zone]?.labelKey || 'calculator.zone_living')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
