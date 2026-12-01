import type {
  ApplianceCategoryItem,
  ApplianceItem,
  ApplianceVariantItem,
  SolarPanelItem,
} from '@/api/calculator';
import type { Locale } from '@/i18n';

const AR_CATEGORY_BY_SLUG: Record<string, string> = {
  lighting: 'الإضاءة',
  refrigeration: 'التبريد والثلاجات',
  'cooling-heating': 'التبريد والتكييف',
  'display-audio': 'الصوتيات والمرئيات',
  'office-it': 'الحاسوب والمكتب',
  kitchen: 'أجهزة المطبخ والمنزل',
  'pumps-machinery': 'المضخات والمعدات',
  other: 'متفرقات',
};

const AR_APPLIANCE_BY_FA: Record<string, string> = {
  'لامپ روشنایی': 'مصباح إضاءة',
  'یخچال و فریزر': 'ثلاجة ومجمد',
  'تلویزیون و صوتی': 'تلفاز وصوتيات',
  'کولر گازی (اسپلیت)': 'مكيف هواء (سبليت)',
  'کولر آبی': 'مبرد مياه صحراوي',
  'رایانه و لپ‌تاپ': 'حاسوب وحاسوب محمول',
  'چای‌ساز و کتری برقی': 'صانعة شاي وغلاية كهربائية',
  'مایکروویو و ماکروفر': 'ميكروويف وفرن كهربائي',
  'پمپ آب خانگی': 'مضخة مياه منزلية',
};

function clean(val?: string | null): string {
  return (val || '').trim();
}

function stripPersianCharactersFallback(fallbackEn: string | undefined, raw: string): string {
  const en = clean(fallbackEn);
  if (en) return en;
  if (/[\u0600-\u06FF]/.test(raw) && /[پچژگی]/.test(raw)) {
    return 'Model';
  }
  return raw;
}

export function getLocalizedApplianceName(app: ApplianceItem, locale: Locale): string {
  const fa = clean(app.name);
  const en = clean(app.name_en);
  const ar = clean(app.name_ar);

  if (locale === 'fa') return fa || en || ar || clean(app.localized_name);
  if (locale === 'en') return en || fa || ar || clean(app.localized_name);
  // Arabic: prefer explicit DB name_ar, then seeded map, then English, then Persian
  return ar || AR_APPLIANCE_BY_FA[fa] || en || clean(app.localized_name) || fa;
}

export function getLocalizedCategoryLabel(
  cat: Pick<ApplianceCategoryItem, 'slug' | 'name' | 'name_en' | 'name_ar' | 'localized_name'> | null | undefined,
  effectiveCategory: string | undefined,
  locale: Locale,
): string {
  const fa = clean(cat?.name);
  const en = clean(cat?.name_en);
  const ar = clean(cat?.name_ar);
  const eff = clean(effectiveCategory);
  const loc = clean(cat?.localized_name);

  if (locale === 'fa') return eff || fa || en || ar || loc;
  if (locale === 'en') return en || loc || eff || fa || ar;
  if (ar) return ar;
  if (cat?.slug && AR_CATEGORY_BY_SLUG[cat.slug]) {
    return AR_CATEGORY_BY_SLUG[cat.slug];
  }
  return en || loc || eff || fa;
}

export function getLocalizedVariantLabel(v: ApplianceVariantItem, locale: Locale): string {
  const fa = clean(v.name);
  const en = clean(v.name_en);
  const ar = clean(v.name_ar);
  const modelId = clean(v.model_identifier);

  if (locale === 'fa') return fa || en || ar || modelId;
  if (locale === 'en') {
    if (en) return en;
    if (modelId) return modelId;
    if (v.power_w !== null && v.power_w !== undefined) {
      return `${Number(v.power_w)}W`;
    }
    return stripPersianCharactersFallback(v.name_en, v.name);
  }
  // Arabic
  if (ar) return ar;
  if (en) return en;
  if (modelId) return modelId;
  if (v.power_w !== null && v.power_w !== undefined) {
    return `${Number(v.power_w)}W`;
  }
  return stripPersianCharactersFallback(v.name_en, v.name);
}

export function getLocalizedSolarPanelName(
  panel: Pick<SolarPanelItem, 'name' | 'name_en' | 'name_ar' | 'localized_name' | 'model_name'>,
  locale: Locale,
): string {
  const fa = clean(panel.name);
  const en = clean(panel.name_en);
  const ar = clean(panel.name_ar);
  const model = clean(panel.model_name);

  if (locale === 'fa') return fa || en || ar || clean(panel.localized_name) || model;
  if (locale === 'en') return en || clean(panel.localized_name) || model || fa || ar;
  return ar || en || clean(panel.localized_name) || model || fa;
}

export interface CatalogTranslationStatus {
  missingLocales: Locale[];
  fallbacks: Record<Locale, { value: string; sourceLocale: Locale | 'model' }>;
}

/**
 * Compute missing translation locales and deterministic fallback previews
 * for Admin catalog management forms and tables.
 */
export function getCatalogTranslationStatus(item: {
  name?: string | null;
  name_en?: string | null;
  name_ar?: string | null;
  model_name?: string | null;
}): CatalogTranslationStatus {
  const fa = clean(item.name);
  const en = clean(item.name_en);
  const ar = clean(item.name_ar);
  const model = clean(item.model_name);

  const missingLocales: Locale[] = [];
  if (!fa) missingLocales.push('fa');
  if (!en) missingLocales.push('en');
  if (!ar) missingLocales.push('ar');

  const resolvePreview = (
    order: Array<[Locale | 'model', string]>,
  ): { value: string; sourceLocale: Locale | 'model' } => {
    for (const [src, val] of order) {
      if (val) return { value: val, sourceLocale: src };
    }
    return { value: '—', sourceLocale: 'fa' };
  };

  return {
    missingLocales,
    fallbacks: {
      fa: resolvePreview([['fa', fa], ['en', en], ['ar', ar], ['model', model]]),
      en: resolvePreview([['en', en], ['fa', fa], ['ar', ar], ['model', model]]),
      ar: resolvePreview([['ar', ar], ['en', en], ['fa', fa], ['model', model]]),
    },
  };
}
