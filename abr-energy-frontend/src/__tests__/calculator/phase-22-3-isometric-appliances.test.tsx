import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LocaleProvider } from '@/i18n';
import { IsometricBuilding } from '@/components/calculator/isometric/IsometricBuilding';
import { resolveApplianceRepresentation } from '@/components/calculator/isometric/applianceRepresentation';
import type { ApplianceIconKey, BuildingZoneKey, SelectedAppliance } from '@/components/calculator/types';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/fa/calculator',
  useSearchParams: () => new URLSearchParams(),
}));

function makeAppliance(
  id: string,
  icon: ApplianceIconKey,
  zone: BuildingZoneKey,
  name: string,
  power_w: number,
  quantity = 1,
  variantName?: string,
  isActive = true,
): SelectedAppliance {
  return {
    id,
    name,
    variantName,
    categorySlug: 'test',
    categoryName: 'Test',
    icon,
    power_w,
    quantity,
    usage_hours: 4,
    isActive,
    zone,
  };
}

describe('Phase 22.3 — Premium Isometric Appliance Visualization & Coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves all 9 official catalog appliances + washing_machine + fan + generic fallback deterministically', () => {
    const cases: Array<{
      input: Parameters<typeof resolveApplianceRepresentation>[0];
      expectedIcon: ApplianceIconKey;
      expectedZone: BuildingZoneKey;
    }> = [
      { input: { icon: 'lighting', categorySlug: 'lighting', name: 'لامپ روشنایی' }, expectedIcon: 'lighting', expectedZone: 'living' },
      { input: { icon: 'refrigerator', categorySlug: 'refrigeration', name: 'یخچال و فریزر' }, expectedIcon: 'refrigerator', expectedZone: 'kitchen' },
      { input: { icon: 'tv', categorySlug: 'display-audio', name: 'تلویزیون و صوتی' }, expectedIcon: 'tv', expectedZone: 'living' },
      { input: { icon: 'ac', categorySlug: 'cooling-heating', name: 'کولر گازی (اسپلیت)' }, expectedIcon: 'ac', expectedZone: 'climate' },
      { input: { icon: 'cooler', categorySlug: 'cooling-heating', name: 'کولر آبی' }, expectedIcon: 'cooler', expectedZone: 'climate' },
      { input: { icon: 'computer', categorySlug: 'computers-it', name: 'رایانه و لپ‌تاپ' }, expectedIcon: 'computer', expectedZone: 'living' },
      { input: { icon: 'kettle', categorySlug: 'kitchen-home', name: 'چای‌ساز و کتری برقی' }, expectedIcon: 'kettle', expectedZone: 'kitchen' },
      { input: { icon: 'microwave', categorySlug: 'kitchen-home', name: 'مایکروویو و ماکروفر' }, expectedIcon: 'microwave', expectedZone: 'kitchen' },
      { input: { icon: 'pump', categorySlug: 'pumps-machinery', name: 'پمپ آب خانگی' }, expectedIcon: 'pump', expectedZone: 'utility' },
      { input: { icon: 'washing_machine', categorySlug: 'kitchen-home', name: 'ماشین لباسشویی' }, expectedIcon: 'washing_machine', expectedZone: 'utility' },
      { input: { icon: 'fan', categorySlug: 'cooling-heating', name: 'پنکه ایستاده' }, expectedIcon: 'fan', expectedZone: 'climate' },
      { input: { icon: 'unknown-legacy-xyz', categorySlug: 'other', name: 'Custom Load' }, expectedIcon: 'generic', expectedZone: 'living' },
    ];

    for (const c of cases) {
      const rep = resolveApplianceRepresentation(c.input);
      expect(rep.iconKey).toBe(c.expectedIcon);
      expect(rep.zone).toBe(c.expectedZone);
    }
  });

  it('renders dedicated isometric SVG components for every supported appliance icon key', () => {
    const allAppliances: SelectedAppliance[] = [
      makeAppliance('a1', 'lighting', 'living', 'لامپ روشنایی', 15, 4),
      makeAppliance('a2', 'tv', 'living', 'تلویزیون و صوتی', 80, 1, '55-inch LED'),
      makeAppliance('a3', 'computer', 'living', 'رایانه و لپ‌تاپ', 120, 1, 'Office Laptop'),
      makeAppliance('a4', 'refrigerator', 'kitchen', 'یخچال و فریزر', 250, 1, 'Side-by-Side 32ft'),
      makeAppliance('a5', 'kettle', 'kitchen', 'کتری برقی', 1500, 1),
      makeAppliance('a6', 'microwave', 'kitchen', 'مایکروویو', 1200, 1),
      makeAppliance('a7', 'ac', 'climate', 'کولر گازی', 1250, 1),
      makeAppliance('a8', 'cooler', 'climate', 'کولر آبی', 500, 1),
      makeAppliance('a9', 'fan', 'climate', 'پنکه', 60, 1),
      makeAppliance('a10', 'pump', 'utility', 'پمپ آب', 550, 1),
      makeAppliance('a11', 'washing_machine', 'utility', 'ماشین لباسشویی', 2000, 1),
      makeAppliance('a12', 'generic', 'living', 'دستگاه سفارشی', 100, 1),
    ];

    const { container } = render(
      <LocaleProvider locale="fa">
        <IsometricBuilding appliances={allAppliances} panelCount={6} />
      </LocaleProvider>,
    );

    for (const app of allAppliances) {
      const el = container.querySelector(`[data-appliance-icon="${app.icon}"]`);
      expect(el, `Missing SVG for icon "${app.icon}"`).toBeInTheDocument();
    }
  });

  it('synchronizes selected state, quantity updates, and removal immediately', () => {
    const onSelect = vi.fn();
    const initial: SelectedAppliance[] = [
      makeAppliance('tv-1', 'tv', 'living', 'تلویزیون', 80, 1),
      makeAppliance('fridge-1', 'refrigerator', 'kitchen', 'یخچال', 180, 1),
    ];

    const { container, rerender } = render(
      <LocaleProvider locale="fa">
        <IsometricBuilding appliances={initial} activeApplianceId={null} onSelectAppliance={onSelect} />
      </LocaleProvider>,
    );

    const tvBtn = container.querySelector('[data-appliance-icon="tv"] [role="button"]')!;
    fireEvent.click(tvBtn);
    expect(onSelect).toHaveBeenCalledWith('tv-1');

    // Tooltip appears when selected
    expect(screen.getByTestId('isometric-appliance-tooltip')).toBeInTheDocument();

    // Update quantity to 3
    rerender(
      <LocaleProvider locale="fa">
        <IsometricBuilding
          appliances={[
            makeAppliance('tv-1', 'tv', 'living', 'تلویزیون', 80, 3),
            makeAppliance('fridge-1', 'refrigerator', 'kitchen', 'یخچال', 180, 1),
          ]}
          activeApplianceId="tv-1"
          onSelectAppliance={onSelect}
        />
      </LocaleProvider>,
    );
    expect(screen.getByText('×3 • 80W')).toBeInTheDocument();

    // Remove refrigerator immediately
    rerender(
      <LocaleProvider locale="fa">
        <IsometricBuilding
          appliances={[makeAppliance('tv-1', 'tv', 'living', 'تلویزیون', 80, 3)]}
          activeApplianceId="tv-1"
          onSelectAppliance={onSelect}
        />
      </LocaleProvider>,
    );
    expect(container.querySelector('[data-appliance-icon="refrigerator"]')).not.toBeInTheDocument();
  });
});
