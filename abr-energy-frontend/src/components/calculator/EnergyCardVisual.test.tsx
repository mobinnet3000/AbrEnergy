import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EnergyCardVisual, type EnergyCardVisualData } from './EnergyCardVisual';

let currentLocale: 'fa' | 'en' | 'ar' = 'fa';

vi.mock('@/i18n', async () => {
  const fa = (await import('../../../locales/fa.json')).default;
  const en = (await import('../../../locales/en.json')).default;
  const ar = (await import('../../../locales/ar.json')).default;
  const dicts: Record<string, Record<string, unknown>> = { fa, en, ar };
  return {
    useLocale: () => ({
      locale: currentLocale,
      isRTL: currentLocale !== 'en',
      t: (key: string) => {
        const parts = key.split('.');
        let cur: unknown = dicts[currentLocale];
        for (const p of parts) {
          if (cur && typeof cur === 'object' && p in cur) {
            cur = (cur as Record<string, unknown>)[p];
          } else {
            return key;
          }
        }
        return typeof cur === 'string' ? cur : key;
      },
    }),
  };
});

const baseCard: EnergyCardVisualData = {
  display_name: 'Alborz Solar Home',
  city: 'Tehran',
  province: 'Tehran',
  panel_count: 4,
  panel_model_name: 'AE-620M',
  panel_rated_power_w: 620,
  actual_array_capacity_w: 2480,
  actual_array_capacity_kw: 2.48,
  battery_type: 'lithium',
  battery_capacity_ah: 100,
  battery_energy_kwh: 4.8,
  daily_consumption_wh: 4200,
  daily_consumption_kwh: 4.2,
  psh: 5.0,
};

describe('EnergyCardVisual — Environmental Impact & Multilingual (Phase 18.3)', () => {
  beforeEach(() => {
    currentLocale = 'fa';
  });

  it('renders Unavailable state without fake numbers and shows 15-year-old Zagros Oak in Persian', () => {
    render(
      <EnergyCardVisual
        card={{
          ...baseCard,
          environmental_metrics: {
            available: false,
            status: 'UNAVAILABLE',
            reference_tree_species: 'Quercus brantii Lindl.',
            reference_tree_age_years: 15,
            source_title: 'Askari et al. (2017)',
            doi: '10.17221/122/2015-JFS',
          },
        }}
      />,
    );

    expect(screen.getByTestId('environmental-impact-section')).toBeInTheDocument();
    expect(screen.getByTestId('env-status-badge')).toHaveTextContent('در حال تکمیل داده‌های علمی');
    expect(screen.getByTestId('env-unavailable-explanation')).toBeInTheDocument();
    expect(screen.getAllByText(/Quercus brantii Lindl\./).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/15/).length).toBeGreaterThan(0);
    expect(screen.getByText(/10\.17221\/122\/2015-JFS/)).toBeInTheDocument();
  });

  it('hides numbers in Provisional state as well', () => {
    currentLocale = 'en';
    render(
      <EnergyCardVisual
        card={{
          ...baseCard,
          environmental_metrics: {
            available: false,
            status: 'PROVISIONAL',
            reference_tree_species: 'Quercus brantii Lindl.',
            reference_tree_age_years: 15,
          },
        }}
      />,
    );

    expect(screen.getByTestId('env-status-badge')).toHaveTextContent('Scientific Data Pending');
    expect(screen.getByTestId('env-unavailable-explanation')).toBeInTheDocument();
    expect(screen.queryByText(/kg CO₂\/yr/)).not.toBeInTheDocument();
  });

  it('renders Verified state with CO2 avoided and tree equivalent in English and Arabic', () => {
    currentLocale = 'en';
    const { rerender } = render(
      <EnergyCardVisual
        card={{
          ...baseCard,
          environmental_metrics: {
            available: true,
            status: 'VERIFIED',
            is_verified: true,
            reference_tree_species: 'Quercus brantii Lindl.',
            reference_tree_age_years: 15,
            annual_co2_avoided_kg: 1825,
            tree_equivalent_annual: 207.39,
            source_title: 'Verified Zagros Study',
            doi: '10.1000/verified',
            valid_from: '2026-01-01',
          },
        }}
      />,
    );

    expect(screen.getByTestId('env-status-badge')).toHaveTextContent('Scientifically Verified');
    expect(screen.getByText(/1,825 kg CO₂\/yr/)).toBeInTheDocument();
    expect(screen.getByText(/207\.39/)).toBeInTheDocument();
    expect(screen.getByText(/Valid: 2026-01-01/)).toBeInTheDocument();

    currentLocale = 'ar';
    rerender(
      <EnergyCardVisual
        card={{
          ...baseCard,
          environmental_metrics: {
            available: true,
            status: 'VERIFIED',
            is_verified: true,
            reference_tree_species: 'Quercus brantii Lindl.',
            reference_tree_age_years: 15,
            annual_co2_avoided_kg: 1825,
            tree_equivalent_annual: 207.39,
          },
        }}
      />,
    );
    expect(screen.getByTestId('env-status-badge')).toHaveTextContent('معتمد علمياً');
    expect(screen.getByText(/الأثر البيئي الإيجابي/)).toBeInTheDocument();
  });
});
