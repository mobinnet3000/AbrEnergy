'use client';

import React, { useState, useMemo } from 'react';
import { useLocale } from '@/i18n';
import type { SelectedAppliance, BuildingZoneKey } from '../types';
import { IsometricAppliance } from './IsometricApplianceSvgs';
import { Sun, Moon, Zap, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface IsometricBuildingProps {
  appliances: SelectedAppliance[];
  activeApplianceId?: string | null;
  onSelectAppliance?: (id: string) => void;
  panelCount?: number | null;
  panelRatedPowerW?: number | null;
  className?: string;
}

const MAX_ROOF_VISUAL_PANELS = 12;

// Room slot coordinates in the isometric canvas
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
    basePos: [340, 340],
    slots: [
      [310, 310],
      [240, 350],
      [380, 370],
      [290, 410],
    ],
  },
  kitchen: {
    labelKey: 'calculator.zone_kitchen',
    basePos: [660, 340],
    slots: [
      [640, 310],
      [730, 350],
      [590, 370],
      [680, 410],
    ],
  },
  climate: {
    labelKey: 'calculator.zone_climate',
    basePos: [500, 450],
    slots: [
      [430, 440],
      [570, 440],
      [500, 480],
    ],
  },
  utility: {
    labelKey: 'calculator.zone_utility',
    basePos: [500, 560],
    slots: [
      [450, 560],
      [550, 560],
    ],
  },
};

/**
 * Compute isometric parallelogram vertices inside the rooftop diamond:
 * Top (500, 80), Right (700, 195), Bottom (500, 310), Left (300, 195).
 */
function computeRooftopPanelPolygons(count: number): string[] {
  if (count <= 0) return [];
  const visualCount = Math.min(count, MAX_ROOF_VISUAL_PANELS);

  let cols = 1;
  let rows = 1;
  if (visualCount === 1) {
    cols = 1;
    rows = 1;
  } else if (visualCount <= 2) {
    cols = 2;
    rows = 1;
  } else if (visualCount <= 4) {
    cols = 2;
    rows = 2;
  } else if (visualCount <= 6) {
    cols = 3;
    rows = 2;
  } else if (visualCount <= 9) {
    cols = 3;
    rows = 3;
  } else {
    cols = 4;
    rows = 3;
  }

  const sStart = cols === 1 ? 0.36 : 0.16;
  const sEnd = cols === 1 ? 0.64 : 0.84;
  const tStart = rows === 1 ? 0.36 : 0.16;
  const tEnd = rows === 1 ? 0.64 : 0.84;

  const sSpan = (sEnd - sStart) / cols;
  const tSpan = (tEnd - tStart) / rows;
  const padS = sSpan * 0.14;
  const padT = tSpan * 0.14;

  const project = (s: number, t: number): string => {
    const x = 500 + s * 200 - t * 200;
    const y = 80 + s * 115 + t * 115;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const polygons: string[] = [];
  for (let r = 0; r < rows && polygons.length < visualCount; r++) {
    for (let c = 0; c < cols && polygons.length < visualCount; c++) {
      const s0 = sStart + c * sSpan + padS;
      const s1 = sStart + (c + 1) * sSpan - padS;
      const t0 = tStart + r * tSpan + padT;
      const t1 = tStart + (r + 1) * tSpan - padT;
      polygons.push(`${project(s0, t0)} ${project(s1, t0)} ${project(s1, t1)} ${project(s0, t1)}`);
    }
  }
  return polygons;
}

export function IsometricBuilding({
  appliances,
  activeApplianceId,
  onSelectAppliance,
  panelCount = null,
  panelRatedPowerW = null,
  className = '',
}: IsometricBuildingProps) {
  const { t } = useLocale();
  const [isNightMode, setIsNightMode] = useState(false);
  const [hoveredApplianceId, setHoveredApplianceId] = useState<string | null>(null);

  const isCalculated = panelCount !== null && panelCount !== undefined;
  const numericPanelCount = isCalculated ? Math.max(0, Math.floor(Number(panelCount))) : 0;

  const roofPanels = useMemo(() => {
    if (!isCalculated) return [];
    return computeRooftopPanelPolygons(numericPanelCount);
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
        if (app.icon === 'lighting') zone = 'living';
        else if (app.icon === 'tv' || app.icon === 'computer') zone = 'living';
        else if (app.icon === 'refrigerator' || app.icon === 'kettle' || app.icon === 'microwave') zone = 'kitchen';
        else if (app.icon === 'ac' || app.icon === 'cooler') zone = 'climate';
        else if (app.icon === 'pump') zone = 'utility';
        else zone = 'living';
      }
      grouped[zone].push(app);
    });

    return grouped;
  }, [appliances]);

  // Active appliance details for tooltip
  const activeApp = useMemo(() => {
    const targetId = hoveredApplianceId || activeApplianceId;
    if (!targetId) return null;
    return appliances.find((a) => a.id === targetId) || null;
  }, [appliances, hoveredApplianceId, activeApplianceId]);

  const activeCount = appliances.filter((a) => a.isActive !== false).length;
  const activeTypesLabel = t('calculator.active_types_badge')
    .replace('{active}', String(activeCount))
    .replace('{total}', String(appliances.length));

  const rooftopBadgeLabel = isCalculated
    ? t('calculator.rooftop_panels_badge')
        .replace('{count}', String(numericPanelCount))
        .replace('{power}', String(panelRatedPowerW ?? 620))
    : t('calculator.rooftop_preview_badge');

  return (
    <div className={`relative flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-sm ${className}`}>
      {/* Visual Header / Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle/80 px-4 py-2.5">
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

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsNightMode(!isNightMode)}
            className="h-8 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground whitespace-nowrap"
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

      {/* SVG Canvas Container */}
      <div
        className={`relative w-full aspect-[16/11] sm:aspect-[16/10] max-h-[620px] transition-colors duration-500 select-none overflow-hidden ${
          isNightMode ? 'bg-[#0B1329]' : 'bg-gradient-to-b from-slate-50 via-slate-100/70 to-emerald-50/20 dark:from-[#0F172A] dark:to-[#091E1A]'
        }`}
      >
        <svg
          viewBox="0 0 1000 680"
          className="w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-labelledby="isometric-title isometric-desc"
        >
          <title id="isometric-title">{t('calculator.svg_title')}</title>
          <desc id="isometric-desc">{t('calculator.svg_desc')}</desc>

          {/* SVG Definitions */}
          <defs>
            <radialGradient id="lamp-radial-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.75" />
              <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="lamp-metal-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="50%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>

            <linearGradient id="fridge-front-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>

            <linearGradient id="tv-screen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#0369A1" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#082F49" stopOpacity="0.95" />
            </linearGradient>

            <linearGradient id="pc-screen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#064E3B" stopOpacity="0.95" />
            </linearGradient>

            <linearGradient id="kettle-steel-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="40%" stopColor="#F8FAFC" />
              <stop offset="80%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            <pattern id="solar-cell-pattern" width="16" height="10" patternUnits="userSpaceOnUse">
              <rect width="16" height="10" fill="#1E3A8A" stroke="#3B82F6" strokeWidth="0.8" />
              <line x1="8" y1="0" x2="8" y2="10" stroke="#60A5FA" strokeWidth="0.5" />
            </pattern>

            <linearGradient id="ground-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isNightMode ? '#0D1F1C' : '#ECFDF5'} />
              <stop offset="100%" stopColor={isNightMode ? '#071513' : '#D1FAE5'} />
            </linearGradient>
          </defs>

          {/* 1. Ground & Environment Plane */}
          <g id="ground-plane">
            <polygon
              points="500,40 920,280 500,640 80,280"
              fill="url(#ground-grad)"
              stroke={isNightMode ? '#134E4A' : '#A7F3D0'}
              strokeWidth="2"
            />
            <g stroke={isNightMode ? '#134E4A' : '#10B981'} strokeOpacity={isNightMode ? '0.2' : '0.15'} strokeWidth="1">
              <line x1="220" y1="200" x2="640" y2="560" />
              <line x1="360" y1="120" x2="780" y2="480" />
              <line x1="780" y1="200" x2="360" y2="560" />
              <line x1="640" y1="120" x2="220" y2="480" />
            </g>
          </g>

          {/* 2. Architectural Building Cutaway Structure */}
          <g id="building-architecture">
            {/* Basement / Foundation Slab */}
            <polygon
              points="500,520 820,340 500,160 180,340"
              fill={isNightMode ? '#111827' : '#F8FAFC'}
              stroke={isNightMode ? '#1F2937' : '#E2E8F0'}
              strokeWidth="2"
            />
            <polygon
              points="180,340 500,520 500,545 180,365"
              fill={isNightMode ? '#030712' : '#CBD5E1'}
            />
            <polygon
              points="500,520 820,340 820,365 500,545"
              fill={isNightMode ? '#0B0F19' : '#94A3B8'}
            />

            {/* Living Room Floor & Back Wall */}
            <polygon
              points="500,340 500,480 220,320 220,180"
              fill={isNightMode ? '#1E293B' : '#FFFFFF'}
              fillOpacity={isNightMode ? '0.9' : '0.85'}
              stroke={isNightMode ? '#334155' : '#E2E8F0'}
              strokeWidth="1.5"
            />
            <polygon
              points="220,180 500,340 500,240 220,80"
              fill={isNightMode ? '#0F172A' : '#F1F5F9'}
              stroke={isNightMode ? '#1E293B' : '#CBD5E1'}
              strokeWidth="1"
            />

            {/* Kitchen Floor & Back Wall */}
            <polygon
              points="500,340 780,180 780,320 500,480"
              fill={isNightMode ? '#1A2E2B' : '#F0FDF4'}
              fillOpacity={isNightMode ? '0.9' : '0.85'}
              stroke={isNightMode ? '#2D4A43' : '#BBF7D0'}
              strokeWidth="1.5"
            />
            <polygon
              points="500,340 780,180 780,80 500,240"
              fill={isNightMode ? '#11221F' : '#E2E8F0'}
              stroke={isNightMode ? '#1E3A34' : '#CBD5E1'}
              strokeWidth="1"
            />

            {/* Central Divider Wall */}
            <polygon
              points="500,240 500,480 506,483 506,243"
              fill={isNightMode ? '#047857' : '#10B981'}
              fillOpacity="0.75"
            />

            {/* Rooftop Solar Platform — Dynamic Panel Array */}
            <g
              id="rooftop-solar"
              data-panel-count={isCalculated ? String(numericPanelCount) : 'preview'}
              data-rendered-panels={String(roofPanels.length)}
            >
              {/* Roof Surface */}
              <polygon
                points="500,80 700,195 500,310 300,195"
                fill={isNightMode ? '#134E4A' : '#E6FFFA'}
                stroke="#10B981"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />

              {isCalculated ? (
                roofPanels.map((pts, idx) => (
                  <polygon
                    key={idx}
                    data-testid="rooftop-solar-panel"
                    points={pts}
                    fill="url(#solar-cell-pattern)"
                    stroke="#60A5FA"
                    strokeWidth="1.4"
                  />
                ))
              ) : (
                <polygon
                  points="440,184 500,150 560,184 500,218"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                  opacity="0.7"
                />
              )}

              {/* Solar Array Inverter Station */}
              <polygon points="492,105 508,96 508,125 492,134" fill="#047857" stroke="#34D399" strokeWidth="1" />
              <circle cx="500" cy="112" r="2.5" fill="#34D399" className={numericPanelCount > 0 || !isCalculated ? 'animate-pulse' : ''} />

              {/* Rooftop Title & Dynamic Panel Count Pill */}
              <text
                x="500"
                y="56"
                fill="#10B981"
                fontSize="11"
                fontWeight="bold"
                fontFamily="sans-serif"
                textAnchor="middle"
              >
                {t('calculator.rooftop_pv_label')}
              </text>
              <g transform="translate(500, 74)" data-testid="rooftop-panel-count">
                <rect
                  x="-90"
                  y="-10"
                  width="180"
                  height="18"
                  rx="9"
                  fill={isCalculated ? '#064E3B' : isNightMode ? '#1E293B' : '#FFFFFF'}
                  stroke="#10B981"
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="2"
                  fill={isCalculated ? '#FFFFFF' : '#10B981'}
                  fontSize="9.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {rooftopBadgeLabel}
                </text>
              </g>
            </g>

            {/* Non-overlapping Room Zone Labels positioned cleanly outside appliance slots */}
            <g className="select-none pointer-events-none">
              <text x="220" y="460" fill={isNightMode ? '#94A3B8' : '#475569'} fontSize="11" fontWeight="bold" textAnchor="middle">
                {t('calculator.zone_living')}
              </text>
              <text x="780" y="460" fill={isNightMode ? '#94A3B8' : '#475569'} fontSize="11" fontWeight="bold" textAnchor="middle">
                {t('calculator.zone_kitchen')}
              </text>
              <text x="500" y="622" fill={isNightMode ? '#94A3B8' : '#475569'} fontSize="11" fontWeight="bold" textAnchor="middle">
                {t('calculator.zone_utility')}
              </text>
            </g>
          </g>

          {/* 3. Empty State or Rendered Appliances */}
          {appliances.length === 0 ? (
            <g id="empty-state-notice" transform="translate(500, 360)">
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
              {(Object.keys(zonePlacements) as BuildingZoneKey[]).flatMap((zoneKey) => {
                const zoneConfig = ZONE_ANCHORS[zoneKey];
                const itemsInZone = zonePlacements[zoneKey];
                return itemsInZone.map((app, index) => {
                  const slotIndex = index % zoneConfig.slots.length;
                  const [slotX, slotY] = zoneConfig.slots[slotIndex];
                  const overflowTier = Math.floor(index / zoneConfig.slots.length);
                  const colOffset = (overflowTier % 3) * 16;
                  const rowOffset = Math.floor(overflowTier / 3) * 12;
                  const posX = slotX + colOffset;
                  const posY = slotY - rowOffset;
                  const zoneScale = itemsInZone.length > 4 ? 0.88 : 1;

                  const isSelected = activeApplianceId === app.id;
                  const isHovered = hoveredApplianceId === app.id;
                  const isItemActive = app.isActive !== false;

                  return (
                    <g
                      key={app.id}
                      transform={`translate(${posX}, ${posY}) scale(${zoneScale})`}
                      onMouseEnter={() => setHoveredApplianceId(app.id)}
                      onMouseLeave={() => setHoveredApplianceId(null)}
                      className="cursor-pointer transition-transform duration-300"
                    >
                      {(isSelected || isHovered) && (
                        <ellipse
                          cx="0"
                          cy="0"
                          rx="38"
                          ry="20"
                          fill={isItemActive ? '#10B981' : '#64748B'}
                          fillOpacity="0.25"
                          stroke={isItemActive ? '#10B981' : '#64748B'}
                          strokeWidth="2"
                          strokeDasharray="4 2"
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
                        onClick={() => onSelectAppliance?.(app.id)}
                      />
                    </g>
                  );
                });
              })}
            </g>
          )}
        </svg>

        {/* Floating Active Appliance Tooltip / Inspection Card */}
        {activeApp && (
          <div className="absolute bottom-3 start-3 end-3 sm:start-auto sm:end-3 sm:w-80 rounded-xl border border-primary/30 bg-card/95 backdrop-blur-md p-3.5 shadow-xl transition-all duration-300">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <span className="inline-block rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {activeApp.categoryName}
                </span>
                <h4 className="font-heading text-sm font-bold text-foreground">
                  {activeApp.name} {activeApp.variantName && `(${activeApp.variantName})`}
                </h4>
              </div>
              <div className="rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-xs font-bold text-primary whitespace-nowrap">
                ×{activeApp.quantity} {t('calculator.tooltip_qty_unit')}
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
      </div>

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
