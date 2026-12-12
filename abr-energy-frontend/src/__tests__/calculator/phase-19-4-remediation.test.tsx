import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import faLocale from '../../../locales/fa.json';
import enLocale from '../../../locales/en.json';
import arLocale from '../../../locales/ar.json';
import { IsometricBuilding } from '@/components/calculator/isometric/IsometricBuilding';
import { IsometricAirConditioner } from '@/components/calculator/isometric/IsometricApplianceSvgs';
import { EnergyCardVisual } from '@/components/calculator/EnergyCardVisual';
import { EnergyCardModal } from '@/components/calculator/EnergyCardModal';
import { GamificationPanel } from '@/components/calculator/GamificationPanel';
import { SelectedAppliancesList } from '@/components/calculator/SelectedAppliancesList';
import type { SelectedAppliance } from '@/components/calculator/types';
import type { EnergyCardOwner, GamificationProgress } from '@/api/calculator';
import CalculatorPage from '@/app/[locale]/(public)/calculator/page';
import AdminAchievementsPage from '@/app/[locale]/admin/achievements/page';
import axiosInstance from '@/api/axios';

let activeLocale: 'fa' | 'en' | 'ar' = 'en';

function getLocaleObj(loc: 'fa' | 'en' | 'ar') {
  if (loc === 'en') return enLocale;
  if (loc === 'ar') return arLocale;
  return faLocale;
}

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
    t: (key: string) => getNestedTranslation(getLocaleObj(activeLocale), key),
    locale: activeLocale,
    dir: activeLocale === 'en' ? 'ltr' : 'rtl',
    isRTL: activeLocale !== 'en',
  }),
}));

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: { user: { id: string; role: string; is_staff: boolean; email: string } }) => unknown) =>
    selector({ user: { id: 'admin-194', role: 'website_admin', is_staff: true, email: 'admin@test.com' } }),
}));

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => `/${activeLocale}/calculator`,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: { results: [] },
    isLoading: false,
    error: null,
  }),
  useMutation: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
  }),
}));

const SAMPLE_CARD: EnergyCardOwner = {
  id: 'card-194',
  display_name: 'Tehran Solar Residence',
  city: 'Tehran',
  province: 'Tehran',
  panel_count: 6,
  panel_model_name: 'AE-620M',
  panel_rated_power_w: 620,
  actual_array_capacity_w: 3720,
  actual_array_capacity_kw: 3.72,
  battery_type: 'lithium',
  battery_capacity_ah: 173.05,
  battery_energy_kwh: 8.31,
  daily_consumption_wh: 6645,
  daily_consumption_kwh: 6.65,
  psh: 5.0,
  autonomy_days: 1,
  calculated_at: '2026-11-29T10:00:00Z',
  unlocked_achievement_codes: ['first_calculation'],
  is_public: true,
  has_active_share_token: true,
  active_share_token: null,
  phone_collected: true,
  phone_verified: false,
  phone_consent: true,
  sharing_consent: true,
  environmental_metrics: { available: false, reason: 'Unavailable' },
  created_at: '2026-11-29T10:00:00Z',
  updated_at: '2026-11-29T10:00:00Z',
};

const ZERO_PROGRESS: GamificationProgress = {
  total_points: 0,
  level: 1,
  level_key: 'solar_explorer',
  next_level_points: 60,
  progress_pct: 0,
  calculations_count: 0,
  cards_created_count: 0,
  cards_shared_count: 0,
  explored_categories_count: 2,
  unlocked_count: 0,
  total_achievements: 2,
  achievements: [
    {
      id: 'a1',
      code: 'multi_category_explorer',
      title_fa: 'تنوع مصرف',
      title_en: 'Category Explorer',
      title_ar: 'مستكشف الفئات',
      description_fa: '۳ دسته',
      description_en: 'Use 3 categories',
      description_ar: 'استخدم ٣ فئات',
      icon: 'layers',
      category: 'calculator',
      points: 20,
      display_order: 1,
      unlocked: false,
      unlocked_at: null,
    },
  ],
  environmental_metrics: { available: false },
};

const SAMPLE_APPLIANCES: SelectedAppliance[] = [
  {
    id: 'app-ac',
    name: 'Split AC',
    categorySlug: 'cooling-heating',
    categoryName: 'HVAC',
    icon: 'ac',
    power_w: 1200,
    quantity: 1,
    usage_hours: 6,
    isActive: false,
    zone: 'climate',
  },
  {
    id: 'app-led',
    name: 'LED Light',
    categorySlug: 'lighting',
    categoryName: 'Lighting',
    icon: 'lighting',
    power_w: 15,
    quantity: 8,
    usage_hours: 6,
    isActive: true,
    zone: 'living',
  },
];

describe('Phase 19.4 — Solar Calculator Production Readiness Verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    activeLocale = 'en';
  });

  it('maintains 100% i18n key parity across fa, en, ar for calculator, dashboard, energy_card, gamification', () => {
    const namespaces = ['calculator', 'dashboard', 'energy_card', 'gamification'] as const;
    for (const ns of namespaces) {
      const faKeys = Object.keys(faLocale[ns]).sort();
      const enKeys = Object.keys(enLocale[ns]).sort();
      const arKeys = Object.keys(arLocale[ns]).sort();
      expect(enKeys).toEqual(faKeys);
      expect(arKeys).toEqual(faKeys);
    }
  });

  it('renders English calculator completely in LTR with zero Persian characters leaking', async () => {
    activeLocale = 'en';
    vi.mocked(axiosInstance.get).mockResolvedValue({ data: { results: [] } } as never);
    const { container } = render(<CalculatorPage />);

    await waitFor(() => {
      expect(screen.getAllByText('Off-grid solar plant calculator').length).toBeGreaterThanOrEqual(1);
    });
    const rtlSections = container.querySelectorAll('section[dir="rtl"]');
    expect(rtlSections.length).toBe(0);
    // Persian-specific characters (پ چ ژ گ ی ک) must not appear in EN calculator text
    const textContent = container.textContent || '';
    expect(/[پچژگیک]/.test(textContent)).toBe(false);
  });

  it('renders Arabic calculator cleanly in RTL with Arabic localization', async () => {
    activeLocale = 'ar';
    vi.mocked(axiosInstance.get).mockResolvedValue({ data: { results: [] } } as never);
    const { container } = render(<CalculatorPage />);

    await waitFor(() => {
      expect(screen.getAllByText('حاسبة محطة الطاقة الشمسية خارج الشبكة').length).toBeGreaterThanOrEqual(1);
    });
    const rtlSection = container.querySelector('section[dir="rtl"]');
    expect(rtlSection).toBeInTheDocument();
    // Strictly Persian letters (پ چ ژ گ ی) must not appear in AR calculator text
    const textContent = container.textContent || '';
    expect(/[پچژگی]/.test(textContent)).toBe(false);
  });

  it('dynamically updates IsometricBuilding rooftop PV panels for 0, 1, and 15 panels & stops AC breeze when inactive', () => {
    const { container, rerender } = render(
      <IsometricBuilding appliances={SAMPLE_APPLIANCES} panelCount={0} panelRatedPowerW={620} />,
    );
    expect(container.querySelectorAll('[data-testid="rooftop-solar-panel"]').length).toBe(0);

    // AC is inactive -> breeze waves must not render
    const { container: acOff } = render(
      <svg>
        <IsometricAirConditioner
          icon="ac"
          name="Split AC"
          quantity={1}
          power_w={1200}
          usage_hours={6}
          isActive={false}
          onClick={vi.fn()}
          offLabel="Off"
          inactiveLabel="Inactive"
          qtyUnit="pcs"
        />
      </svg>,
    );
    expect(acOff.querySelector('[data-testid="ac-breeze-waves"]')).not.toBeInTheDocument();

    const { container: acOn } = render(
      <svg>
        <IsometricAirConditioner
          icon="ac"
          name="Split AC"
          quantity={1}
          power_w={1200}
          usage_hours={6}
          isActive={true}
          onClick={vi.fn()}
          offLabel="Off"
          inactiveLabel="Inactive"
          qtyUnit="pcs"
        />
      </svg>,
    );
    expect(acOn.querySelector('[data-testid="ac-breeze-waves"]')).toBeInTheDocument();

    rerender(<IsometricBuilding appliances={SAMPLE_APPLIANCES} panelCount={1} panelRatedPowerW={620} />);
    expect(container.querySelectorAll('[data-testid="rooftop-solar-panel"]').length).toBe(2);
    expect(screen.queryByText('1 panels')).not.toBeInTheDocument();
    expect(screen.queryByText(/620W/)).not.toBeInTheDocument();

    rerender(<IsometricBuilding appliances={SAMPLE_APPLIANCES} panelCount={15} panelRatedPowerW={550} />);
    expect(container.querySelectorAll('[data-testid="rooftop-solar-panel"]').length).toBe(12);
    expect(screen.queryByText('15 panels')).not.toBeInTheDocument();
  });

  it('supports keyboard Enter/Space activation on isometric SVG appliance groups', () => {
    const onSelect = vi.fn();
    render(
      <IsometricBuilding
        appliances={SAMPLE_APPLIANCES}
        onSelectAppliance={onSelect}
        panelCount={3}
      />,
    );
    const ledBtn = screen.getByRole('button', { name: /LED Light/i });
    fireEvent.keyDown(ledBtn, { key: 'Enter' });
    fireEvent.keyDown(ledBtn, { key: ' ' });
    expect(onSelect).toHaveBeenCalledWith('app-led');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('prevents duplicate P = P = and B = B = prefixes and eliminates duplicate AE-620M panel option', async () => {
    activeLocale = 'en';
    vi.mocked(axiosInstance.get).mockImplementation(((url: string) => {
      if (url.includes('/panels/')) {
        return Promise.resolve({
          data: {
            results: [
              {
                id: 'pan-custom',
                name: 'AbarEnergy 580W Bifacial',
                model_name: 'AE-580B',
                brand: 'AbarEnergy',
                rated_power_w: 580,
                is_active: true,
                is_default: true,
              },
              {
                id: 'pan-620',
                name: 'AbarEnergy 620W Mono',
                model_name: 'AE-620M',
                brand: 'AbarEnergy',
                rated_power_w: 620,
                is_active: true,
                is_default: false,
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { results: [] } });
    }) as never);

    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: {
        energy: { total_energy_wh: 4320, total_energy_kwh: 4.32, unit: 'Wh/day', appliances: [] },
        solar: {
          formula: 'P = E / (PSH * 0.76)',
          coefficient: 0.76,
          psh: 5.0,
          required_panel_power_w: 1136.84,
          required_panel_power_kw: 1.14,
          breakdown: 'P = 4,320.00 / (5.00 * 0.76) = 1,136.84 W',
          panel_count: 2,
          panel_rated_power_w: 580,
          panel_model_name: 'AE-580B',
          panel_name: 'AbarEnergy 580W Bifacial',
          panel_brand: 'AbarEnergy',
          actual_array_capacity_w: 1160,
          actual_array_capacity_kw: 1.16,
          panel_breakdown: 'ceil(1,136.84 W / 580.00 W) = 2 panels',
        },
        battery: {
          formula: 'B = (1.25 * E * D) / V',
          coefficient: 1.25,
          battery_type: 'lithium',
          nominal_voltage_v: 48,
          autonomy_days: 1.0,
          battery_capacity_ah: 112.5,
          battery_energy_wh: 5400,
          battery_energy_kwh: 5.4,
          breakdown: 'B = (1.25 * 4,320.00 * 1.00) / 48 = 112.50 Ah',
        },
        assumptions: [],
      },
    } as never);

    render(<CalculatorPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Calculate' })).toBeInTheDocument();
    });

    // Phase 22: No internal panel model/wattage or raw formula leakage in public UI
    expect(screen.queryByText(/Reference panel rated power/)).not.toBeInTheDocument();
    expect(screen.queryByText(/AE-620M/)).not.toBeInTheDocument();
    expect(screen.queryByText(/P = E \/ \(PSH/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Calculate' }));

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/calculate/',
        expect.objectContaining({ save_history: true }),
      );
    });

    expect(screen.queryByText(/P = P =/)).not.toBeInTheDocument();
    expect(screen.queryByText(/B = B =/)).not.toBeInTheDocument();
  });

  it('makes Appliance Builder empty state genuinely reachable with reset defaults option', () => {
    const onClearAll = vi.fn();
    const onResetDefaults = vi.fn();
    const { rerender } = render(
      <SelectedAppliancesList
        appliances={SAMPLE_APPLIANCES}
        onUpdateAppliance={vi.fn()}
        onRemoveAppliance={vi.fn()}
        onAddCustomAppliance={vi.fn()}
        onClearAll={onClearAll}
        onResetDefaults={onResetDefaults}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(onClearAll).toHaveBeenCalledTimes(1);

    rerender(
      <SelectedAppliancesList
        appliances={[]}
        onUpdateAppliance={vi.fn()}
        onRemoveAppliance={vi.fn()}
        onAddCustomAppliance={vi.fn()}
        onClearAll={onClearAll}
        onResetDefaults={onResetDefaults}
      />,
    );

    expect(screen.getByText('No appliances selected.')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Reset Defaults' })[0]);
    expect(onResetDefaults).toHaveBeenCalledTimes(1);
  });

  it('handles EnergyCardModal reopened public link state without exposed token & non-required phone hint, plus Gamification first-use progress', () => {
    render(
      <EnergyCardModal
        open={true}
        onOpenChange={vi.fn()}
        card={SAMPLE_CARD}
        onCardUpdated={vi.fn()}
      />,
    );

    expect(screen.queryByText(/Mobile Number.* \*/)).not.toBeInTheDocument();
    expect(screen.getByText('(public link only)')).toBeInTheDocument();
    expect(screen.getByText(/Public sharing is active for this card/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Regenerate Token' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Revoke Public Sharing' })).toBeInTheDocument();

    const { container } = render(<EnergyCardVisual card={SAMPLE_CARD} compact />);
    expect(container.querySelector('.truncate')).toBeNull();

    render(<GamificationPanel progress={ZERO_PROGRESS} />);
    expect(screen.getByText(/Run your first solar calculation to earn points and unlock badges/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View Achievements' }));
    expect(screen.getByText('Progress: 2 / 3')).toBeInTheDocument();
  });

  it('localizes AdminAchievementsPage headers and shows automatic-rule policy notice', async () => {
    activeLocale = 'en';
    vi.mocked(axiosInstance.get).mockResolvedValue({ data: { results: [] } } as never);
    render(<AdminAchievementsPage />);
    expect(screen.getByText('Achievements & Gamification')).toBeInTheDocument();
    expect(screen.getByText(/Unlock rules are currently code-driven/)).toBeInTheDocument();
    expect(await screen.findByText('Title (FA / EN)')).toBeInTheDocument();
    expect(screen.getAllByText('Code').length).toBeGreaterThanOrEqual(1);
  });
});
