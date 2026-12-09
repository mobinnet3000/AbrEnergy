'use client';

import React, { useState, useMemo } from 'react';
import { useLocale } from '@/i18n';
import type { ApplianceItem, ApplianceCategoryItem, ApplianceVariantItem } from '@/api/calculator';
import {
  getLocalizedApplianceName,
  getLocalizedCategoryLabel,
  getLocalizedVariantLabel,
} from './catalog-i18n';
import type { SelectedAppliance } from './types';
import { resolveCatalogApplianceMeta } from './isometric/applianceRepresentation';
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
  ChevronDown,
  ChevronUp,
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

function resolveApplianceMeta(app: ApplianceItem, variant?: ApplianceVariantItem | null) {
  return resolveCatalogApplianceMeta(app, variant);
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
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const toggleCategory = (slug: string) => {
    setExpandedCategories((prev) => ({ ...prev, [slug]: !(prev[slug] ?? false) }));
  };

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

    const { iconKey, zone } = resolveApplianceMeta(app, chosenVariant);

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

      {/* Appliances Accordion Grouped by Category */}
      {filteredAppliances.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-subtle/50 p-8 text-center">
          <p className="text-xs text-muted-foreground">{t('calculator.no_catalog_match')}</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pe-1">
          {(() => {
            const groups = new Map<string, { slug: string; label: string; items: ApplianceItem[] }>();
            filteredAppliances.forEach((app) => {
              const slug = app.category_detail?.slug || 'other';
              const label = getAppCategoryLabel(app);
              if (!groups.has(slug)) {
                groups.set(slug, { slug, label, items: [] });
              }
              groups.get(slug)!.items.push(app);
            });
            const groupList = Array.from(groups.values());
            const isSearching = Boolean(searchQuery.trim()) || selectedCategorySlug !== 'ALL';

            return groupList.map((group, idx) => {
              const Icon = getCategoryIcon(group.slug);
              const isExpanded = isSearching
                ? true
                : expandedCategories[group.slug] ?? idx === 0;

              return (
                <div
                  key={group.slug}
                  className="rounded-xl border border-border bg-card overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleCategory(group.slug)}
                    className="flex w-full items-center justify-between gap-2 bg-surface-subtle/60 px-3.5 py-2.5 text-start hover:bg-surface-subtle transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="h-4 w-4 shrink-0 text-primary" />
                      <span className="font-heading text-xs font-bold text-foreground truncate">
                        {group.label}
                      </span>
                      <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground border border-border">
                        {group.items.length}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="divide-y divide-border/70">
                      {group.items.map((app) => {
                        const hasVariants = app.variants && app.variants.length > 0;
                        const chosenVariantId =
                          selectedVariants[app.id] || (hasVariants ? app.variants[0].id : '');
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

                        return (
                          <div
                            key={app.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 hover:bg-surface-subtle/30 transition-colors"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-heading text-xs font-semibold text-foreground">
                                  {getAppName(app)}
                                </h4>
                                {inBuildingCount > 0 && (
                                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                    ×{inBuildingCount}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                <span className="inline-flex items-center gap-1 font-mono text-primary" dir="ltr">
                                  <Zap className="h-3 w-3 shrink-0" />
                                  {displayPower} W
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                                  <Clock className="h-3 w-3 shrink-0" />
                                  {displayHours} h/d
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {hasVariants && (
                                <Select
                                  value={chosenVariantId}
                                  onValueChange={(val) => {
                                    if (val) {
                                      setSelectedVariants((prev) => ({ ...prev, [app.id]: val }));
                                    }
                                  }}
                                >
                                  <SelectTrigger className="h-8 w-36 sm:w-44 text-[11px] bg-background">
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
                              )}

                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleAdd(app)}
                                className={`h-8 gap-1 px-3 text-xs font-semibold transition-all ${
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
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </div>
      )}
    </div>
  );
}
