'use client';

import React, { useState, useMemo } from 'react';
import { useLocale } from '@/i18n';
import type { ApplianceItem, ApplianceCategoryItem, ApplianceVariantItem } from '@/api/calculator';
import {
  getLocalizedApplianceName,
  getLocalizedCategoryLabel,
  getLocalizedVariantLabel,
} from './catalog-i18n';
import type { ApplianceIconKey, SelectedAppliance, BuildingZoneKey } from './types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Search,
  Plus,
  Zap,
  Clock,
  Layers,
  Lightbulb,
  Refrigerator,
  Fan,
  Tv,
  Laptop,
  Coffee,
  Activity,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';

interface ApplianceCatalogGridProps {
  catalogAppliances: ApplianceItem[];
  categories: ApplianceCategoryItem[];
  selectedAppliances?: SelectedAppliance[];
  onAddAppliance: (appliance: SelectedAppliance) => void;
}

function getCategoryIcon(slug: string) {
  switch (slug) {
    case 'lighting':
      return Lightbulb;
    case 'refrigeration':
      return Refrigerator;
    case 'cooling-heating':
      return Fan;
    case 'display-audio':
      return Tv;
    case 'computers-it':
      return Laptop;
    case 'kitchen-home':
      return Coffee;
    case 'pumps-machinery':
      return Activity;
    default:
      return Zap;
  }
}

function resolveApplianceMeta(app: ApplianceItem): { iconKey: ApplianceIconKey; zone: BuildingZoneKey } {
  const iconStr = (app.icon || '').toLowerCase();
  const catSlug = (app.category_detail?.slug || '').toLowerCase();
  const name = app.name.toLowerCase();

  if (iconStr === 'lighting' || catSlug.includes('light') || name.includes('لامپ') || name.includes('روشنایی')) {
    return { iconKey: 'lighting', zone: 'living' };
  }
  if (iconStr === 'refrigerator' || catSlug.includes('refrig') || name.includes('یخچال') || name.includes('فریزر')) {
    return { iconKey: 'refrigerator', zone: 'kitchen' };
  }
  if (iconStr === 'tv' || catSlug.includes('display') || name.includes('تلویزیون') || name.includes('صوتی')) {
    return { iconKey: 'tv', zone: 'living' };
  }
  if (iconStr === 'ac' || name.includes('اسپلیت') || name.includes('گازی')) {
    return { iconKey: 'ac', zone: 'climate' };
  }
  if (iconStr === 'cooler' || name.includes('آبی')) {
    return { iconKey: 'cooler', zone: 'climate' };
  }
  if (iconStr === 'computer' || catSlug.includes('computer') || name.includes('رایانه') || name.includes('لپ‌تاپ') || name.includes('مودم')) {
    return { iconKey: 'computer', zone: 'living' };
  }
  if (iconStr === 'kettle' || name.includes('کتری') || name.includes('چای')) {
    return { iconKey: 'kettle', zone: 'kitchen' };
  }
  if (iconStr === 'microwave' || name.includes('مایکروویو') || name.includes('ماکروفر')) {
    return { iconKey: 'microwave', zone: 'kitchen' };
  }
  if (iconStr === 'pump' || catSlug.includes('pump') || name.includes('پمپ')) {
    return { iconKey: 'pump', zone: 'utility' };
  }

  return { iconKey: 'generic', zone: 'living' };
}

let instanceCounter = 0;
function createApplianceInstanceId(appId: string): string {
  instanceCounter += 1;
  return `${appId}-${instanceCounter}`;
}

export function ApplianceCatalogGrid({
  catalogAppliances,
  categories,
  selectedAppliances = [],
  onAddAppliance,
}: ApplianceCatalogGridProps) {
  const { t, locale } = useLocale();
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const getAppName = (app: ApplianceItem) => getLocalizedApplianceName(app, locale);

  const getCategoryName = (cat: ApplianceCategoryItem) =>
    getLocalizedCategoryLabel(cat, cat.name, locale);

  const getAppCategoryLabel = (app: ApplianceItem) =>
    getLocalizedCategoryLabel(app.category_detail, app.effective_category, locale);

  const getVariantLabel = (v: ApplianceVariantItem) => getLocalizedVariantLabel(v, locale);

  const filteredAppliances = useMemo(() => {
    return catalogAppliances.filter((item) => {
      if (selectedCategorySlug !== 'ALL') {
        const itemCatSlug = item.category_detail?.slug || '';
        if (itemCatSlug !== selectedCategorySlug) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesEn = (item.name_en || '').toLowerCase().includes(q);
        const matchesVariants = item.variants?.some(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            (v.name_en || '').toLowerCase().includes(q) ||
            (v.model_identifier || '').toLowerCase().includes(q)
        );
        if (!matchesName && !matchesEn && !matchesVariants) return false;
      }

      return true;
    });
  }, [catalogAppliances, selectedCategorySlug, searchQuery]);

  const handleAdd = (app: ApplianceItem) => {
    const chosenVariantId = selectedVariants[app.id];
    let chosenVariant: ApplianceVariantItem | undefined;
    if (chosenVariantId) {
      chosenVariant = app.variants?.find((v) => v.id === chosenVariantId);
    } else if (app.variants && app.variants.length > 0) {
      chosenVariant = app.variants[0];
    }

    const { iconKey, zone } = resolveApplianceMeta(app);

    const power =
      chosenVariant && chosenVariant.power_w !== null
        ? Number(chosenVariant.power_w)
        : app.default_power_w !== null
          ? Number(app.default_power_w)
          : 100;

    const hours =
      chosenVariant && chosenVariant.default_daily_hours !== null
        ? Number(chosenVariant.default_daily_hours)
        : app.default_daily_hours !== null
          ? Number(app.default_daily_hours)
          : 5;

    const quantity = chosenVariant?.default_quantity
      ? Number(chosenVariant.default_quantity)
      : app.default_quantity
        ? Number(app.default_quantity)
        : 1;

    const rawMin = chosenVariant?.min_daily_hours ?? app.min_daily_hours;
    const rawMax = chosenVariant?.max_daily_hours ?? app.max_daily_hours;
    const minHours = rawMin !== null && rawMin !== undefined ? Math.max(0.1, Number(rawMin)) : 0.1;
    const maxHours = rawMax !== null && rawMax !== undefined ? Math.min(24, Number(rawMax)) : 24;
    const safeHours = Math.min(maxHours, Math.max(minHours, hours > 0 ? hours : 5));

    const localizedName = getAppName(app);
    const localizedVariant = chosenVariant ? getVariantLabel(chosenVariant) : undefined;

    const newItem: SelectedAppliance = {
      id: createApplianceInstanceId(app.id),
      catalogId: app.id,
      variantId: chosenVariant?.id,
      name: localizedName,
      variantName: localizedVariant,
      categorySlug: app.category_detail?.slug || 'other',
      categoryName: getAppCategoryLabel(app),
      icon: iconKey,
      power_w: power,
      quantity: quantity > 0 ? quantity : 1,
      usage_hours: safeHours,
      default_hours: safeHours,
      min_hours: minHours,
      max_hours: maxHours,
      isActive: true,
      zone,
    };

    onAddAppliance(newItem);
    setRecentlyAddedId(app.id);
    setTimeout(() => setRecentlyAddedId(null), 1500);

    const displayTag = `${newItem.name} (${newItem.variantName || `${power}W`})`;
    toast.success(t('calculator.added_to_building_toast').replace('{name}', displayTag));
  };

  return (
    <div className="space-y-4">
      {/* Category Tabs Pill Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setSelectedCategorySlug('ALL')}
          className={`flex items-center gap-1.5 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
            selectedCategorySlug === 'ALL'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-surface-subtle text-muted-foreground hover:bg-surface-subtle/80 hover:text-foreground'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{t('calculator.all_categories')}</span>
          <span className="ms-1 rounded-full bg-white/20 dark:bg-black/20 px-1.5 py-0.2 text-[10px] font-mono">
            {catalogAppliances.length}
          </span>
        </button>

        {categories.map((cat) => {
          const Icon = getCategoryIcon(cat.slug);
          const count = catalogAppliances.filter((a) => a.category_detail?.slug === cat.slug).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategorySlug(cat.slug)}
              className={`flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                selectedCategorySlug === cat.slug
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-surface-subtle text-muted-foreground hover:bg-surface-subtle/80 hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{getCategoryName(cat)}</span>
              {count > 0 && (
                <span className="ms-0.5 rounded-full bg-black/10 dark:bg-white/10 px-1.5 py-0.2 text-[10px] font-mono">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={t('calculator.catalog_search_placeholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-9 ps-9 text-xs bg-background"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute end-3 top-2.5 text-xs text-muted-foreground hover:text-foreground"
          >
            {t('calculator.clear_search')}
          </button>
        )}
      </div>

      {/* Appliances Cards Grid */}
      {filteredAppliances.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-subtle/50 p-8 text-center">
          <p className="text-xs text-muted-foreground">{t('calculator.no_catalog_match')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-[500px] overflow-y-auto pe-1">
          {filteredAppliances.map((app) => {
            const hasVariants = app.variants && app.variants.length > 0;
            const chosenVariantId = selectedVariants[app.id] || (hasVariants ? app.variants[0].id : '');
            const chosenVariant = app.variants?.find((v) => v.id === chosenVariantId);

            const displayPower =
              chosenVariant && chosenVariant.power_w !== null
                ? chosenVariant.power_w
                : app.default_power_w !== null
                  ? app.default_power_w
                  : '-';

            const displayHours =
              chosenVariant && chosenVariant.default_daily_hours !== null
                ? chosenVariant.default_daily_hours
                : app.default_daily_hours !== null
                  ? app.default_daily_hours
                  : '-';

            const isJustAdded = recentlyAddedId === app.id;
            const inBuildingCount = selectedAppliances
              .filter((s) => s.catalogId === app.id && s.isActive !== false)
              .reduce((sum, s) => sum + (s.quantity || 1), 0);

            const rawMin = chosenVariant?.min_daily_hours ?? app.min_daily_hours;
            const rawMax = chosenVariant?.max_daily_hours ?? app.max_daily_hours;
            const minH = rawMin !== null && rawMin !== undefined ? Number(rawMin) : 0;
            const maxH = rawMax !== null && rawMax !== undefined ? Number(rawMax) : 24;
            const hasCustomHoursRange = minH > 0 || maxH < 24;

            return (
              <div
                key={app.id}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-1.5">
                    <div>
                      <span className="text-[10px] text-muted-foreground">
                        {getAppCategoryLabel(app)}
                      </span>
                      <h4 className="font-heading text-xs font-bold text-foreground">
                        {getAppName(app)}
                      </h4>
                    </div>
                    {locale !== 'en' && app.name_en && (
                      <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                        {app.name_en}
                      </span>
                    )}
                  </div>

                  {hasVariants && (
                    <div className="mt-2.5">
                      <Select
                        value={chosenVariantId}
                        onValueChange={(val) => {
                          if (val) {
                            setSelectedVariants((prev) => ({ ...prev, [app.id]: val }));
                          }
                        }}
                      >
                        <SelectTrigger className="h-7 text-[11px] bg-background">
                          <SelectValue placeholder={t('calculator.select_variant_placeholder')} />
                        </SelectTrigger>
                        <SelectContent className="max-h-52">
                          {app.variants.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {getVariantLabel(v)} {v.power_w ? `(${v.power_w}W)` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <div className="flex items-center gap-1 rounded bg-brand-soft/70 px-2 py-0.5 text-primary" title={t('calculator.admin_power_title')}>
                      <Zap className="h-3 w-3 shrink-0" />
                      <span className="font-mono font-bold" dir="ltr">{displayPower} W</span>
                    </div>
                    <div className="flex items-center gap-1 rounded bg-surface-subtle px-2 py-0.5 text-muted-foreground" title={t('calculator.default_hours_title')}>
                      <Clock className="h-3 w-3 shrink-0" />
                      <span className="font-mono" dir="ltr">{displayHours} h/d</span>
                    </div>
                    {inBuildingCount > 0 && (
                      <div className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                        {t('calculator.in_building_prefix')} ×{inBuildingCount}
                      </div>
                    )}
                  </div>

                  {hasCustomHoursRange && (
                    <p className="mt-1.5 text-[10px] text-muted-foreground">
                      {t('calculator.allowed_hours_range')} <span className="font-mono" dir="ltr">{minH}–{maxH} h/d</span>
                    </p>
                  )}

                  {locale === 'fa' && app.description && (
                    <p className="mt-1.5 line-clamp-1 text-[11px] text-muted-foreground">
                      {app.description}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleAdd(app)}
                  className={`mt-3 h-8 w-full gap-1.5 text-xs font-semibold transition-all ${
                    isJustAdded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-primary text-primary-foreground hover:bg-brand-strong'
                  }`}
                >
                  {isJustAdded ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      {t('calculator.added_badge')}
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      {t('calculator.add_to_building')}
                    </>
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
