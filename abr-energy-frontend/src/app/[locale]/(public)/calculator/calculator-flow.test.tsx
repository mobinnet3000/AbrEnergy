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
    post: vi.fn(),
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/fa/calculator',
}));

describe('Phase 13 — Solar Calculator Engineering Flow & Canonical Shell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders calculator page within InternalPageShell and canonical container-page header', () => {
    const { container } = render(<CalculatorPage />);

    // Shell check
    const shell = container.querySelector('.internal-page-shell');
    expect(shell).toBeInTheDocument();
    expect(shell).toHaveClass('site-header-offset');

    // Canonical header section with container-page alignment
    const headerSection = container.querySelector('section.relative.overflow-hidden');
    expect(headerSection).toBeInTheDocument();
    const headerContainer = headerSection?.querySelector('.container-page.relative.z-10');
    expect(headerContainer).toBeInTheDocument();

    // Single H1 with font-heading
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent('محاسبه‌گر نیروگاه خورشیدی آفگرید');
    expect(h1).toHaveClass('font-heading');

    // BreadcrumbTrail check
    const breadcrumbNav = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(breadcrumbNav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'بازگشت به خانه' })).toHaveAttribute('href', '/');
    const leafCrumb = screen.getByText('محاسبه‌گر نیروگاه خورشیدی آفگرید', { selector: 'span[aria-current="page"]' });
    expect(leafCrumb).toBeInTheDocument();

    // Engineering notice banner present
    expect(
      screen.getByText(/محاسبات فوق بر مبنای روابط و ضرایب مصوب ارائه‌شده توسط کارفرما/i)
    ).toBeInTheDocument();
  });

  it('renders placeholder hint before any calculation is executed', () => {
    render(<CalculatorPage />);
    expect(screen.getByText('پارامترها را وارد کنید')).toBeInTheDocument();
  });

  it('renders appliance table with default entries and real-time total energy', () => {
    render(<CalculatorPage />);

    expect(screen.getByText('تجهیزات مصرف‌کننده و جدول بار الکتریکی')).toBeInTheDocument();
    expect(screen.getByText('ساعت اوج تابش روزانه (PSH)')).toBeInTheDocument();
    expect(screen.getByText('شیمی باتری')).toBeInTheDocument();
    expect(screen.getByText('مجموع انرژی مصرفی روزانه:')).toBeInTheDocument();
  });

  it('allows adding and removing appliance entries', () => {
    render(<CalculatorPage />);

    // Initially 4 appliances
    expect(screen.getByText('4 مورد')).toBeInTheDocument();

    // Add a new appliance
    const nameInput = screen.getByLabelText('نام مصرف‌کننده');
    const powerInput = screen.getByPlaceholderText('توان (وات)');
    const hoursInput = screen.getByPlaceholderText('ساعت/روز');
    const addButton = screen.getByRole('button', { name: 'افزودن سریع مصرف‌کننده' });

    fireEvent.change(nameInput, { target: { value: 'کامپیوتر اداری' } });
    fireEvent.change(powerInput, { target: { value: '250' } });
    fireEvent.change(hoursInput, { target: { value: '8' } });
    fireEvent.click(addButton);

    // Now 5 appliances
    expect(screen.getByText('5 مورد')).toBeInTheDocument();
  });

  it('submits calculation payload to backend and displays engineering results', async () => {
    const mockApiResponse = {
      success: true,
      energy: {
        total_energy_wh: 4800.0,
        total_energy_kwh: 4.8,
        unit: 'Wh/day',
        appliances: [],
      },
      solar: {
        formula: 'P = E / (PSH × 0.76)',
        coefficient: 0.76,
        psh: 5.0,
        required_panel_power_w: 1263.16,
        required_panel_power_kw: 1.26,
        breakdown: 'P = 4800.00 / (5.00 × 0.76) = 1263.16 W (1.26 kW)',
      },
      battery: {
        formula: 'B(Ah) = (1.25 × E × D) / V',
        coefficient: 1.25,
        battery_type: 'lithium',
        nominal_voltage_v: 48,
        autonomy_days: 1.0,
        battery_capacity_ah: 125.0,
        battery_energy_wh: 6000.0,
        battery_energy_kwh: 6.0,
        breakdown: 'B = (1.25 × 4800.00 × 1.00) / 48 = 125.00 Ah',
      },
      assumptions: ['Appliance energy in Wh/day', 'Nominal voltage 48V for Lithium'],
      history_id: 'test-calc-123',
    };

    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: mockApiResponse,
    });

    render(<CalculatorPage />);

    const calculateButton = screen.getByRole('button', { name: /محاسبه/i });
    fireEvent.click(calculateButton);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/calculate/',
        expect.objectContaining({
          psh: 5,
          autonomy_days: 1,
          battery_type: 'lithium',
          appliances: expect.any(Array),
        })
      );
    });

    // Results rendered
    expect(await screen.findByText('نتایج سیستم خورشیدی')).toBeInTheDocument();
    expect(screen.getByText('1,263.16 W')).toBeInTheDocument();
    expect(screen.getByText('125 Ah')).toBeInTheDocument();
    expect(screen.getByText(/P = 4800.00 \/ \(5.00 × 0.76\) = 1263.16 W/i)).toBeInTheDocument();
    expect(screen.getByText(/B = \(1.25 × 4800.00 × 1.00\) \/ 48 = 125.00 Ah/i)).toBeInTheDocument();
    expect(screen.getByText('دریافت گزارش فنی مهندسی (PDF)')).toBeInTheDocument();
    expect(screen.getByText('درخواست مشاوره')).toBeInTheDocument();
  });

  it('triggers PDF download flow when download button is clicked', async () => {
    const mockApiResponse = {
      success: true,
      energy: {
        total_energy_wh: 4800.0,
        total_energy_kwh: 4.8,
        unit: 'Wh/day',
        appliances: [],
      },
      solar: {
        formula: 'P = E / (PSH × 0.76)',
        coefficient: 0.76,
        psh: 5.0,
        required_panel_power_w: 1263.16,
        required_panel_power_kw: 1.26,
        breakdown: 'P = 1263.16 W',
      },
      battery: {
        formula: 'B = (1.25 × E × D) / V',
        coefficient: 1.25,
        battery_type: 'lithium',
        nominal_voltage_v: 48,
        autonomy_days: 1.0,
        battery_capacity_ah: 125.0,
        battery_energy_wh: 6000.0,
        battery_energy_kwh: 6.0,
        breakdown: 'B = 125.00 Ah',
      },
      assumptions: [],
    };

    // First call for calculate
    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: mockApiResponse,
    });

    // Mock createObjectURL
    window.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    window.URL.revokeObjectURL = vi.fn();

    // Second call for PDF export
    vi.mocked(axiosInstance.post).mockResolvedValueOnce({
      data: new Uint8Array([37, 80, 68, 70]), // %PDF
    });

    render(<CalculatorPage />);

    // Click calculate
    const calculateButton = screen.getByRole('button', { name: /محاسبه/i });
    fireEvent.click(calculateButton);

    const pdfButton = await screen.findByRole('button', { name: /دریافت گزارش فنی مهندسی \(PDF\)/i });
    fireEvent.click(pdfButton);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/pdf/',
        expect.objectContaining({
          psh: 5,
          battery_type: 'lithium',
        }),
        expect.objectContaining({ responseType: 'blob' })
      );
    });
  });
});
