import { describe, it, expect } from 'vitest';
import {
  OFFICIAL_PSH_ZONES,
  classifyPshZone,
  getLocalizedZoneName,
  getOfficialZoneColor,
} from '@/lib/psh-zones';

describe('Phase 20.2 — Official PSH Zone Classification & Localization', () => {
  it('defines the 4 official PSH zones with approved colors', () => {
    expect(OFFICIAL_PSH_ZONES.zone_1).toMatchObject({
      nameFa: 'پرتو',
      nameEn: 'Ray',
      color: '#2EC4B6',
    });
    expect(OFFICIAL_PSH_ZONES.zone_2).toMatchObject({
      nameFa: 'شعله',
      nameEn: 'Flare',
      color: '#3AB6FF',
    });
    expect(OFFICIAL_PSH_ZONES.zone_3).toMatchObject({
      nameFa: 'تابان',
      nameEn: 'Taban',
      color: '#FF006E',
    });
    expect(OFFICIAL_PSH_ZONES.zone_4).toMatchObject({
      nameFa: 'خورشیدی',
      nameEn: 'Khorshidi',
      color: '#FB5607',
    });
  });

  it.each([
    [5.49, 'zone_1', 'پرتو', 'Ray', '#2EC4B6'],
    [5.5, 'zone_2', 'شعله', 'Flare', '#3AB6FF'],
    [5.99, 'zone_2', 'شعله', 'Flare', '#3AB6FF'],
    [6.0, 'zone_3', 'تابان', 'Taban', '#FF006E'],
    [6.49, 'zone_3', 'تابان', 'Taban', '#FF006E'],
    [6.5, 'zone_3', 'تابان', 'Taban', '#FF006E'],
    [6.51, 'zone_4', 'خورشیدی', 'Khorshidi', '#FB5607'],
  ])('classifies PSH=%s into %s (%s / %s)', (psh, code, fa, en, color) => {
    const result = classifyPshZone(psh);
    expect(result).not.toBeNull();
    expect(result?.code).toBe(code);
    expect(result?.nameFa).toBe(fa);
    expect(result?.nameEn).toBe(en);
    expect(result?.color).toBe(color);
  });

  it('rejects invalid or out-of-range PSH values', () => {
    expect(classifyPshZone(0)).toBeNull();
    expect(classifyPshZone(-2)).toBeNull();
    expect(classifyPshZone(12.5)).toBeNull();
    expect(classifyPshZone(Number.NaN)).toBeNull();
  });

  it('resolves localized zone names across fa, en, and ar', () => {
    const city = {
      zone_code: 'zone_3',
      zone_name: 'تابان',
      zone_name_en: 'Taban',
      zone_name_ar: 'Taban',
    };
    expect(getLocalizedZoneName(city, 'fa')).toBe('تابان');
    expect(getLocalizedZoneName(city, 'en')).toBe('Taban');
    expect(getLocalizedZoneName(city, 'ar')).toBe('Taban');
    expect(getOfficialZoneColor(city.zone_code, null)).toBe('#FF006E');
    expect(getLocalizedZoneName({ zone_name: null }, 'fa')).toBeNull();
  });
});
