import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import enLocale from '../../../../../locales/en.json';
import CalculationsPage from './page';
import axiosInstance from '@/api/axios';
import { energyCardApi } from '@/api/calculator';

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
    t: (key: string) => getNestedTranslation(enLocale, key),
    locale: 'en' as const,
    dir: 'ltr' as const,
    isRTL: false,
  }),
}));

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: { isAuthenticated: boolean }) => unknown) =>
    selector({ isAuthenticated: true }),
}));

let mockQueryData: unknown = null;
const mockRefetch = vi.fn();

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: mockQueryData,
    isLoading: false,
    error: null,
    refetch: mockRefetch,
  }),
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
  }),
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
      createCard: vi.fn(),
      getCard: vi.fn(),
    },
  };
});

describe('Phase 19.4 Scope C — Customer Calculation History Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockQueryData = {
      count: 1,
      results: [
        {
          id: 'hist-194',
          city: 'Shiraz',
          system_type: 'off_grid',
          daily_consumption: 4.8,
          daily_consumption_wh: 4800,
          irradiation: 5.5,
          battery_type: 'lithium',
          nominal_voltage_v: 48,
          panel_capacity: 1.15,
          actual_array_capacity_kw: 1.24,
          actual_array_capacity_w: 1240,
          panel_count: 2,
          panel_model_name: 'AE-620M',
          panel_rated_power_w: 620,
          battery_capacity: 125,
          battery_energy_kwh: 6.0,
          autonomy_days: 1,
          appliances: [
            { name: 'Refrigerator', wattage: 150, quantity: 1, hours_per_day: 24, daily_wh: 3600 },
          ],
          has_pdf: true,
          energy_card: null,
          estimated_cost: 0,
          roi_years: 0,
          created_at: '2026-11-29T10:00:00Z',
        },
      ],
    };
  });

  it('displays persisted engineering snapshots without fake $0.00 USD or 0 yrs ROI', () => {
    render(<CalculationsPage />);

    expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
    expect(screen.queryByText(/0\s*yrs/i)).not.toBeInTheDocument();
    expect(screen.getAllByText('Shiraz').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('1.24 kW').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('2 (620W)')).toBeInTheDocument();
    expect(screen.getByText('125 Ah')).toBeInTheDocument();
  });

  it('opens detail modal with appliance snapshot, unavailable financial note, PDF export, and Energy Card creation', async () => {
    window.URL.createObjectURL = vi.fn().mockReturnValue('blob:hist-pdf');
    window.URL.revokeObjectURL = vi.fn();
    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: new Uint8Array([37, 80, 68, 70]),
    } as never);
    vi.mocked(energyCardApi.createCard).mockResolvedValueOnce({
      card: {
        id: 'ec-new-194',
        display_name: 'Shiraz Solar System',
        city: 'Shiraz',
        province: '',
        panel_count: 2,
        panel_model_name: 'AE-620M',
        panel_rated_power_w: 620,
        actual_array_capacity_w: 1240,
        actual_array_capacity_kw: 1.24,
        battery_type: 'lithium',
        battery_capacity_ah: 125,
        battery_energy_kwh: 6.0,
        daily_consumption_wh: 4800,
        daily_consumption_kwh: 4.8,
        psh: 5.5,
        autonomy_days: 1,
        calculated_at: '2026-11-29T10:00:00Z',
        unlocked_achievement_codes: [],
        is_public: false,
        phone_collected: false,
        phone_verified: false,
        phone_consent: false,
        sharing_consent: false,
        environmental_metrics: { available: false },
        created_at: '2026-11-29T10:00:00Z',
        updated_at: '2026-11-29T10:00:00Z',
      },
      newly_unlocked: [],
      gamification: {} as never,
    });

    render(<CalculationsPage />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Calculation Details' })[0]);

    await waitFor(() => {
      expect(screen.getByText('Recorded Appliances Snapshot')).toBeInTheDocument();
    });
    expect(screen.getByText('Refrigerator')).toBeInTheDocument();
    expect(screen.getByText('3,600 Wh')).toBeInTheDocument();
    expect(
      screen.getByText(/Cost and ROI estimates are unavailable until approved pricing rules are configured/i),
    ).toBeInTheDocument();

    const pdfButtons = screen.getAllByRole('button', { name: 'Download PDF' });
    fireEvent.click(pdfButtons[pdfButtons.length - 1]);
    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/pdf/',
        { history_id: 'hist-194', lang: 'en' },
        { responseType: 'blob' },
      );
    });

    const cardButtons = screen.getAllByRole('button', { name: 'Create Energy Card' });
    fireEvent.click(cardButtons[cardButtons.length - 1]);
    await waitFor(() => {
      expect(energyCardApi.createCard).toHaveBeenCalledWith({ history_id: 'hist-194' });
    });
  });
});
