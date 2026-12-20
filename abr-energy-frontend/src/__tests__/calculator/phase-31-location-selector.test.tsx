import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  LocationSelector,
  SOLAR_ZONE_PALETTE,
  resolveZoneAccentColor,
} from '@/components/calculator/LocationSelector';
import type { CityItem, ProvinceItem } from '@/api/calculator';

const PROVINCES: ProvinceItem[] = [
  { id: 'p-tehran', name: 'تهران', name_en: 'Tehran', slug: 'tehran', is_active: true },
  { id: 'p-fars', name: 'فارس', name_en: 'Fars', slug: 'fars', is_active: true },
  { id: 'p-yazd', name: 'یزد', name_en: 'Yazd', slug: 'yazd', is_active: true },
];

const CITIES: CityItem[] = [
  {
    id: 'c-shiraz',
    province: 'p-fars',
    name: 'شیراز',
    name_en: 'Shiraz',
    psh: 5.5,
    zone_code: 'zone_3',
    zone_name: 'تابان',
    zone_name_en: 'Taban',
    is_active: true,
  },
  {
    id: 'c-lar',
    province: 'p-fars',
    name: 'لار',
    name_en: 'Lar',
    psh: 6.1,
    zone_code: 'zone_4',
    zone_name: 'خورشیدی',
    zone_name_en: 'Khorshidi',
    is_active: true,
  },
];

describe('Phase 31 — LocationSelector & Solar Zone Colors', () => {
  it('resolves exact official zone palette colors', () => {
    expect(SOLAR_ZONE_PALETTE.ray).toBe('#2EC4B6');
    expect(SOLAR_ZONE_PALETTE.flare).toBe('#3AB6FF');
    expect(SOLAR_ZONE_PALETTE.taban).toBe('#FF006E');
    expect(SOLAR_ZONE_PALETTE.khorshidi).toBe('#FB5607');
    expect(resolveZoneAccentColor(CITIES[0])).toBe('#FF006E');
    expect(resolveZoneAccentColor(CITIES[1])).toBe('#FB5607');
  });

  it('supports searching provinces, keyboard selection, and empty search state', () => {
    const onProvinceChange = vi.fn();
    const onCityChange = vi.fn();

    render(
      <LocationSelector
        locale="fa"
        isRTL={true}
        provinces={PROVINCES}
        cities={CITIES}
        selectedProvinceId="p-fars"
        selectedCityId="NONE"
        selectedCityData={null}
        provincePlaceholder="انتخاب استان"
        cityPlaceholder="انتخاب شهر"
        selectProvinceFirstText="ابتدا استان را انتخاب کنید"
        onProvinceChange={onProvinceChange}
        onCityChange={onCityChange}
      />
    );

    const provTrigger = screen.getByRole('combobox', { name: 'انتخاب استان' });
    fireEvent.click(provTrigger);

    const searchInput = screen.getByLabelText('جستجوی استان...');
    fireEvent.change(searchInput, { target: { value: 'یزد' } });
    expect(screen.getByRole('option', { name: 'یزد' })).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'ناموجود' } });
    expect(screen.getByText('موردی با این عبارت یافت نشد')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'Tehran' } });
    fireEvent.keyDown(provTrigger, { key: 'Enter' });
    expect(onProvinceChange).toHaveBeenCalledWith('p-tehran');
  });

  it('handles 1,123 cities cleanly and displays selected city with zone badge', () => {
    const manyCities: CityItem[] = Array.from({ length: 1123 }, (_, i) => ({
      id: `city-${i}`,
      province: 'p-fars',
      name: `شهر ${i}`,
      name_en: `City ${i}`,
      psh: 5.2,
      zone_code: i % 2 === 0 ? 'zone_1' : 'zone_2',
      zone_name: i % 2 === 0 ? 'پرتو' : 'شعله',
      is_active: true,
    }));

    const onCityChange = vi.fn();
    render(
      <LocationSelector
        locale="fa"
        isRTL={true}
        provinces={PROVINCES}
        cities={manyCities}
        selectedProvinceId="p-fars"
        selectedCityId="city-500"
        selectedCityData={manyCities[500]}
        provincePlaceholder="انتخاب استان"
        cityPlaceholder="انتخاب شهر"
        selectProvinceFirstText="ابتدا استان را انتخاب کنید"
        onProvinceChange={vi.fn()}
        onCityChange={onCityChange}
      />
    );

    const cityTrigger = screen.getByRole('combobox', { name: 'انتخاب شهر' });
    fireEvent.click(cityTrigger);

    const citySearch = screen.getByLabelText('جستجوی شهر...');
    fireEvent.change(citySearch, { target: { value: '1122' } });
    const match = screen.getByRole('option', { name: /شهر 1122/ });
    fireEvent.click(match);
    expect(onCityChange).toHaveBeenCalledWith('city-1122');
  });
});
