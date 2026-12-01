import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EnergyCardVisual } from '@/components/calculator/EnergyCardVisual';
import { EnergyCardModal } from '@/components/calculator/EnergyCardModal';
import { GamificationPanel } from '@/components/calculator/GamificationPanel';
import type { EnergyCardOwner, GamificationProgress } from '@/api/calculator';

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    locale: 'fa',
    isRTL: true,
    t: (key: string) => key,
  }),
}));

const mockPublish = vi.fn();
const mockDownload = vi.fn();
const mockRevoke = vi.fn();
const mockRegen = vi.fn();

vi.mock('@/api/calculator', async () => {
  const actual = await vi.importActual<typeof import('@/api/calculator')>('@/api/calculator');
  return {
    ...actual,
    energyCardApi: {
      ...actual.energyCardApi,
      publishCard: (...args: unknown[]) => mockPublish(...args),
      downloadPng: (...args: unknown[]) => mockDownload(...args),
      revokeCard: (...args: unknown[]) => mockRevoke(...args),
      regenerateToken: (...args: unknown[]) => mockRegen(...args),
    },
  };
});

const SAMPLE_CARD: EnergyCardOwner = {
  id: 'card-uuid-1',
  display_name: 'خانه خورشیدی تهران',
  city: 'تهران',
  province: 'تهران',
  panel_count: 6,
  panel_model_name: 'AE-620M',
  panel_rated_power_w: 620,
  actual_array_capacity_w: 3720,
  actual_array_capacity_kw: 3.72,
  battery_type: 'lithium',
  battery_capacity_ah: 320,
  battery_energy_kwh: 15.36,
  daily_consumption_wh: 12000,
  daily_consumption_kwh: 12,
  psh: 5.2,
  autonomy_days: 1,
  calculated_at: '2026-11-25T10:00:00Z',
  unlocked_achievement_codes: ['first_calculation'],
  is_public: false,
  active_share_token: null,
  phone_collected: false,
  phone_verified: false,
  phone_consent: false,
  sharing_consent: false,
  environmental_metrics: { available: false, reason: 'No approved factors' },
  created_at: '2026-11-25T10:00:00Z',
  updated_at: '2026-11-25T10:00:00Z',
};

const SAMPLE_PROGRESS: GamificationProgress = {
  total_points: 75,
  level: 2,
  level_key: 'energy_planner',
  next_level_points: 120,
  progress_pct: 35,
  calculations_count: 2,
  cards_created_count: 1,
  cards_shared_count: 0,
  explored_categories_count: 2,
  unlocked_count: 3,
  total_achievements: 8,
  achievements: [
    {
      id: 'a1',
      code: 'first_calculation',
      title_fa: 'نخستین محاسبه خورشیدی',
      title_en: 'First Solar Calculation',
      title_ar: 'أول حساب شمسي',
      description_fa: 'توضیح',
      description_en: 'Desc',
      description_ar: 'وصف',
      icon: 'sun',
      category: 'calculator',
      points: 25,
      display_order: 1,
      unlocked: true,
      unlocked_at: '2026-11-25T10:00:00Z',
    },
    {
      id: 'a2',
      code: 'energy_card_shared',
      title_fa: 'انتشار کارت عمومی',
      title_en: 'Solar Ambassador',
      title_ar: 'سفير الطاقة الشمسية',
      description_fa: 'توضیح ۲',
      description_en: 'Desc 2',
      description_ar: 'وصف ۲',
      icon: 'share-2',
      category: 'sharing',
      points: 50,
      display_order: 2,
      unlocked: false,
      unlocked_at: null,
    },
  ],
  newly_unlocked: [
    {
      id: 'a1',
      code: 'first_calculation',
      title_fa: 'نخستین محاسبه خورشیدی',
      title_en: 'First Solar Calculation',
      title_ar: 'أول حساب شمسي',
      description_fa: 'توضیح',
      description_en: 'Desc',
      description_ar: 'وصف',
      icon: 'sun',
      category: 'calculator',
      points: 25,
      display_order: 1,
    },
  ],
  environmental_metrics: { available: false, reason: 'No approved factors' },
};

describe('Phase 18: Energy Card & Gamification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders EnergyCardVisual with RTL, KPIs, and QR code when shareUrl is provided', () => {
    render(
      <EnergyCardVisual
        card={SAMPLE_CARD}
        shareUrl="https://abarenergy.ir/fa/energy-card/tok-123"
      />,
    );

    expect(screen.getByTestId('energy-card-visual')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('خانه خورشیدی تهران')).toBeInTheDocument();
    expect(screen.getByText('3.72 kW')).toBeInTheDocument();
    expect(screen.getByText('320 Ah')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /QR Code/i })).toBeInTheDocument();
  });

  it('requires valid phone and explicit consent before publishing Energy Card', async () => {
    const onCardUpdated = vi.fn();
    mockPublish.mockResolvedValue({
      card: {
        ...SAMPLE_CARD,
        is_public: true,
        active_share_token: 'secure-tok-abc',
        phone_consent: true,
        sharing_consent: true,
      },
      share_token: 'secure-tok-abc',
      newly_unlocked: [],
      gamification: SAMPLE_PROGRESS,
    });

    render(
      <EnergyCardModal
        open={true}
        onOpenChange={() => {}}
        card={SAMPLE_CARD}
        onCardUpdated={onCardUpdated}
      />,
    );

    // Attempt publish without phone/consent -> API must not be called
    fireEvent.click(screen.getByText('energy_card.publish_and_share'));
    expect(mockPublish).not.toHaveBeenCalled();

    // Enter valid phone & check both consents
    fireEvent.change(screen.getByPlaceholderText('09123456789'), {
      target: { value: '09123456789' },
    });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);

    fireEvent.click(screen.getByText('energy_card.publish_and_share'));

    await waitFor(() => {
      expect(mockPublish).toHaveBeenCalledWith('card-uuid-1', expect.objectContaining({
        phone_number: '09123456789',
        phone_consent: true,
        sharing_consent: true,
      }));
      expect(onCardUpdated).toHaveBeenCalled();
    });
  });

  it('renders GamificationPanel progress, newly unlocked banner, and expandable achievements', () => {
    render(<GamificationPanel progress={SAMPLE_PROGRESS} />);

    expect(screen.getByTestId('gamification-panel')).toBeInTheDocument();
    expect(screen.getByText('gamification.newly_unlocked_title')).toBeInTheDocument();
    expect(screen.getByText(/75 gamification\.points_unit/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('gamification.view_achievements'));
    expect(screen.getByText('نخستین محاسبه خورشیدی')).toBeInTheDocument();
    expect(screen.getByText('انتشار کارت عمومی')).toBeInTheDocument();
  });
});
