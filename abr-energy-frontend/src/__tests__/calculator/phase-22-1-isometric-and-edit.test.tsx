import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LocaleProvider } from '@/i18n';
import { IsometricBuilding } from '@/components/calculator/isometric/IsometricBuilding';
import {
  resolveApplianceRepresentation,
  restoreAppliancesFromHistory,
} from '@/components/calculator/isometric/applianceRepresentation';
import type { ApplianceItem, CalculationHistoryDetail } from '@/api/calculator';
import type { SelectedAppliance } from '@/components/calculator/types';
import CalculatorPage from '@/app/[locale]/(public)/calculator/page';
import axiosInstance from '@/api/axios';
import { energyCardApi } from '@/api/calculator';

const pushMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/fa/calculator',
  useSearchParams: () => currentSearchParams,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/api/calculator', async () => {
  const actual = await vi.importActual<typeof import('@/api/calculator')>('@/api/calculator');
  return {
    ...actual,
    energyCardApi: {
      ...actual.energyCardApi,
      getHistoryDetail: vi.fn(),
    },
  };
});

const MOCK_CATALOG: ApplianceItem[] = [
  {
    id: 'app-tv-uuid',
    name: 'تلویزیون و صوتی',
    name_en: 'Television & Audio',
    name_ar: 'تلفاز وصوتيات',
    icon: 'tv',
    effective_category: 'صوتی و تصویری',
    category_detail: {
      id: 'cat-display',
      name: 'صوتی و تصویری',
      name_en: 'Display & Audio',
      name_ar: 'الصوتيات والمرئيات',
      slug: 'display-audio',
      display_order: 4,
      is_active: true,
    },
    default_power_w: 80,
    default_daily_hours: 5,
    default_quantity: 1,
    min_daily_hours: 1,
    max_daily_hours: 18,
    is_active: true,
    display_order: 3,
    is_complete: true,
    variants: [
      {
        id: 'var-tv-43',
        appliance: 'app-tv-uuid',
        name: 'تلویزیون LED ۴۳ اینچ',
        name_en: 'LED TV 43"',
        name_ar: 'شاشة LED ٤٣ بوصة',
        model_identifier: '43-inch LED',
        power_w: 75,
        default_daily_hours: 5,
        default_quantity: 1,
        min_daily_hours: 1,
        max_daily_hours: 18,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
    ],
  },
  {
    id: 'app-fridge-uuid',
    name: 'یخچال و فریزر',
    name_en: 'Refrigerator & Freezer',
    name_ar: 'ثلاجة ومجمد',
    icon: 'refrigerator',
    effective_category: 'برودتی و یخچال',
    category_detail: {
      id: 'cat-fridge',
      name: 'برودتی و یخچال',
      name_en: 'Refrigeration',
      name_ar: 'التبريد والثلاجات',
      slug: 'refrigeration',
      display_order: 2,
      is_active: true,
    },
    default_power_w: 150,
    default_daily_hours: 24,
    default_quantity: 1,
    min_daily_hours: 12,
    max_daily_hours: 24,
    is_active: true,
    display_order: 2,
    is_complete: true,
    variants: [
      {
        id: 'var-fridge-combo',
        appliance: 'app-fridge-uuid',
        name: 'کمبو ۱۶ فوت',
        name_en: 'Combo 16ft',
        name_ar: 'كومبو ١٦ قدم',
        model_identifier: 'Combo 16ft',
        power_w: 180,
        default_daily_hours: 24,
        default_quantity: 1,
        min_daily_hours: 12,
        max_daily_hours: 24,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
    ],
  },
];

describe('Phase 22.1 — Appliance Representation, Isometric Views & Edit-State Restoration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentSearchParams = new URLSearchParams();
    if (typeof globalThis.IntersectionObserver === 'undefined') {
      globalThis.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof IntersectionObserver;
    }
  });

  it('resolves representations by stable icon/categorySlug and falls back cleanly for FA/EN/AR/unknown', () => {
    // Stable icon takes precedence regardless of arbitrary name
    const tvRep = resolveApplianceRepresentation({ icon: 'tv', name: 'Custom Renamed Load' });
    expect(tvRep.iconKey).toBe('tv');
    expect(tvRep.zone).toBe('living');
    expect(tvRep.isFallback).toBe(false);
    expect(tvRep.resolutionSource).toBe('catalog-icon');

    const washerRep = resolveApplianceRepresentation({ icon: 'washing_machine', name: 'ماشین لباسشویی' });
    expect(washerRep.iconKey).toBe('washing_machine');
    expect(washerRep.zone).toBe('utility');

    const fanRep = resolveApplianceRepresentation({ icon: 'fan', name: 'پنکه سقفی' });
    expect(fanRep.iconKey).toBe('fan');
    expect(fanRep.zone).toBe('climate');

    // Category slug resolution
    const fridgeRep = resolveApplianceRepresentation({ categorySlug: 'refrigeration', name: 'دستگاه خنک‌کننده' });
    expect(fridgeRep.iconKey).toBe('refrigerator');
    expect(fridgeRep.zone).toBe('kitchen');
    expect(fridgeRep.resolutionSource).toBe('category-slug');

    // Keyword fallback in FA / EN / AR
    expect(resolveApplianceRepresentation({ name: 'تلویزیون ال ای دی' }).iconKey).toBe('tv');
    expect(resolveApplianceRepresentation({ name: 'Television OLED' }).iconKey).toBe('tv');
    expect(resolveApplianceRepresentation({ name: 'تلفاز ذكي' }).iconKey).toBe('tv');

    // Unknown fallback
    const unknownRep = resolveApplianceRepresentation({ name: 'Specialized Lab Instrument' });
    expect(unknownRep.iconKey).toBe('generic');
    expect(unknownRep.isFallback).toBe(true);
    expect(unknownRep.resolutionSource).toBe('default-fallback');
  });

  it('restores active catalog, variant, custom, inactive/deleted, and legacy snapshot items accurately', () => {
    const histItems: CalculationHistoryDetail['appliances'] = [
      {
        is_custom: false,
        appliance_id: 'app-tv-uuid',
        variant_id: 'var-tv-43',
        name: 'تلویزیون و صوتی (تلویزیون LED ۴۳ اینچ)',
        power_w: 75,
        quantity: 3,
        usage_hours: 6,
      },
      {
        is_custom: true,
        name: 'ماشین لباسشویی',
        power_w: 500,
        quantity: 1,
        usage_hours: 1.5,
      },
      {
        is_custom: false,
        appliance_id: 'deleted-app-uuid',
        variant_id: null,
        name: 'پنکه ایستاده قدیمی',
        power_w: 65,
        quantity: 2,
        usage_hours: 8,
        icon: 'fan',
        category_slug: 'cooling-heating',
        catalog_is_active: false,
      },
      {
        name: 'ثلاجة منزلية',
        power_w: 140,
        quantity: 1,
        usage_hours: 24,
      },
    ];

    const restored = restoreAppliancesFromHistory(histItems, MOCK_CATALOG, 'fa');
    expect(restored).toHaveLength(4);

    // 1. Active catalog TV + variant
    expect(restored[0].catalogId).toBe('app-tv-uuid');
    expect(restored[0].variantId).toBe('var-tv-43');
    expect(restored[0].icon).toBe('tv');
    expect(restored[0].zone).toBe('living');
    expect(restored[0].quantity).toBe(3);
    expect(restored[0].usage_hours).toBe(6);
    expect(restored[0].isLegacySnapshot).toBe(false);

    // 2. Custom washing machine
    expect(restored[1].custom_power_allowed).toBe(true);
    expect(restored[1].icon).toBe('washing_machine');
    expect(restored[1].zone).toBe('utility');

    // 3. Deleted/inactive catalog item preserved as editable legacy snapshot
    expect(restored[2].catalogId).toBeUndefined();
    expect(restored[2].isLegacySnapshot).toBe(true);
    expect(restored[2].custom_power_allowed).toBe(true);
    expect(restored[2].icon).toBe('fan');
    expect(restored[2].zone).toBe('climate');
    expect(restored[2].quantity).toBe(2);

    // 4. Old snapshot without appliance_id (Arabic name fallback)
    expect(restored[3].icon).toBe('refrigerator');
    expect(restored[3].zone).toBe('kitchen');
  });

  it('IsometricBuilding switches views without losing state, renders distinct icons, and respects reduced motion', () => {
    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMediaMock);

    const sample: SelectedAppliance[] = [
      {
        id: 'a-1',
        name: 'TV',
        categorySlug: 'display-audio',
        categoryName: 'Display',
        icon: 'tv',
        power_w: 80,
        quantity: 2,
        usage_hours: 5,
        zone: 'living',
      },
      {
        id: 'a-2',
        name: 'Washer',
        categorySlug: 'kitchen-home',
        categoryName: 'Utility',
        icon: 'washing_machine',
        power_w: 500,
        quantity: 1,
        usage_hours: 1,
        zone: 'utility',
      },
    ];

    const { container } = render(
      <LocaleProvider locale="en">
        <IsometricBuilding appliances={sample} panelCount={4} />
      </LocaleProvider>,
    );

    expect(container.querySelector('[data-appliance-icon="tv"]')).toBeInTheDocument();
    expect(container.querySelector('[data-appliance-icon="washing_machine"]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-testid="rooftop-solar-panel"]').length).toBe(4);
    expect(container.querySelectorAll('animate').length).toBe(0); // reduced motion respected

    // Switch to rooftop view
    fireEvent.click(screen.getByTestId('view-btn-rooftop'));
    expect(container.querySelector('[data-view-mode="rooftop"]')).toBeInTheDocument();
    expect(container.querySelector('svg[role="img"]')?.getAttribute('viewBox')).toBe('215 25 570 360');
    // Appliances remain intact
    expect(container.querySelector('[data-appliance-icon="tv"]')).toBeInTheDocument();

    // Switch to interior view
    fireEvent.click(screen.getByTestId('view-btn-interior'));
    expect(container.querySelector('[data-view-mode="interior"]')).toBeInTheDocument();

    // Tap/click TV to open tooltip
    const tvGroup = container.querySelector('[data-appliance-icon="tv"] [role="button"]')!;
    fireEvent.click(tvGroup);
    expect(screen.getByTestId('isometric-appliance-tooltip')).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('restores TV and Fridge with correct isometric representations in ?edit=<id>, updates TV qty, and recalculates without auto-submitting on load', async () => {
    currentSearchParams = new URLSearchParams('edit=hist-221');

    (axiosInstance.get as ReturnType<typeof vi.fn>).mockImplementation((url: string) => {
      if (url === '/calculator/catalog/provinces/') {
        return Promise.resolve({
          data: { results: [{ id: 'prov-1', name: 'تهران', name_en: 'Tehran', slug: 'tehran', is_active: true }] },
        });
      }
      if (url === '/calculator/catalog/categories/') {
        return Promise.resolve({ data: { results: [] } });
      }
      if (url === '/calculator/catalog/appliances/') {
        return Promise.resolve({ data: { results: MOCK_CATALOG } });
      }
      if (url === '/calculator/catalog/cities/') {
        return Promise.resolve({
          data: {
            results: [
              { id: 'city-1', province: 'prov-1', name: 'تهران', name_en: 'Tehran', psh: 5.1, is_active: true },
            ],
          },
        });
      }
      return Promise.resolve({ data: { results: [] } });
    });

    (energyCardApi.getHistoryDetail as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'hist-221',
      city: 'تهران',
      system_type: 'off_grid',
      daily_consumption: '4.60',
      irradiation: '5.10',
      battery_type: 'lithium',
      panel_capacity: '1.24',
      panel_count: 2,
      battery_capacity: '200',
      autonomy_days: '2.00',
      appliances: [
        {
          is_custom: false,
          appliance_id: 'app-tv-uuid',
          variant_id: 'var-tv-43',
          name: 'تلویزیون و صوتی (تلویزیون LED ۴۳ اینچ)',
          power_w: 75,
          quantity: 2,
          usage_hours: 5,
        },
        {
          is_custom: false,
          appliance_id: 'app-fridge-uuid',
          variant_id: 'var-fridge-combo',
          name: 'یخچال و فریزر (کمبو ۱۶ فوت)',
          power_w: 180,
          quantity: 1,
          usage_hours: 24,
        },
      ],
      has_pdf: true,
      created_at: '2026-12-03T00:00:00Z',
    });

    (axiosInstance.post as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { history_id: 'hist-221-new', success: true },
    });

    const { container } = render(
      <LocaleProvider locale="fa">
        <CalculatorPage />
      </LocaleProvider>,
    );

    await waitFor(() => {
      expect(energyCardApi.getHistoryDetail).toHaveBeenCalledWith('hist-221');
      expect(container.querySelector('[data-appliance-icon="tv"]')).toBeInTheDocument();
      expect(container.querySelector('[data-appliance-icon="refrigerator"]')).toBeInTheDocument();
      expect(container.textContent).toContain('×2');
    });

    // Must NOT auto-calculate on entering Edit mode
    expect(axiosInstance.post).not.toHaveBeenCalled();

    // Verify TV quantity=2 is reflected in schematic badge
    expect(container.textContent).toContain('×2');

    // Increase TV quantity from 2 to 3 in SelectedAppliancesList
    const incButtons = screen.getAllByLabelText(/افزایش تعداد/i);
    expect(incButtons.length).toBeGreaterThan(0);
    fireEvent.click(incButtons[0]);

    await waitFor(() => {
      expect(container.textContent).toContain('×3');
    });

    // Explicitly click Calculate
    const calcBtn = screen.getByRole('button', { name: /calculate|محاسبه/i });
    fireEvent.click(calcBtn);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/calculate/',
        expect.objectContaining({
          city: 'تهران',
          autonomy_days: 2,
          battery_type: 'lithium',
          appliances: expect.arrayContaining([
            expect.objectContaining({
              appliance_id: 'app-tv-uuid',
              variant_id: 'var-tv-43',
              quantity: 3,
              usage_hours: 5,
            }),
          ]),
        }),
      );
      expect(pushMock).toHaveBeenCalledWith('/fa/calculator/results/hist-221-new');
    });
  });
});
