import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CalculatorPage from '@/app/[locale]/(public)/calculator/page';
import axiosInstance from '@/api/axios';

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => '/fa/calculator',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('Phase 22 — Independent Results Navigation & No Inline Stale Results', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axiosInstance.get).mockImplementation((url: string) => {
      if (url.includes('/catalog/appliances/')) return Promise.resolve({ data: { results: [] } });
      if (url.includes('/catalog/categories/')) return Promise.resolve({ data: { results: [] } });
      if (url.includes('/catalog/provinces/')) return Promise.resolve({ data: { results: [] } });
      return Promise.resolve({ data: {} });
    });
  });

  it('redirects to independent results page on calculate and never renders stale inline results on input page', async () => {
    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: {
        energy: { total_energy_wh: 4320, total_energy_kwh: 4.32, unit: 'Wh/day', appliances: [] },
        solar: {
          psh: 5.0,
          required_panel_power_w: 1136.84,
          required_panel_power_kw: 1.14,
          panel_count: 2,
          actual_array_capacity_w: 1240,
          actual_array_capacity_kw: 1.24,
        },
        battery: {
          battery_type: 'lithium',
          nominal_voltage_v: 48,
          autonomy_days: 1,
          battery_capacity_ah: 112.5,
          battery_energy_wh: 5400,
          battery_energy_kwh: 5.4,
        },
        assumptions: [],
        history_id: 'hist-205-1',
      },
    } as never);

    render(<CalculatorPage />);

    const calcButton = screen.getByRole('button', { name: /calculator\.calculate/i });
    fireEvent.click(calcButton);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/fa/calculator/results/hist-205-1');
    });

    expect(screen.queryByText('calculator.download_pdf')).not.toBeInTheDocument();
  });
});
