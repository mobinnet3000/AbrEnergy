export const locales = ['fa', 'ar', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'fa';

// Phase 12.42: Enable fa, en, and ar in the language switcher for the multilingual rollout.
export const activeLocales = ['fa', 'en', 'ar'] as const;
export type ActiveLocale = (typeof activeLocales)[number];

export const localeNames: Record<Locale, string> = {
  fa: 'فارسی',
  ar: 'العربية',
  en: 'English',
};

export const localeDirections: Record<Locale, 'rtl' | 'ltr'> = {
  fa: 'rtl',
  ar: 'rtl',
  en: 'ltr',
};

export function isRTL(locale: Locale): boolean {
  return localeDirections[locale] === 'rtl';
}
