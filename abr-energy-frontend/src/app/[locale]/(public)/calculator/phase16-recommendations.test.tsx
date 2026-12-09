import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CalculatorPage from './page';
import axiosInstance from '@/api/axios';
import faLocale from '../../../../../locales/fa.json';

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

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const pushMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => '/fa/calculator',
  useSearchParams: () => new URLSearchParams(),
}));

describe('Phase 22 — Quick Compare & Clean Public Calculator UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axiosInstance.get).mockResolvedValue({ data: { results: [] } } as never);
  });

  it('renders compact Quick Compare bar with all 5 scenarios', () => {
    render(<CalculatorPage />);

    expect(screen.getByText('مقایسه سریع')).toBeInTheDocument();
    expect(screen.getByText('بدون یخچال')).toBeInTheDocument();
    expect(screen.getByText('با یک یخچال')).toBeInTheDocument();
    expect(screen.getByText('با یخچال و فریزر')).toBeInTheDocument();
    expect(screen.getByText('با کولر گازی')).toBeInTheDocument();
    expect(screen.getByText('روشنایی بیشتر')).toBeInTheDocument();
  });

  it('hides internal solar panel model codes and formulas from public calculator UI', () => {
    render(<CalculatorPage />);

    expect(screen.queryByText(/AE-620M/)).not.toBeInTheDocument();
    expect(screen.queryByText(/پنل خورشیدی پیشنهادی \/ مرجع محاسبات/)).not.toBeInTheDocument();
    expect(screen.queryByText(/P = E \/ \(PSH × 0.76\)/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Count = ⌈P \/ P_panel⌉/)).not.toBeInTheDocument();
  });

  it('updates selected appliances when clicking a Quick Compare scenario and calculates on submit', async () => {
    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: {
        history_id: 'hist-scenario-1',
        energy: { total_energy_wh: 11520, total_energy_kwh: 11.52, unit: 'Wh/day', appliances: [] },
        solar: { psh: 5.0, required_panel_power_w: 3031.58, required_panel_power_kw: 3.03, panel_count: 5, actual_array_capacity_w: 3100, actual_array_capacity_kw: 3.1 },
        battery: { battery_type: 'lithium', nominal_voltage_v: 48, autonomy_days: 1, battery_capacity_ah: 300, battery_energy_wh: 14400, battery_energy_kwh: 14.4 },
      },
    } as never);

    render(<CalculatorPage />);

    fireEvent.click(screen.getByRole('button', { name: /با کولر گازی/i }));
    fireEvent.click(screen.getByRole('button', { name: /محاسبه/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/fa/calculator/results/hist-scenario-1');
    });
  });
});
