'use client';

import React from 'react';
import { useLocale } from '@/i18n';
import type { SelectedAppliance, ApplianceItem, ApplianceVariantItem } from './types';
import { getLocalizedVariantLabel } from './catalog-i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Trash2,
  Plus,
  Minus,
  Layers,
  AlertCircle,
  Power,
  RotateCcw,
} from 'lucide-react';

interface SelectedAppliancesListProps {
  appliances: SelectedAppliance[];
  catalogAppliances?: ApplianceItem[];
  activeApplianceId?: string | null;
  onUpdateAppliance: (id: string, updates: Partial<SelectedAppliance>) => void;
  onRemoveAppliance: (id: string) => void;
  onClearAll?: () => void;
  onResetDefaults?: () => void;
  onSelectAppliance?: (id: string) => void;
  onAddCustomAppliance: () => void;
}

export function SelectedAppliancesList({
  appliances,
  catalogAppliances = [],
  activeApplianceId,
  onUpdateAppliance,
  onRemoveAppliance,
  onClearAll,
  onResetDefaults,
  onSelectAppliance,
  onAddCustomAppliance,
}: SelectedAppliancesListProps) {
  const { t, locale } = useLocale();

  const getVariantLabel = (v: ApplianceVariantItem) => getLocalizedVariantLabel(v, locale);

  const handleQuantityChange = (id: string, currentQty: number, delta: number) => {
    const nextQty = Math.max(1, currentQty + delta);
    onUpdateAppliance(id, { quantity: nextQty });
  };

  const handleHoursChange = (app: SelectedAppliance, hours: number) => {
    const minH = Math.max(0.1, Number(app.min_hours ?? 0.1));
    const maxH = Math.min(24, Number(app.max_hours ?? 24));
    const clamped = Math.min(maxH, Math.max(minH, hours));
    onUpdateAppliance(app.id, { usage_hours: Number(clamped.toFixed(1)) });
  };

  const handlePowerChange = (id: string, powerStr: string) => {
    const parsed = parseFloat(powerStr);
    if (!isNaN(parsed) && parsed >= 0) {
      onUpdateAppliance(id, { power_w: parsed });
    }
  };

  const handleVariantChange = (app: SelectedAppliance, catalogItem: ApplianceItem, variantId: string) => {
    const variant = catalogItem.variants?.find((v) => v.id === variantId);
    if (!variant) return;

    const power =
      variant.power_w !== null
        ? Number(variant.power_w)
        : catalogItem.default_power_w !== null
          ? Number(catalogItem.default_power_w)
          : app.power_w;

    const defaultH =
      variant.default_daily_hours !== null
        ? Number(variant.default_daily_hours)
        : catalogItem.default_daily_hours !== null
          ? Number(catalogItem.default_daily_hours)
          : app.usage_hours;

    const rawMin = variant.min_daily_hours ?? catalogItem.min_daily_hours;
    const rawMax = variant.max_daily_hours ?? catalogItem.max_daily_hours;
    const minHours = rawMin !== null && rawMin !== undefined ? Math.max(0.1, Number(rawMin)) : 0.1;
    const maxHours = rawMax !== null && rawMax !== undefined ? Math.min(24, Number(rawMax)) : 24;
    const safeHours = Math.min(maxHours, Math.max(minHours, defaultH > 0 ? defaultH : app.usage_hours));

    onUpdateAppliance(app.id, {
      variantId: variant.id,
      variantName: getVariantLabel(variant),
      power_w: power,
      usage_hours: safeHours,
      default_hours: safeHours,
      min_hours: minHours,
      max_hours: maxHours,
    });
  };

  const activeCount = appliances.filter((a) => a.isActive !== false).length;
  const activeOfTotalText = t('calculator.active_of_total')
    .replace('{active}', String(activeCount))
    .replace('{total}', String(appliances.length));

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <h3 className="font-heading text-sm font-bold text-foreground">
            {t('calculator.selected_list_title')}
          </h3>
          <span className="rounded-full bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-primary whitespace-nowrap">
            {activeOfTotalText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onResetDefaults && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetDefaults}
              className="h-7 gap-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              {t('calculator.reset_defaults_btn')}
            </Button>
          )}
          {onClearAll && appliances.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearAll}
              className="h-7 gap-1 text-[11px] text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3 w-3" />
              {t('calculator.clear_all_btn')}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddCustomAppliance}
            className="h-7 gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            <Plus className="h-3 w-3" />
            {t('calculator.add_custom_load_btn')}
          </Button>
        </div>
      </div>

      {/* Appliance Items */}
      {appliances.length === 0 ? (
        <div
          data-testid="selected-appliances-empty"
          className="rounded-xl border border-dashed border-border bg-surface-subtle/60 p-6 text-center space-y-2"
        >
          <AlertCircle className="mx-auto h-6 w-6 text-amber-500" />
          <p className="text-xs font-semibold text-foreground">{t('calculator.empty_selected_title')}</p>
          <p className="text-[11px] text-muted-foreground">
            {t('calculator.empty_selected_desc')}
          </p>
          {onResetDefaults && (
            <Button type="button" variant="outline" size="sm" onClick={onResetDefaults} className="mt-1 h-7 text-xs gap-1">
              <RotateCcw className="h-3 w-3" />
              {t('calculator.reset_defaults_btn')}
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pe-1">
          {appliances.map((app) => {
            const isItemActive = app.isActive !== false;
            const itemEnergyWh = isItemActive
              ? Math.round(app.power_w * app.quantity * app.usage_hours)
              : 0;
            const itemEnergyKwh = (itemEnergyWh / 1000).toFixed(2);
            const isSelected = activeApplianceId === app.id;

            const catalogItem = app.catalogId
              ? catalogAppliances.find((c) => c.id === app.catalogId)
              : undefined;
            const hasVariants = Boolean(catalogItem?.variants && catalogItem.variants.length > 0);
            const isCatalogLinked = Boolean(app.catalogId) && !app.custom_power_allowed;

            const minH = Math.max(0.1, Number(app.min_hours ?? 0.1));
            const maxH = Math.min(24, Number(app.max_hours ?? 24));
            const isHoursOverridden =
              app.default_hours !== undefined && Math.abs(app.usage_hours - app.default_hours) > 0.05;

            return (
              <div
                key={app.id}
                onClick={() => onSelectAppliance?.(app.id)}
                className={`relative flex flex-col gap-3 rounded-xl border p-3.5 transition-all cursor-pointer ${
                  !isItemActive
                    ? 'border-border/60 bg-muted/30 opacity-70'
                    : isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border bg-card hover:border-border/80 hover:bg-surface-subtle/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground">
                        {app.categoryName}
                      </span>
                      {app.variantName && !hasVariants && (
                        <span className="rounded bg-surface-subtle px-1.5 py-0.2 text-[10px] font-mono text-primary border border-border/50">
                          {app.variantName}
                        </span>
                      )}
                      {app.isLegacySnapshot && (
                        <span className="rounded bg-amber-500/10 px-1.5 py-0.2 text-[10px] font-medium text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          {t('calculator.legacy_snapshot_badge')}
                        </span>
                      )}
                      {!isItemActive && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          {t('calculator.inactive_badge')}
                        </span>
                      )}
                    </div>
                    <h4 className="font-heading text-xs font-bold text-foreground truncate">
                      {app.name}
                    </h4>

                    {hasVariants && catalogItem && (
                      <div className="pt-1 max-w-[240px]" onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={app.variantId || catalogItem.variants[0]?.id}
                          onValueChange={(val) => {
                            if (val) handleVariantChange(app, catalogItem, val);
                          }}
                        >
                          <SelectTrigger
                            aria-label={t('calculator.select_model_for').replace('{name}', app.name)}
                            className="h-7 text-[11px] bg-background"
                          >
                            <SelectValue placeholder={t('calculator.select_model_power')} />
                          </SelectTrigger>
                          <SelectContent className="max-h-52">
                            {catalogItem.variants.map((v) => (
                              <SelectItem key={v.id} value={v.id}>
                                {getVariantLabel(v)} {v.power_w !== null ? `(${v.power_w}W)` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="text-end me-1">
                      <div className="font-mono text-xs font-bold text-primary tabular-nums-tech" dir="ltr">
                        {itemEnergyWh.toLocaleString('en-US')} Wh/d
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                        ({itemEnergyKwh} kWh/day)
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={isItemActive ? t('calculator.deactivate_appliance') : t('calculator.activate_appliance')}
                      title={isItemActive ? t('calculator.deactivate_appliance_title') : t('calculator.activate_appliance')}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateAppliance(app.id, { isActive: !isItemActive });
                      }}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                        isItemActive
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      aria-label={t('calculator.remove_this_appliance')}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveAppliance(app.id);
                      }}
                      title={t('calculator.remove_this_appliance')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Bottom Row: Controls */}
                <div className="grid grid-cols-12 items-center gap-3 border-t border-border/40 pt-2.5">
                  <div className="col-span-12 sm:col-span-4 flex items-center justify-between gap-1 rounded-lg border border-border bg-background px-1 py-0.5">
                    <button
                      type="button"
                      aria-label={t('calculator.decrease_qty')}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuantityChange(app.id, app.quantity, -1);
                      }}
                      className="inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded text-muted-foreground hover:bg-surface-subtle"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-muted-foreground">{t('calculator.qty_label')}</span>
                      <Input
                        type="number"
                        min="1"
                        aria-label={t('calculator.quantity')}
                        value={app.quantity}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val) && val >= 1) {
                            onUpdateAppliance(app.id, { quantity: val });
                          }
                        }}
                        className="h-7 w-12 border-none bg-transparent p-0 text-center font-mono text-xs font-bold shadow-none"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={t('calculator.increase_qty')}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuantityChange(app.id, app.quantity, 1);
                      }}
                      className="inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded text-muted-foreground hover:bg-surface-subtle"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Hours per Day */}
                  <div className="col-span-12 sm:col-span-5 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">{t('calculator.usage_hours_label')}</span>
                      <div className="flex items-center gap-1.5">
                        {isHoursOverridden && app.default_hours !== undefined && (
                          <button
                            type="button"
                            title={t('calculator.reset_to_default_title').replace('{hours}', String(app.default_hours))}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleHoursChange(app, app.default_hours!);
                            }}
                            className="inline-flex items-center gap-0.5 rounded bg-surface-subtle px-1 py-0.5 text-[10px] text-primary hover:bg-primary/10"
                          >
                            <RotateCcw className="h-2.5 w-2.5" />
                            <span>{t('calculator.reset_to_default')}</span>
                          </button>
                        )}
                        <span className="font-mono font-bold text-foreground" dir="ltr">
                          {app.usage_hours} {t('calculator.hours_unit')}
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      aria-label={t('calculator.usage_hours_aria').replace('{name}', app.name)}
                      value={app.usage_hours}
                      min={minH}
                      max={maxH}
                      step="0.1"
                      onChange={(e) => handleHoursChange(app, parseFloat(e.target.value) || minH)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full accent-primary h-2 cursor-pointer bg-surface-subtle rounded-lg"
                    />
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground" dir="ltr">
                      <span>{minH}h</span>
                      <span className="text-[9px]">{t('calculator.allowed_range_short')}</span>
                      <span>{maxH}h</span>
                    </div>
                  </div>

                  {/* Power Rating in Watts */}
                  <div className="col-span-12 sm:col-span-3 flex items-center justify-end gap-1.5">
                    <span className="text-[11px] text-muted-foreground">{t('calculator.power_label')}</span>
                    {isCatalogLinked ? (
                      <span
                        title={t('calculator.catalog_power_tooltip')}
                        className="inline-flex h-7 items-center rounded-md border border-border bg-surface-subtle px-2.5 font-mono text-xs font-bold text-foreground"
                        dir="ltr"
                      >
                        {app.power_w} W
                      </span>
                    ) : (
                      <>
                        <Input
                          type="number"
                          min="1"
                          aria-label={t('calculator.power_w')}
                          value={app.power_w}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handlePowerChange(app.id, e.target.value)}
                          className="h-7 w-20 bg-background text-center font-mono text-xs font-bold"
                        />
                        <span className="font-mono text-xs text-muted-foreground">W</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
