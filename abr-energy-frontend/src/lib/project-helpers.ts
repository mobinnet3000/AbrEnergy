import type { Locale } from '@/i18n/config';

const PROJECT_TYPE_LABELS: Record<string, Record<Locale, string>> = {
  on_grid: { fa: 'متصل به شبکه', en: 'On-Grid', ar: 'متصل بالشبكة' },
  off_grid: { fa: 'منفصل از شبکه', en: 'Off-Grid', ar: 'منفصل عن الشبكة' },
  hybrid: { fa: 'هیبرید', en: 'Hybrid', ar: 'هجين' },
  large_scale: { fa: 'مقیاس بزرگ', en: 'Utility Scale', ar: 'نطاق واسع' },
  residential: { fa: 'مسکونی', en: 'Residential', ar: 'سكني' },
  commercial: { fa: 'تجاری', en: 'Commercial', ar: 'تجاري' },
  industrial: { fa: 'صنعتی', en: 'Industrial', ar: 'صناعي' },
  agricultural: { fa: 'کشاورزی', en: 'Agricultural', ar: 'زراعي' },
};

const PROJECT_STATUS_LABELS: Record<string, Record<Locale, string>> = {
  planning: { fa: 'در حال برنامه‌ریزی', en: 'Planning', ar: 'قيد التخطيط' },
  planned: { fa: 'برنامه‌ریزی شده', en: 'Planned', ar: 'مخطط له' },
  in_progress: { fa: 'در حال اجرا', en: 'In Progress', ar: 'قيد التنفيذ' },
  completed: { fa: 'تکمیل شده', en: 'Completed', ar: 'مكتمل' },
  on_hold: { fa: 'متوقف شده', en: 'On Hold', ar: 'معلق' },
  cancelled: { fa: 'لغو شده', en: 'Cancelled', ar: 'ملغى' },
  maintenance: { fa: 'تعمیر و نگهداری', en: 'Maintenance', ar: 'صيانة' },
};

const CITY_LABELS: Record<string, Record<Locale, string>> = {
  tehran: { fa: 'تهران', en: 'Tehran', ar: 'طهران' },
  isfahan: { fa: 'اصفهان', en: 'Isfahan', ar: 'أصفهان' },
  shiraz: { fa: 'شیراز', en: 'Shiraz', ar: 'شيراز' },
  mashhad: { fa: 'مشهد', en: 'Mashhad', ar: 'مشهد' },
  tabriz: { fa: 'تبریز', en: 'Tabriz', ar: 'تبريز' },
  yazd: { fa: 'یزد', en: 'Yazd', ar: 'يزد' },
  kerman: { fa: 'کرمان', en: 'Kerman', ar: 'كرمان' },
  ahvaz: { fa: 'اهواز', en: 'Ahvaz', ar: 'الأهواز' },
  qom: { fa: 'قم', en: 'Qom', ar: 'قم' },
  karaj: { fa: 'کرج', en: 'Karaj', ar: 'كرج' },
  semnan: { fa: 'سمنان', en: 'Semnan', ar: 'سمنان' },
  qazvin: { fa: 'قزوین', en: 'Qazvin', ar: 'قزوين' },
  bushehr: { fa: 'بوشهر', en: 'Bushehr', ar: 'بوشهر' },
  bandar_abbas: { fa: 'بندرعباس', en: 'Bandar Abbas', ar: 'بندر عباس' },
};

export function formatProjectType(type?: string | null, locale: Locale = 'fa'): string {
  if (!type) return '';
  const entry = PROJECT_TYPE_LABELS[type.toLowerCase()];
  if (entry) return entry[locale] || entry.fa;
  return type;
}

export function formatProjectStatus(status?: string | null, locale: Locale = 'fa'): string {
  if (!status) return '';
  const entry = PROJECT_STATUS_LABELS[status.toLowerCase()];
  if (entry) return entry[locale] || entry.fa;
  return status;
}

export function formatProjectLocation(location?: string | null, locale: Locale = 'fa'): string {
  if (!location) return '';
  const normalized = location.trim().toLowerCase().replace(/\s+/g, '_');
  const entry = CITY_LABELS[normalized];
  if (entry) return entry[locale] || entry.fa;
  return location;
}
