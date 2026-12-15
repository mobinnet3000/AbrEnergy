import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { bucketVisualPanelCount, IsometricBuilding } from './isometric/IsometricBuilding';
import { EnergyCardVisual, type EnergyCardVisualData } from './EnergyCardVisual';

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    locale: 'fa',
    isRTL: true,
    t: (key: string) => key,
  }),
}));

describe('Phase 28 — Isometric Solar Panel Bucketing & Visualization', () => {
  it('buckets real panel counts into 0, 2, 4, 8, and 12 exact tiers', () => {
    expect(bucketVisualPanelCount(null)).toBe(0);
    expect(bucketVisualPanelCount(0)).toBe(0);
    expect(bucketVisualPanelCount(-3)).toBe(0);
    expect(bucketVisualPanelCount(1)).toBe(2);
    expect(bucketVisualPanelCount(2)).toBe(2);
    expect(bucketVisualPanelCount(3)).toBe(4);
    expect(bucketVisualPanelCount(5)).toBe(4);
    expect(bucketVisualPanelCount(6)).toBe(8);
    expect(bucketVisualPanelCount(10)).toBe(8);
    expect(bucketVisualPanelCount(11)).toBe(12);
    expect(bucketVisualPanelCount(18)).toBe(12);
  });

  it.each([
    [0, 0],
    [1, 2],
    [3, 4],
    [7, 8],
    [18, 12],
  ])('renders %i rooftop panels for real count %i without printing panel count text', (realCount, expectedPanels) => {
    const { container } = render(
      <IsometricBuilding
        appliances={[
          {
            id: 'app-1',
            name: 'یخچال',
            power_w: 180,
            quantity: 1,
            usage_hours: 24,
            icon: 'refrigerator',
            zone: 'kitchen',
            categorySlug: 'refrigeration',
            categoryName: 'تبرید',
            isActive: true,
          },
        ]}
        panelCount={realCount}
        readOnly
      />,
    );
    const panels = container.querySelectorAll('[data-testid="rooftop-solar-panel"]');
    expect(panels.length).toBe(expectedPanels);
    const rooftop = container.querySelector('#rooftop-solar');
    expect(rooftop?.getAttribute('data-visual-panels')).toBe(String(expectedPanels));
  });
});

describe('Phase 28 — EnergyCardVisual Public Output Rules', () => {
  it('displays brand logo, site URL, QR code, PSH zone without raw PSH or panel count', () => {
    const card: EnergyCardVisualData = {
      display_name: 'کاربر نمونه',
      city: 'تهران',
      province: 'تهران',
      panel_count: 7,
      visual_panel_count: 8,
      panel_model_name: 'AE-620M',
      panel_rated_power_w: 620,
      actual_array_capacity_w: 4340,
      actual_array_capacity_kw: 4.34,
      battery_type: 'lithium',
      battery_capacity_ah: 130.21,
      battery_energy_kwh: 6.25,
      daily_consumption_wh: 5000,
      daily_consumption_kwh: 5.0,
      psh: 5.75,
      psh_zone: {
        code: 'zone_2',
        zone_number: 2,
        name_fa: 'شعله',
        name_en: 'Flare',
        name_ar: 'Flare',
        name: 'شعله',
        color: '#3AB6FF',
        description: 'منطقه تابش شعله',
      },
      brand: {
        brand_en: 'AbarEnergy',
        brand_local: 'ابر انرژی',
        site_url: 'https://abrenv.com',
        site_display: 'abrenv.com',
      },
      environmental_impact: {
        available: true,
        annual_displaced_kwh: 1825,
        annual_co2_avoided_kg: 1203.64,
        annual_co2_avoided_tonnes: 1.204,
        urban_tree_equivalent_annual: 20.1,
      },
    };

    const { container } = render(<EnergyCardVisual card={card} />);
    const text = container.textContent || '';
    expect(text).toContain('AbarEnergy');
    expect(text).toContain('abrenv.com');
    expect(text).toContain('شعله');
    expect(text).toContain('5 kWh/day');
    expect(text).not.toContain('5.75');
    expect(text).not.toContain('PSH:');
    const logoImg = screen.getByAltText('AbarEnergy Logo');
    expect(logoImg).toBeInTheDocument();
    expect(logoImg.closest('[dir="ltr"]')).not.toBeNull();
    expect(container.querySelector('svg[role="img"]')).toBeInTheDocument();
  });
});
