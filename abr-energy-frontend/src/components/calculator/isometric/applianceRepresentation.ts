import type { ApplianceItem, ApplianceVariantItem, CalculationHistoryDetail } from '@/api/calculator';
import type { Locale } from '@/i18n';
import {
  getLocalizedApplianceName,
  getLocalizedCategoryLabel,
  getLocalizedVariantLabel,
} from '../catalog-i18n';
import type { ApplianceIconKey, BuildingZoneKey, SelectedAppliance } from '../types';

export interface ApplianceRepresentation {
  iconKey: ApplianceIconKey;
  zone: BuildingZoneKey;
  representationId: string;
  resolutionSource: 'catalog-icon' | 'category-slug' | 'variant-hint' | 'keyword-fallback' | 'default-fallback';
  isFallback: boolean;
}

const ICON_REPRESENTATION_MAP: Record<string, { iconKey: ApplianceIconKey; zone: BuildingZoneKey; representationId: string }> = {
  lighting: { iconKey: 'lighting', zone: 'living', representationId: 'rep-lighting' },
  light: { iconKey: 'lighting', zone: 'living', representationId: 'rep-lighting' },
  lamp: { iconKey: 'lighting', zone: 'living', representationId: 'rep-lighting' },
  lightbulb: { iconKey: 'lighting', zone: 'living', representationId: 'rep-lighting' },
  refrigerator: { iconKey: 'refrigerator', zone: 'kitchen', representationId: 'rep-refrigerator' },
  fridge: { iconKey: 'refrigerator', zone: 'kitchen', representationId: 'rep-refrigerator' },
  freezer: { iconKey: 'refrigerator', zone: 'kitchen', representationId: 'rep-refrigerator' },
  tv: { iconKey: 'tv', zone: 'living', representationId: 'rep-tv' },
  television: { iconKey: 'tv', zone: 'living', representationId: 'rep-tv' },
  display: { iconKey: 'tv', zone: 'living', representationId: 'rep-tv' },
  ac: { iconKey: 'ac', zone: 'climate', representationId: 'rep-ac' },
  air_conditioner: { iconKey: 'ac', zone: 'climate', representationId: 'rep-ac' },
  split: { iconKey: 'ac', zone: 'climate', representationId: 'rep-ac' },
  cooler: { iconKey: 'cooler', zone: 'climate', representationId: 'rep-cooler' },
  evaporative_cooler: { iconKey: 'cooler', zone: 'climate', representationId: 'rep-cooler' },
  fan: { iconKey: 'fan', zone: 'climate', representationId: 'rep-fan' },
  computer: { iconKey: 'computer', zone: 'living', representationId: 'rep-computer' },
  laptop: { iconKey: 'computer', zone: 'living', representationId: 'rep-computer' },
  pc: { iconKey: 'computer', zone: 'living', representationId: 'rep-computer' },
  kettle: { iconKey: 'kettle', zone: 'kitchen', representationId: 'rep-kettle' },
  coffee: { iconKey: 'kettle', zone: 'kitchen', representationId: 'rep-kettle' },
  microwave: { iconKey: 'microwave', zone: 'kitchen', representationId: 'rep-microwave' },
  washing_machine: { iconKey: 'washing_machine', zone: 'utility', representationId: 'rep-washing-machine' },
  washer: { iconKey: 'washing_machine', zone: 'utility', representationId: 'rep-washing-machine' },
  pump: { iconKey: 'pump', zone: 'utility', representationId: 'rep-pump' },
  water_pump: { iconKey: 'pump', zone: 'utility', representationId: 'rep-pump' },
};

const CATEGORY_REPRESENTATION_MAP: Record<string, { iconKey: ApplianceIconKey; zone: BuildingZoneKey; representationId: string }> = {
  lighting: { iconKey: 'lighting', zone: 'living', representationId: 'rep-lighting' },
  refrigeration: { iconKey: 'refrigerator', zone: 'kitchen', representationId: 'rep-refrigerator' },
  'display-audio': { iconKey: 'tv', zone: 'living', representationId: 'rep-tv' },
  'computers-it': { iconKey: 'computer', zone: 'living', representationId: 'rep-computer' },
  'pumps-machinery': { iconKey: 'pump', zone: 'utility', representationId: 'rep-pump' },
  'cooling-heating': { iconKey: 'ac', zone: 'climate', representationId: 'rep-ac' },
  'kitchen-home': { iconKey: 'kettle', zone: 'kitchen', representationId: 'rep-kettle' },
};

const KEYWORD_FALLBACK_RULES: Array<{
  keywords: string[];
  iconKey: ApplianceIconKey;
  zone: BuildingZoneKey;
  representationId: string;
}> = [
  {
    keywords: ['لباسشویی', 'washing machine', 'washer', 'غسالة', 'غساله'],
    iconKey: 'washing_machine',
    zone: 'utility',
    representationId: 'rep-washing-machine',
  },
  {
    keywords: ['تلویزیون', 'television', 'tv', 'تلفاز', 'تلفزيون', 'صوتی و تصویری'],
    iconKey: 'tv',
    zone: 'living',
    representationId: 'rep-tv',
  },
  {
    keywords: ['یخچال', 'فریزر', 'refrigerator', 'fridge', 'freezer', 'ثلاجة', 'ثلاجه', 'مجمد'],
    iconKey: 'refrigerator',
    zone: 'kitchen',
    representationId: 'rep-refrigerator',
  },
  {
    keywords: ['لامپ', 'روشنایی', 'lighting', 'light', 'lamp', 'bulb', 'led', 'إضاءة', 'اضاءة', 'مصباح'],
    iconKey: 'lighting',
    zone: 'living',
    representationId: 'rep-lighting',
  },
  {
    keywords: ['کولر گازی', 'اسپلیت', 'air conditioner', 'split', 'btu', 'مكيف', 'سبليت'],
    iconKey: 'ac',
    zone: 'climate',
    representationId: 'rep-ac',
  },
  {
    keywords: ['کولر آبی', 'evaporative', 'cooler', 'cfm', 'مبرد هواء'],
    iconKey: 'cooler',
    zone: 'climate',
    representationId: 'rep-cooler',
  },
  {
    keywords: ['پنکه', 'هواکش', 'fan', 'مروحة', 'مروحه'],
    iconKey: 'fan',
    zone: 'climate',
    representationId: 'rep-fan',
  },
  {
    keywords: ['رایانه', 'کامپیوتر', 'لپ‌تاپ', 'لپ تاپ', 'مودم', 'computer', 'laptop', 'desktop', 'modem', 'router', 'حاسوب', 'كمبيوتر'],
    iconKey: 'computer',
    zone: 'living',
    representationId: 'rep-computer',
  },
  {
    keywords: ['مایکروویو', 'ماکروفر', 'microwave', 'ميكروويف'],
    iconKey: 'microwave',
    zone: 'kitchen',
    representationId: 'rep-microwave',
  },
  {
    keywords: ['کتری', 'چای‌ساز', 'چای ساز', 'سماور', 'kettle', 'tea maker', 'غلاية'],
    iconKey: 'kettle',
    zone: 'kitchen',
    representationId: 'rep-kettle',
  },
  {
    keywords: ['پمپ', 'pump', 'مضخة', 'مضخه'],
    iconKey: 'pump',
    zone: 'utility',
    representationId: 'rep-pump',
  },
];

export interface RepresentationLookupInput {
  icon?: string | null;
  categorySlug?: string | null;
  variantModel?: string | null;
  variantName?: string | null;
  name?: string | null;
  nameEn?: string | null;
  nameAr?: string | null;
  preferredZone?: BuildingZoneKey;
}

/**
 * Centralized representation resolver:
 * 1. Stable catalog `icon` field
 * 2. Stable `categorySlug` (with sub-disambiguation for cooling-heating & kitchen-home)
 * 3. Variant model/name hint
 * 4. Multilingual keyword fallback (only when stable identifiers are missing)
 * 5. Generic fallback
 */
export function resolveApplianceRepresentation(input: RepresentationLookupInput): ApplianceRepresentation {
  const iconNorm = (input.icon || '').trim().toLowerCase();
  if (iconNorm && iconNorm !== 'generic' && ICON_REPRESENTATION_MAP[iconNorm]) {
    const mapped = ICON_REPRESENTATION_MAP[iconNorm];
    return {
      ...mapped,
      zone: input.preferredZone || mapped.zone,
      resolutionSource: 'catalog-icon',
      isFallback: false,
    };
  }

  const catNorm = (input.categorySlug || '').trim().toLowerCase();
  const variantHint = `${input.variantModel || ''} ${input.variantName || ''}`.trim().toLowerCase();
  const textPool = `${input.name || ''} ${input.nameEn || ''} ${input.nameAr || ''} ${variantHint}`.trim().toLowerCase();

  // Disambiguate multi-type categories before falling back to category default
  if (catNorm === 'cooling-heating') {
    if (textPool.includes('آبی') || textPool.includes('cooler') || textPool.includes('cfm') || textPool.includes('مبرد')) {
      return {
        iconKey: 'cooler',
        zone: input.preferredZone || 'climate',
        representationId: 'rep-cooler',
        resolutionSource: 'category-slug',
        isFallback: false,
      };
    }
    if (textPool.includes('پنکه') || textPool.includes('fan') || textPool.includes('مروحة')) {
      return {
        iconKey: 'fan',
        zone: input.preferredZone || 'climate',
        representationId: 'rep-fan',
        resolutionSource: 'category-slug',
        isFallback: false,
      };
    }
    return {
      iconKey: 'ac',
      zone: input.preferredZone || 'climate',
      representationId: 'rep-ac',
      resolutionSource: 'category-slug',
      isFallback: false,
    };
  }

  if (catNorm === 'kitchen-home') {
    if (textPool.includes('مایکرو') || textPool.includes('ماکرو') || textPool.includes('microwave') || textPool.includes('ميكروويف')) {
      return {
        iconKey: 'microwave',
        zone: input.preferredZone || 'kitchen',
        representationId: 'rep-microwave',
        resolutionSource: 'category-slug',
        isFallback: false,
      };
    }
    if (textPool.includes('لباسشویی') || textPool.includes('washing') || textPool.includes('washer') || textPool.includes('غسالة')) {
      return {
        iconKey: 'washing_machine',
        zone: input.preferredZone || 'utility',
        representationId: 'rep-washing-machine',
        resolutionSource: 'category-slug',
        isFallback: false,
      };
    }
    return {
      iconKey: 'kettle',
      zone: input.preferredZone || 'kitchen',
      representationId: 'rep-kettle',
      resolutionSource: 'category-slug',
      isFallback: false,
    };
  }

  if (catNorm && CATEGORY_REPRESENTATION_MAP[catNorm]) {
    const mapped = CATEGORY_REPRESENTATION_MAP[catNorm];
    return {
      ...mapped,
      zone: input.preferredZone || mapped.zone,
      resolutionSource: 'category-slug',
      isFallback: false,
    };
  }

  if (variantHint) {
    for (const rule of KEYWORD_FALLBACK_RULES) {
      if (rule.keywords.some((kw) => variantHint.includes(kw))) {
        return {
          iconKey: rule.iconKey,
          zone: input.preferredZone || rule.zone,
          representationId: rule.representationId,
          resolutionSource: 'variant-hint',
          isFallback: false,
        };
      }
    }
  }

  if (textPool) {
    for (const rule of KEYWORD_FALLBACK_RULES) {
      if (rule.keywords.some((kw) => textPool.includes(kw))) {
        return {
          iconKey: rule.iconKey,
          zone: input.preferredZone || rule.zone,
          representationId: rule.representationId,
          resolutionSource: 'keyword-fallback',
          isFallback: true,
        };
      }
    }
  }

  return {
    iconKey: 'generic',
    zone: input.preferredZone || 'living',
    representationId: 'rep-generic',
    resolutionSource: 'default-fallback',
    isFallback: true,
  };
}

export function resolveCatalogApplianceMeta(
  app: ApplianceItem,
  variant?: ApplianceVariantItem | null,
): { iconKey: ApplianceIconKey; zone: BuildingZoneKey } {
  const rep = resolveApplianceRepresentation({
    icon: app.icon,
    categorySlug: app.category_detail?.slug,
    variantModel: variant?.model_identifier,
    variantName: variant?.name,
    name: app.name,
    nameEn: app.name_en,
    nameAr: app.name_ar,
  });
  return { iconKey: rep.iconKey, zone: rep.zone };
}

/**
 * Extract base name and parenthesized variant name from legacy combined strings
 * such as "تلویزیون و صوتی (تلویزیون LED ۴۳ اینچ)".
 */
function splitCombinedSnapshotName(rawName: string): { baseName: string; variantName?: string } {
  const trimmed = (rawName || '').trim();
  const match = trimmed.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  if (match && match[1] && match[2]) {
    return { baseName: match[1].trim(), variantName: match[2].trim() };
  }
  return { baseName: trimmed };
}

function getLocalizedSnapshotCategory(
  item: CalculationHistoryDetail['appliances'][number],
  locale: Locale,
): string {
  if (locale === 'en' && item.category_name_en) return item.category_name_en;
  if (locale === 'ar' && item.category_name_ar) return item.category_name_ar;
  return item.category_name || item.category_name_en || '';
}

function getLocalizedSnapshotApplianceName(
  item: CalculationHistoryDetail['appliances'][number],
  locale: Locale,
  fallbackName: string,
): string {
  if (locale === 'en' && item.appliance_name_en) return item.appliance_name_en;
  if (locale === 'ar' && item.appliance_name_ar) return item.appliance_name_ar;
  return item.appliance_name || fallbackName;
}

function getLocalizedSnapshotVariantName(
  item: CalculationHistoryDetail['appliances'][number],
  locale: Locale,
  fallbackVariant?: string,
): string | undefined {
  if (locale === 'en' && item.variant_name_en) return item.variant_name_en;
  if (locale === 'ar' && item.variant_name_ar) return item.variant_name_ar;
  return item.variant_name || fallbackVariant;
}

/**
 * Restore CalculationHistory appliances into unified SelectedAppliance[] state.
 * Preserves exact snapshot quantities, hours, power, and handles:
 * - Active catalog appliances & variants
 * - Inactive or deleted catalog items (as editable legacy snapshot items)
 * - Custom user appliances
 * - Old snapshots missing newer metadata fields
 */
export function restoreAppliancesFromHistory(
  histAppliances: CalculationHistoryDetail['appliances'],
  catalogAppliances: ApplianceItem[],
  locale: Locale = 'fa',
): SelectedAppliance[] {
  if (!Array.isArray(histAppliances)) return [];

  return histAppliances.map((item, idx) => {
    const { baseName, variantName: parsedVariantName } = splitCombinedSnapshotName(item.name);
    const qty = Math.max(1, Number(item.quantity) || 1);
    const hours = Math.min(24, Math.max(0.1, Number(item.usage_hours) || 1));
    const powerW = Math.max(1, Number(item.power_w) || 100);

    if (item.is_custom) {
      const rep = resolveApplianceRepresentation({
        icon: item.icon,
        categorySlug: item.category_slug,
        name: baseName,
        variantName: parsedVariantName,
      });
      return {
        id: `edit-${idx + 1}`,
        name: baseName,
        variantName: parsedVariantName,
        categorySlug: item.category_slug || 'other',
        categoryName: getLocalizedSnapshotCategory(item, locale),
        icon: rep.iconKey,
        power_w: powerW,
        quantity: qty,
        usage_hours: hours,
        default_hours: hours,
        min_hours: 0.1,
        max_hours: 24,
        isActive: true,
        custom_power_allowed: true,
        zone: rep.zone,
      };
    }

    // 1. Match against active catalog by stable ID first, then fallback by name
    const catalogMatch = item.appliance_id
      ? catalogAppliances.find((c) => c.id === item.appliance_id)
      : catalogAppliances.find(
          (c) =>
            c.name === baseName ||
            c.name === item.name ||
            (c.name_en && (c.name_en === baseName || c.name_en === item.name)) ||
            (c.name_ar && (c.name_ar === baseName || c.name_ar === item.name)),
        );

    if (catalogMatch) {
      const variantMatch = item.variant_id
        ? catalogMatch.variants?.find((v) => v.id === item.variant_id)
        : parsedVariantName
          ? catalogMatch.variants?.find(
              (v) =>
                v.name === parsedVariantName ||
                v.name_en === parsedVariantName ||
                v.name_ar === parsedVariantName ||
                v.model_identifier === parsedVariantName,
            )
          : undefined;

      // If snapshot had a variant_id that is no longer active in catalog, treat as legacy snapshot
      const variantDeactivated = Boolean(item.variant_id && !variantMatch);
      const rep = resolveApplianceRepresentation({
        icon: catalogMatch.icon || item.icon,
        categorySlug: catalogMatch.category_detail?.slug || item.category_slug,
        variantModel: variantMatch?.model_identifier,
        variantName: variantMatch?.name || parsedVariantName,
        name: catalogMatch.name,
        nameEn: catalogMatch.name_en,
        nameAr: catalogMatch.name_ar,
      });

      const rawMin = variantMatch?.min_daily_hours ?? catalogMatch.min_daily_hours ?? item.min_daily_hours;
      const rawMax = variantMatch?.max_daily_hours ?? catalogMatch.max_daily_hours ?? item.max_daily_hours;
      const minHours = rawMin !== null && rawMin !== undefined ? Math.max(0.1, Number(rawMin)) : 0.1;
      const maxHours = rawMax !== null && rawMax !== undefined ? Math.min(24, Number(rawMax)) : 24;

      return {
        id: `edit-${idx + 1}`,
        catalogId: variantDeactivated ? undefined : catalogMatch.id,
        variantId: variantDeactivated ? undefined : variantMatch?.id,
        name: getLocalizedApplianceName(catalogMatch, locale),
        variantName: variantMatch
          ? getLocalizedVariantLabel(variantMatch, locale)
          : getLocalizedSnapshotVariantName(item, locale, parsedVariantName),
        categorySlug: catalogMatch.category_detail?.slug || item.category_slug || 'other',
        categoryName: getLocalizedCategoryLabel(
          catalogMatch.category_detail,
          catalogMatch.effective_category,
          locale,
        ),
        icon: rep.iconKey,
        power_w: powerW,
        quantity: qty,
        usage_hours: Math.min(maxHours, Math.max(minHours, hours)),
        default_hours: hours,
        min_hours: minHours,
        max_hours: maxHours,
        isActive: true,
        custom_power_allowed: variantDeactivated,
        isLegacySnapshot: variantDeactivated,
        zone: rep.zone,
      };
    }

    // 2. Inactive, deleted, or pre-catalog legacy snapshot item
    const isCatalogInactiveOrDeleted =
      item.catalog_is_active === false ||
      item.variant_is_active === false ||
      (Boolean(item.appliance_id) && catalogAppliances.length > 0);

    const rep = resolveApplianceRepresentation({
      icon: item.icon,
      categorySlug: item.category_slug,
      variantName: item.variant_name || parsedVariantName,
      name: item.appliance_name || baseName,
      nameEn: item.appliance_name_en,
      nameAr: item.appliance_name_ar,
    });

    const minHours =
      item.min_daily_hours !== null && item.min_daily_hours !== undefined
        ? Math.max(0.1, Number(item.min_daily_hours))
        : 0.1;
    const maxHours =
      item.max_daily_hours !== null && item.max_daily_hours !== undefined
        ? Math.min(24, Number(item.max_daily_hours))
        : 24;

    return {
      id: `edit-${idx + 1}`,
      // If catalogAppliances hasn't loaded yet (length === 0) and backend didn't mark inactive, keep catalogId for later hydration
      catalogId: isCatalogInactiveOrDeleted ? undefined : item.appliance_id || undefined,
      variantId: isCatalogInactiveOrDeleted ? undefined : item.variant_id || undefined,
      name: getLocalizedSnapshotApplianceName(item, locale, baseName),
      variantName: getLocalizedSnapshotVariantName(item, locale, parsedVariantName),
      categorySlug: item.category_slug || 'other',
      categoryName: getLocalizedSnapshotCategory(item, locale),
      icon: rep.iconKey,
      power_w: powerW,
      quantity: qty,
      usage_hours: Math.min(maxHours, Math.max(minHours, hours)),
      default_hours: hours,
      min_hours: minHours,
      max_hours: maxHours,
      isActive: true,
      custom_power_allowed: isCatalogInactiveOrDeleted || !item.appliance_id,
      isLegacySnapshot: isCatalogInactiveOrDeleted,
      zone: rep.zone,
    };
  });
}
