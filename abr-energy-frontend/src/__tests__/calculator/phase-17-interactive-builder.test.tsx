import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import faLocale from '../../../locales/fa.json';
import {
  IsometricBuilding,
  SelectedAppliancesList,
  LiveEnergySummary,
  type SelectedAppliance,
} from '@/components/calculator';
import type { ApplianceItem } from '@/api/calculator';

function getNestedTranslation(obj: unknown, path: string): string {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    t: (key: string) => getNestedTranslation(faLocale, key),
    locale: 'fa' as const,
    dir: 'rtl' as const,
    isRTL: true,
  }),
}));

const CATALOG_APPLIANCES: ApplianceItem[] = [
  {
    id: 'cat-app-bulb',
    name: 'لامپ روشنایی',
    name_en: 'LED Bulb',
    effective_category: 'روشنایی',
    default_power_w: 15,
    default_daily_hours: 6,
    min_daily_hours: 1,
    max_daily_hours: 14,
    default_quantity: 4,
    is_active: true,
    display_order: 1,
    is_complete: true,
    variants: [
      {
        id: 'var-15w',
        appliance: 'cat-app-bulb',
        name: 'لامپ ۱۵ وات',
        power_w: 15,
        default_daily_hours: 6,
        min_daily_hours: 1,
        max_daily_hours: 12,
        default_quantity: 4,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
      {
        id: 'var-60w',
        appliance: 'cat-app-bulb',
        name: 'لامپ ۶۰ وات',
        power_w: 60,
        default_daily_hours: 5,
        min_daily_hours: 1,
        max_daily_hours: 10,
        default_quantity: 2,
        is_active: true,
        display_order: 2,
        is_complete: true,
      },
    ],
  },
];

const SELECTED_ITEMS: SelectedAppliance[] = [
  {
    id: 'sel-bulb',
    catalogId: 'cat-app-bulb',
    variantId: 'var-15w',
    name: 'لامپ روشنایی',
    variantName: 'لامپ ۱۵ وات',
    categorySlug: 'lighting',
    categoryName: 'روشنایی',
    icon: 'lighting',
    power_w: 15,
    quantity: 8,
    usage_hours: 6,
    default_hours: 6,
    min_hours: 1,
    max_hours: 12,
    isActive: true,
    zone: 'living',
  },
  {
    id: 'sel-fridge',
    catalogId: 'cat-app-fridge',
    name: 'یخچال و فریزر',
    categorySlug: 'refrigeration',
    categoryName: 'برودتی و یخچال',
    icon: 'refrigerator',
    power_w: 150,
    quantity: 1,
    usage_hours: 24,
    default_hours: 24,
    min_hours: 12,
    max_hours: 24,
    isActive: false,
    zone: 'kitchen',
  },
];

describe('Phase 17 — Interactive Appliance Builder & Dynamic Isometric Building', () => {
  it('SelectedAppliancesList enforces allowed hours range and locks catalog power', () => {
    const onUpdate = vi.fn();
    render(
      <SelectedAppliancesList
        appliances={SELECTED_ITEMS}
        catalogAppliances={CATALOG_APPLIANCES}
        onUpdateAppliance={onUpdate}
        onRemoveAppliance={vi.fn()}
        onAddCustomAppliance={vi.fn()}
      />
    );

    // Catalog-linked appliance shows read-only power badge instead of editable power input
    expect(screen.getByText('15 W')).toBeInTheDocument();
    expect(screen.getByText('150 W')).toBeInTheDocument();

    // Slider has min/max from catalog item
    const bulbSlider = screen.getByLabelText('ساعت کارکرد لامپ روشنایی') as HTMLInputElement;
    expect(bulbSlider.min).toBe('1');
    expect(bulbSlider.max).toBe('12');

    // Out-of-range value gets clamped to max=12
    fireEvent.change(bulbSlider, { target: { value: '20' } });
    expect(onUpdate).toHaveBeenCalledWith('sel-bulb', { usage_hours: 12 });
  });

  it('SelectedAppliancesList toggles active/inactive state', () => {
    const onUpdate = vi.fn();
    render(
      <SelectedAppliancesList
        appliances={SELECTED_ITEMS}
        catalogAppliances={CATALOG_APPLIANCES}
        onUpdateAppliance={onUpdate}
        onRemoveAppliance={vi.fn()}
        onAddCustomAppliance={vi.fn()}
      />
    );

    // First item is active -> button says غیرفعال کردن تجهیز
    const disableBtn = screen.getByRole('button', { name: 'غیرفعال کردن تجهیز' });
    fireEvent.click(disableBtn);
    expect(onUpdate).toHaveBeenCalledWith('sel-bulb', { isActive: false });

    // Second item is inactive -> button says فعال کردن تجهیز
    const enableBtn = screen.getByRole('button', { name: 'فعال کردن تجهیز' });
    fireEvent.click(enableBtn);
    expect(onUpdate).toHaveBeenCalledWith('sel-fridge', { isActive: true });
  });

  it('LiveEnergySummary excludes inactive appliances from total energy and counts', () => {
    render(<LiveEnergySummary appliances={SELECTED_ITEMS} />);

    // Only bulb is active: 8 * 15W * 6h = 720 Wh/d (0.72 kWh/d), physical count = 8
    expect(screen.getByText('720')).toBeInTheDocument();
    expect(screen.getByText('0.72')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('IsometricBuilding renders active count and dimmed inactive badge', () => {
    render(<IsometricBuilding appliances={SELECTED_ITEMS} />);

    expect(screen.getByText('1 فعال / 2 نوع')).toBeInTheDocument();
    expect(screen.getByText('×8 • 15W')).toBeInTheDocument();
    expect(screen.getByText('خاموش')).toBeInTheDocument();
  });
});
