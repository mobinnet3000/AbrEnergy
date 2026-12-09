export type OfficialZoneCode = 'zone_1' | 'zone_2' | 'zone_3' | 'zone_4';

export interface OfficialPshZoneMeta {
  code: OfficialZoneCode;
  zoneNumber: 1 | 2 | 3 | 4;
  nameFa: string;
  nameEn: string;
  nameAr: string;
  color: string;
  ruleLabel: string;
}

export const OFFICIAL_PSH_ZONES: Record<OfficialZoneCode, OfficialPshZoneMeta> = {
  zone_1: {
    code: 'zone_1',
    zoneNumber: 1,
    nameFa: 'پرتو',
    nameEn: 'Ray',
    nameAr: 'Ray',
    color: '#2EC4B6',
    ruleLabel: 'PSH < 5.5',
  },
  zone_2: {
    code: 'zone_2',
    zoneNumber: 2,
    nameFa: 'شعله',
    nameEn: 'Flare',
    nameAr: 'Flare',
    color: '#3AB6FF',
    ruleLabel: '5.5 <= PSH < 6.0',
  },
  zone_3: {
    code: 'zone_3',
    zoneNumber: 3,
    nameFa: 'تابان',
    nameEn: 'Taban',
    nameAr: 'Taban',
    color: '#FF006E',
    ruleLabel: '6.0 <= PSH <= 6.5',
  },
  zone_4: {
    code: 'zone_4',
    zoneNumber: 4,
    nameFa: 'خورشیدی',
    nameEn: 'Khorshidi',
    nameAr: 'Khorshidi',
    color: '#FB5607',
    ruleLabel: 'PSH > 6.5',
  },
};

export function classifyPshZone(psh: number): OfficialPshZoneMeta | null {
  if (!Number.isFinite(psh) || psh <= 0 || psh > 12) return null;
  if (psh < 5.5) return OFFICIAL_PSH_ZONES.zone_1;
  if (psh < 6.0) return OFFICIAL_PSH_ZONES.zone_2;
  if (psh <= 6.5) return OFFICIAL_PSH_ZONES.zone_3;
  return OFFICIAL_PSH_ZONES.zone_4;
}

export function getOfficialZoneMeta(code?: string | null): OfficialPshZoneMeta | null {
  if (!code) return null;
  return (OFFICIAL_PSH_ZONES as Record<string, OfficialPshZoneMeta | undefined>)[code] ?? null;
}

export function getOfficialZoneColor(code?: string | null, fallbackColor?: string | null): string {
  const meta = getOfficialZoneMeta(code);
  return meta?.color || fallbackColor || '#2EC4B6';
}

export function getLocalizedZoneName(
  source: {
    code?: string | null;
    name?: string | null;
    name_en?: string | null;
    name_ar?: string | null;
    zone_code?: string | null;
    zone_name?: string | null;
    zone_name_en?: string | null;
    zone_name_ar?: string | null;
  },
  locale: string,
): string | null {
  const code = source.zone_code ?? source.code;
  const meta = getOfficialZoneMeta(code);
  if (meta) {
    if (locale === 'en') return meta.nameEn;
    if (locale === 'ar') return meta.nameAr;
    return meta.nameFa;
  }

  if (locale === 'en') {
    return source.zone_name_en || source.name_en || source.zone_name || source.name || null;
  }
  if (locale === 'ar') {
    return source.zone_name_ar || source.name_ar || source.zone_name || source.name || null;
  }
  return source.zone_name || source.name || null;
}
