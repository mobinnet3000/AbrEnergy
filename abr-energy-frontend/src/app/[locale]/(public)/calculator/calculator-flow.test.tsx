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

describe('Phase 22 — Solar Calculator Stepped Flow & Canonical Shell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axiosInstance.get).mockResolvedValue({ data: { results: [] } } as never);
  });

  it('renders calculator page within InternalPageShell and canonical container-page header without internal formulas', () => {
    const { container } = render(<CalculatorPage />);

    const shell = container.querySelector('.internal-page-shell');
    expect(shell).toBeInTheDocument();
    expect(shell).toHaveClass('site-header-offset');

    const headerSection = container.querySelector('section.relative.overflow-hidden');
    expect(headerSection).toBeInTheDocument();

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('محاسبه‌گر نیروگاه خورشیدی آفگرید');
    expect(h1).toHaveClass('font-heading');

    const breadcrumbNav = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(breadcrumbNav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'بازگشت به خانه' })).toHaveAttribute('href', '/fa');

    // Phase 22: Engineering formula notice must NOT be shown to end users
    expect(
      screen.queryByText(/محاسبات فوق بر مبنای روابط و ضرایب مصوب ارائه‌شده توسط کارفرما/i),
    ).not.toBeInTheDocument();
  });

  it('renders the 3 guided steps and default appliances', () => {
    render(<CalculatorPage />);
    expect(screen.getByText('موقعیت پروژه')).toBeInTheDocument();
    expect(screen.getByText('انتخاب تجهیزات برقی')).toBeInTheDocument();
    expect(screen.getByText('تنظیمات ضروری سیستم')).toBeInTheDocument();
    expect(screen.getByText(faLocale.calculator.selected_list_title)).toBeInTheDocument();
  });

  it('allows adding a custom appliance and removing entries', () => {
    render(<CalculatorPage />);

    const initialBadge = faLocale.calculator.active_of_total
      .replace('{active}', '4')
      .replace('{total}', '4');
    expect(screen.getByText(initialBadge)).toBeInTheDocument();

    const customBtn = screen.getByRole('button', { name: /افزودن بار دلخواه دستی/i });
    fireEvent.click(customBtn);

    fireEvent.change(screen.getByPlaceholderText(/دستگاه ساکشن/i), {
      target: { value: 'کامپیوتر اداری' },
    });
    fireEvent.change(screen.getByLabelText(/توان الکتریکی/i), { target: { value: '250' } });
    fireEvent.change(screen.getByLabelText(/ساعات کارکرد/i), { target: { value: '8' } });

    const form = screen.getByRole('dialog').querySelector('form')!;
    fireEvent.submit(form);

    const updatedBadge = faLocale.calculator.active_of_total
      .replace('{active}', '5')
      .replace('{total}', '5');
    expect(screen.getByText(updatedBadge)).toBeInTheDocument();
  });

  it('submits calculation payload to backend and navigates to independent results page', async () => {
    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: {
        success: true,
        history_id: 'hist-calc-flow-1',
        energy: { total_energy_wh: 4800, total_energy_kwh: 4.8, unit: 'Wh/day', appliances: [] },
        solar: { psh: 5.0, required_panel_power_w: 1263.16, required_panel_power_kw: 1.26, panel_count: 3, actual_array_capacity_w: 1860, actual_array_capacity_kw: 1.86 },
        battery: { battery_type: 'lithium', nominal_voltage_v: 48, autonomy_days: 1, battery_capacity_ah: 125, battery_energy_wh: 6000, battery_energy_kwh: 6.0 },
      },
    } as never);

    render(<CalculatorPage />);

    fireEvent.click(screen.getByRole('button', { name: /محاسبه/i }));

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/calculate/',
        expect.objectContaining({ save_history: true }),
      );
      expect(pushMock).toHaveBeenCalledWith('/fa/calculator/results/hist-calc-flow-1');
    });
  });
});
