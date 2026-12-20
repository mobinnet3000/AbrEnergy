import type {
  TypographyFontId,
  TypographyGlobalConfig,
  TypographySectionConfig,
  TypographySectionKey,
  TypographySettings,
  TypographyWeight,
} from '@/types';
import type { Locale } from '@/i18n/config';

export interface FontOptionMeta {
  id: TypographyFontId;
  labelFa: string;
  labelEn: string;
  labelAr: string;
  cssStack: string;
  supportedWeights: TypographyWeight[];
  scripts: ('fa' | 'ar' | 'en')[];
}

export const FONT_OPTIONS: FontOptionMeta[] = [
  {
    id: 'estedad',
    labelFa: 'استعداد (Estedad — تیترهای فارسی و عربی)',
    labelEn: 'Estedad (Persian & Arabic Headings)',
    labelAr: 'استعداد (عناوين فارسية وعربية)',
    cssStack: "'Estedad Variable', 'Vazirmatn Variable', 'Noto Sans Arabic Variable', ui-sans-serif, system-ui, sans-serif",
    supportedWeights: ['300', '400', '500', '600', '700', '800'],
    scripts: ['fa', 'ar', 'en'],
  },
  {
    id: 'vazirmatn',
    labelFa: 'وزیرمتن (Vazirmatn — متن و رابط کاربری)',
    labelEn: 'Vazirmatn (Interface & Body)',
    labelAr: 'وزيرمتن (الواجهة والنصوص)',
    cssStack: "'Vazirmatn Variable', 'Noto Sans Arabic Variable', ui-sans-serif, system-ui, sans-serif",
    supportedWeights: ['300', '400', '500', '600', '700', '800'],
    scripts: ['fa', 'ar', 'en'],
  },
  {
    id: 'inter',
    labelFa: 'اینتر (Inter — متون انگلیسی و لاتین)',
    labelEn: 'Inter (English & Latin)',
    labelAr: 'إنتر (النصوص الإنجليزية واللاتينية)',
    cssStack: "'Inter Variable', ui-sans-serif, system-ui, sans-serif",
    supportedWeights: ['300', '400', '500', '600', '700', '800'],
    scripts: ['en'],
  },
  {
    id: 'noto-sans-arabic',
    labelFa: 'نوتو سنس عربی (Noto Sans Arabic — عربی و پشتیبان)',
    labelEn: 'Noto Sans Arabic (Arabic & Fallback)',
    labelAr: 'نوتو سانس عربي (العربية والاحتياطي)',
    cssStack: "'Noto Sans Arabic Variable', 'Vazirmatn Variable', ui-sans-serif, system-ui, sans-serif",
    supportedWeights: ['300', '400', '500', '600', '700', '800'],
    scripts: ['ar', 'fa', 'en'],
  },
  {
    id: 'system',
    labelFa: 'فونت پیش‌فرض سیستم (System UI)',
    labelEn: 'System UI Default',
    labelAr: 'خط النظام الافتراضي',
    cssStack: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    supportedWeights: ['400', '500', '600', '700'],
    scripts: ['fa', 'ar', 'en'],
  },
];

export const TYPOGRAPHY_SECTIONS: {
  key: TypographySectionKey;
  labelFa: string;
  labelEn: string;
  labelAr: string;
  defaultRole: 'heading' | 'body';
}[] = [
  { key: 'headings', labelFa: 'تیترهای کلی وب‌سایت', labelEn: 'Website Headings', labelAr: 'عناوين الموقع العامة', defaultRole: 'heading' },
  { key: 'hero', labelFa: 'بخش هیرو صفحه اصلی', labelEn: 'Homepage Hero', labelAr: 'قسم البطل في الرئيسية', defaultRole: 'heading' },
  { key: 'product_titles', labelFa: 'عناوین محصولات', labelEn: 'Product Titles', labelAr: 'عناوين المنتجات', defaultRole: 'heading' },
  { key: 'product_descriptions', labelFa: 'توضیحات محصولات', labelEn: 'Product Descriptions', labelAr: 'وصف المنتجات', defaultRole: 'body' },
  { key: 'articles', labelFa: 'مقالات و بلاگ', labelEn: 'Articles', labelAr: 'المقالات', defaultRole: 'body' },
  { key: 'projects', labelFa: 'پروژه‌ها', labelEn: 'Projects', labelAr: 'المشاريع', defaultRole: 'body' },
  { key: 'services', labelFa: 'خدمات', labelEn: 'Services', labelAr: 'الخدمات', defaultRole: 'body' },
  { key: 'calculator', labelFa: 'ماشین‌حساب خورشیدی', labelEn: 'Solar Calculator', labelAr: 'حاسبة الطاقة الشمسية', defaultRole: 'body' },
  { key: 'admin_content', labelFa: 'محتوای پنل مدیریت', labelEn: 'Admin Dashboard Content', labelAr: 'محتوى لوحة الإدارة', defaultRole: 'body' },
  { key: 'pdf_report', labelFa: 'گزارش PDF مهندسی', labelEn: 'PDF Report Typography', labelAr: 'خطوط تقرير PDF', defaultRole: 'body' },
];

export const DEFAULT_TYPOGRAPHY_SETTINGS: TypographySettings = {
  global: {
    heading_font: 'estedad',
    body_font: 'vazirmatn',
    latin_font: 'inter',
    arabic_font: 'noto-sans-arabic',
    heading_weight: '700',
    body_weight: '400',
    base_size_px: 16,
    line_height: 1.7,
  },
  sections: {},
};

const VALID_FONT_IDS = new Set<string>(FONT_OPTIONS.map((f) => f.id));
const VALID_WEIGHTS = new Set<string>(['300', '400', '500', '600', '700', '800']);

export function getFontCssStack(fontId: TypographyFontId): string {
  return FONT_OPTIONS.find((f) => f.id === fontId)?.cssStack ?? FONT_OPTIONS[1].cssStack;
}

export function normalizeTypographySettings(
  input?: Partial<TypographySettings> | null
): TypographySettings {
  const g = input?.global;
  const normalizedGlobal: TypographyGlobalConfig = {
    heading_font:
      g?.heading_font && VALID_FONT_IDS.has(g.heading_font)
        ? g.heading_font
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.heading_font,
    body_font:
      g?.body_font && VALID_FONT_IDS.has(g.body_font)
        ? g.body_font
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.body_font,
    latin_font:
      g?.latin_font && VALID_FONT_IDS.has(g.latin_font)
        ? g.latin_font
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.latin_font,
    arabic_font:
      g?.arabic_font && VALID_FONT_IDS.has(g.arabic_font)
        ? g.arabic_font
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.arabic_font,
    heading_weight:
      g?.heading_weight && VALID_WEIGHTS.has(g.heading_weight)
        ? g.heading_weight
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.heading_weight,
    body_weight:
      g?.body_weight && VALID_WEIGHTS.has(g.body_weight)
        ? g.body_weight
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.body_weight,
    base_size_px:
      typeof g?.base_size_px === 'number' && g.base_size_px >= 13 && g.base_size_px <= 20
        ? Math.round(g.base_size_px)
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.base_size_px,
    line_height:
      typeof g?.line_height === 'number' && g.line_height >= 1.2 && g.line_height <= 2.2
        ? Number(g.line_height.toFixed(2))
        : DEFAULT_TYPOGRAPHY_SETTINGS.global.line_height,
  };

  const normalizedSections: Partial<Record<TypographySectionKey, TypographySectionConfig>> = {};
  if (input?.sections && typeof input.sections === 'object') {
    for (const sec of TYPOGRAPHY_SECTIONS) {
      const raw = input.sections[sec.key];
      if (!raw || typeof raw !== 'object') continue;
      const inherit = raw.inherit !== false;
      const cfg: TypographySectionConfig = { inherit };
      if (!inherit) {
        if (raw.font_family && VALID_FONT_IDS.has(raw.font_family)) {
          cfg.font_family = raw.font_family;
        }
        if (raw.weight && VALID_WEIGHTS.has(raw.weight)) {
          cfg.weight = raw.weight;
        }
        if (typeof raw.size_scale === 'number' && raw.size_scale >= 0.8 && raw.size_scale <= 1.5) {
          cfg.size_scale = Number(raw.size_scale.toFixed(2));
        }
        if (typeof raw.line_height === 'number' && raw.line_height >= 1.1 && raw.line_height <= 2.3) {
          cfg.line_height = Number(raw.line_height.toFixed(2));
        }
      }
      normalizedSections[sec.key] = cfg;
    }
  }

  return {
    global: normalizedGlobal,
    sections: normalizedSections,
  };
}

export function resolveTypographyCssVars(
  settingsInput: Partial<TypographySettings> | null | undefined,
  locale: Locale = 'fa'
): Record<string, string> {
  const settings = normalizeTypographySettings(settingsInput);
  const g = settings.global;

  const latinStack = getFontCssStack(g.latin_font);
  const arabicStack = getFontCssStack(g.arabic_font);
  const headingPrimary = getFontCssStack(g.heading_font);
  const bodyPrimary = getFontCssStack(g.body_font);

  // Locale-aware composition:
  // - English ('en'): prioritize configured latin_font, fallback to body/heading
  // - Arabic ('ar'): prioritize configured arabic_font if body_font is system/vazirmatn, or compose cleanly
  // - Persian ('fa'): prioritize configured heading_font / body_font with latin_font for embedded Latin
  const resolvedBodyStack =
    locale === 'en'
      ? `${latinStack}, ${bodyPrimary}`
      : locale === 'ar'
        ? `${arabicStack}, ${bodyPrimary}, ${latinStack}`
        : `${bodyPrimary}, ${latinStack}, ${arabicStack}`;

  const resolvedHeadingStack =
    locale === 'en'
      ? `${latinStack}, ${headingPrimary}`
      : locale === 'ar'
        ? `${headingPrimary}, ${arabicStack}, ${latinStack}`
        : `${headingPrimary}, ${latinStack}, ${arabicStack}`;

  const vars: Record<string, string> = {
    '--font-sans': resolvedBodyStack,
    '--font-heading': resolvedHeadingStack,
    '--font-latin': latinStack,
    '--font-arabic': arabicStack,
    '--typo-heading-weight': g.heading_weight,
    '--typo-body-weight': g.body_weight,
    '--typo-base-size': `${g.base_size_px}px`,
    '--typo-line-height': String(g.line_height),
  };

  for (const sec of TYPOGRAPHY_SECTIONS) {
    const override = settings.sections[sec.key];
    const defaultStack = sec.defaultRole === 'heading' ? resolvedHeadingStack : resolvedBodyStack;
    const defaultWeight = sec.defaultRole === 'heading' ? g.heading_weight : g.body_weight;

    if (!override || override.inherit) {
      vars[`--typo-${sec.key}-font`] = defaultStack;
      vars[`--typo-${sec.key}-weight`] = defaultWeight;
      vars[`--typo-${sec.key}-size`] = '1em';
      vars[`--typo-${sec.key}-lh`] = String(g.line_height);
    } else {
      const secStack = override.font_family ? getFontCssStack(override.font_family) : defaultStack;
      vars[`--typo-${sec.key}-font`] = secStack;
      vars[`--typo-${sec.key}-weight`] = override.weight ?? defaultWeight;
      vars[`--typo-${sec.key}-size`] = override.size_scale ? `${override.size_scale}em` : '1em';
      vars[`--typo-${sec.key}-lh`] = String(override.line_height ?? g.line_height);
    }
  }

  return vars;
}

export function validateTypographySettings(
  settings: TypographySettings
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const { global: g, sections } = settings;

  if (!VALID_FONT_IDS.has(g.heading_font)) errors.push('Invalid global heading font');
  if (!VALID_FONT_IDS.has(g.body_font)) errors.push('Invalid global body font');
  if (!VALID_FONT_IDS.has(g.latin_font)) errors.push('Invalid global Latin font');
  if (!VALID_FONT_IDS.has(g.arabic_font)) errors.push('Invalid global Arabic font');
  if (!VALID_WEIGHTS.has(g.heading_weight)) errors.push('Invalid heading weight');
  if (!VALID_WEIGHTS.has(g.body_weight)) errors.push('Invalid body weight');
  if (g.base_size_px < 13 || g.base_size_px > 20) {
    errors.push('Base font size must be between 13px and 20px');
  }
  if (g.line_height < 1.2 || g.line_height > 2.2) {
    errors.push('Line height must be between 1.2 and 2.2');
  }

  for (const [key, cfg] of Object.entries(sections ?? {})) {
    if (!cfg || cfg.inherit) continue;
    if (cfg.font_family && !VALID_FONT_IDS.has(cfg.font_family)) {
      errors.push(`Invalid font in section ${key}`);
    }
    if (cfg.weight && !VALID_WEIGHTS.has(cfg.weight)) {
      errors.push(`Invalid weight in section ${key}`);
    }
    if (cfg.size_scale !== undefined && (cfg.size_scale < 0.8 || cfg.size_scale > 1.5)) {
      errors.push(`Size scale in section ${key} must be between 0.8 and 1.5`);
    }
    if (cfg.line_height !== undefined && (cfg.line_height < 1.1 || cfg.line_height > 2.3)) {
      errors.push(`Line height in section ${key} must be between 1.1 and 2.3`);
    }
  }

  return { valid: errors.length === 0, errors };
}
