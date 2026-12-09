import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import faLocale from '../../../locales/fa.json';
import {
  IsometricBuilding,
  ApplianceCatalogGrid,
  SelectedAppliancesList,
  LiveEnergySummary,
  CustomApplianceDialog,
  type SelectedAppliance,
} from '@/components/calculator';
import type { ApplianceItem, ApplianceCategoryItem } from '@/api/calculator';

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

const MOCK_CATEGORIES: ApplianceCategoryItem[] = [
  { id: 'cat-1', name: 'روشنایی', slug: 'lighting', display_order: 1, is_active: true },
  { id: 'cat-2', name: 'برودتی و یخچال', slug: 'refrigeration', display_order: 2, is_active: true },
  { id: 'cat-3', name: 'سرمایشی و گرمایشی', slug: 'cooling-heating', display_order: 3, is_active: true },
];

const MOCK_CATALOG: ApplianceItem[] = [
  {
    id: 'app-1',
    name: 'لامپ روشنایی',
    name_en: 'Lighting Bulb',
    category_detail: MOCK_CATEGORIES[0],
    effective_category: 'روشنایی',
    default_power_w: 15,
    default_daily_hours: 6,
    default_quantity: 4,
    is_active: true,
    display_order: 1,
    is_complete: true,
    variants: [
      {
        id: 'var-10w',
        appliance: 'app-1',
        name: 'لامپ ۱۰ وات',
        model_identifier: '10W LED',
        power_w: 10,
        default_daily_hours: 6,
        default_quantity: 4,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
      {
        id: 'var-40w',
        appliance: 'app-1',
        name: 'لامپ ۴۰ وات',
        model_identifier: '40W CFL',
        power_w: 40,
        default_daily_hours: 5,
        default_quantity: 2,
        is_active: true,
        display_order: 2,
        is_complete: true,
      },
    ],
  },
  {
    id: 'app-2',
    name: 'کولر گازی (اسپلیت)',
    name_en: 'Air Conditioner',
    category_detail: MOCK_CATEGORIES[2],
    effective_category: 'سرمایشی و گرمایشی',
    default_power_w: 1200,
    default_daily_hours: 6,
    default_quantity: 1,
    is_active: true,
    display_order: 2,
    is_complete: true,
    variants: [
      {
        id: 'var-12k',
        appliance: 'app-2',
        name: '۱۲۰۰۰ BTU',
        power_w: 1250,
        default_daily_hours: 6,
        default_quantity: 1,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
    ],
  },
];

const MOCK_SELECTED_APPLIANCES: SelectedAppliance[] = [
  {
    id: 'sel-1',
    name: 'لامپ ال‌ای‌دی',
    variantName: '۱۵ وات',
    categorySlug: 'lighting',
    categoryName: 'روشنایی',
    icon: 'lighting',
    power_w: 15,
    quantity: 10,
    usage_hours: 6,
    zone: 'living',
  },
  {
    id: 'sel-2',
    name: 'یخچال ساید',
    categorySlug: 'refrigeration',
    categoryName: 'برودتی و یخچال',
    icon: 'refrigerator',
    power_w: 200,
    quantity: 1,
    usage_hours: 24,
    zone: 'kitchen',
  },
];

describe('Phase 15 — Interactive Load Builder & Isometric Energy Visualization Suite', () => {
  it('IsometricBuilding renders SVG container, zones, and interactive appliances with badges', () => {
    const handleSelect = vi.fn();
    render(
      <IsometricBuilding
        appliances={MOCK_SELECTED_APPLIANCES}
        activeApplianceId="sel-1"
        onSelectAppliance={handleSelect}
      />
    );

    // Header & SVG present
    expect(screen.getByText(/شماتیک ایزومتریک هوشمند ساختمان/i)).toBeInTheDocument();
    expect(screen.getByRole('img')).toBeInTheDocument();

    // Appliance badges in SVG
    expect(screen.getByText('×10 • 15W')).toBeInTheDocument();
    expect(screen.getByText('200W')).toBeInTheDocument();

    // Zone labels
    expect(screen.getAllByText('اتاق نشیمن و کار').length).toBeGreaterThan(0);
    expect(screen.getAllByText('آشپزخانه و برودت').length).toBeGreaterThan(0);
  });

  it('IsometricBuilding toggles between Day and Night illumination modes', () => {
    render(<IsometricBuilding appliances={MOCK_SELECTED_APPLIANCES} />);

    const toggleBtn = screen.getByTitle('حالت شب و روشنایی');
    expect(toggleBtn).toBeInTheDocument();

    // Click toggle to enter night mode
    fireEvent.click(toggleBtn);
    expect(screen.getByTitle('حالت روز')).toBeInTheDocument();
  });

  it('LiveEnergySummary computes exact physical counts, Wh/day, kWh/day, and breakdowns', () => {
    render(<LiveEnergySummary appliances={MOCK_SELECTED_APPLIANCES} />);

    // Total physical appliances = 10 + 1 = 11
    expect(screen.getByText('11')).toBeInTheDocument();

    // Total Wh = (15 * 10 * 6) + (200 * 1 * 24) = 900 + 4800 = 5700 Wh/d
    expect(screen.getByText('5,700')).toBeInTheDocument();

    // Total kWh = 5.7 kWh/day
    expect(screen.getByText('5.7')).toBeInTheDocument();

    // Categories present
    expect(screen.getByText('برودتی و یخچال')).toBeInTheDocument();
    expect(screen.getByText('روشنایی')).toBeInTheDocument();
  });

  it('ApplianceCatalogGrid allows filtering by category, searching, and adding to building', () => {
    const onAdd = vi.fn();
    render(
      <ApplianceCatalogGrid
        catalogAppliances={MOCK_CATALOG}
        categories={MOCK_CATEGORIES}
        onAddAppliance={onAdd}
      />
    );

    // Initial display shows first category expanded (لامپ روشنایی)
    expect(screen.getByText('لامپ روشنایی')).toBeInTheDocument();
    // Second category accordion can be expanded via click
    const coolingBtns = screen.getAllByRole('button', { name: /سرمایشی و گرمایشی/i });
    fireEvent.click(coolingBtns[coolingBtns.length - 1]);
    expect(screen.getByText('کولر گازی (اسپلیت)')).toBeInTheDocument();

    // Filter by search query
    const searchInput = screen.getByPlaceholderText(/جستجو در کاتالوگ/i);
    fireEvent.change(searchInput, { target: { value: 'اسپلیت' } });

    expect(screen.queryByText('لامپ روشنایی')).not.toBeInTheDocument();
    expect(screen.getByText('کولر گازی (اسپلیت)')).toBeInTheDocument();

    // Click Add to Building
    const addBtn = screen.getByRole('button', { name: /افزودن به ساختمان/i });
    fireEvent.click(addBtn);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'کولر گازی (اسپلیت)',
        power_w: 1250,
        icon: 'ac',
      })
    );
  });

  it('SelectedAppliancesList updates quantities, hours, and removes items', () => {
    const onUpdate = vi.fn();
    const onRemove = vi.fn();
    const onAddCustom = vi.fn();

    render(
      <SelectedAppliancesList
        appliances={MOCK_SELECTED_APPLIANCES}
        onUpdateAppliance={onUpdate}
        onRemoveAppliance={onRemove}
        onAddCustomAppliance={onAddCustom}
      />
    );

    expect(screen.getByText('لامپ ال‌ای‌دی')).toBeInTheDocument();

    // Click increase quantity button on first appliance
    const plusBtns = screen.getAllByRole('button', { name: 'افزایش تعداد' });
    fireEvent.click(plusBtns[0]);
    expect(onUpdate).toHaveBeenCalledWith('sel-1', { quantity: 11 });

    // Click remove button on second appliance
    const removeBtns = screen.getAllByRole('button', { name: 'حذف این وسیله' });
    fireEvent.click(removeBtns[1]);
    expect(onRemove).toHaveBeenCalledWith('sel-2');

    // Click custom load button
    const customBtn = screen.getByRole('button', { name: /افزودن بار دلخواه دستی/i });
    fireEvent.click(customBtn);
    expect(onAddCustom).toHaveBeenCalledTimes(1);
  });

  it('CustomApplianceDialog validates and adds custom appliance', () => {
    const onAdd = vi.fn();
    const setOpen = vi.fn();

    render(<CustomApplianceDialog open={true} onOpenChange={setOpen} onAddCustom={onAdd} />);

    expect(screen.getByText('افزودن بار الکتریکی اختصاصی / دستی')).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText(/دستگاه ساکشن/i);
    const powerInput = screen.getByLabelText(/توان الکتریکی/i);
    const hoursInput = screen.getByLabelText(/ساعات کارکرد/i);

    fireEvent.change(nameInput, { target: { value: 'دستگاه جوجه‌کشی' } });
    fireEvent.change(powerInput, { target: { value: '85' } });
    fireEvent.change(hoursInput, { target: { value: '24' } });

    const form = screen.getByRole('dialog').querySelector('form')!;
    fireEvent.submit(form);

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'دستگاه جوجه‌کشی',
        power_w: 85,
        usage_hours: 24,
        icon: 'generic',
      })
    );
  });
});
