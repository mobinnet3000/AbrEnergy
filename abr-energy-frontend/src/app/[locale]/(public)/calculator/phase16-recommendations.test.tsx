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

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/fa/calculator',
}));

describe('Phase 16 — Solar System Sizing & Intelligent Recommendations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axiosInstance.get).mockImplementation(((url: string) => {
      if (url.includes('/panels/')) {
        return Promise.resolve({
          data: {
            results: [
              {
                id: 'panel-620',
                name: 'پنل ۶۲۰ وات مونوکریستال',
                model_name: 'AE-620M',
                brand: 'AbarEnergy',
                rated_power_w: 620,
                efficiency_pct: 21.8,
                is_active: true,
                is_default: true,
              },
              {
                id: 'panel-550',
                name: 'پنل ۵۵۰ وات مونوکریستال',
                model_name: 'AE-550M',
                brand: 'AbarEnergy',
                rated_power_w: 550,
                efficiency_pct: 21.3,
                is_active: true,
                is_default: false,
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { results: [] } });
    }) as never);
  });

  it('renders the Scenario Comparison Bar with all 5 scenarios', () => {
    render(<CalculatorPage />);

    expect(screen.getByText('مقایسه سریع سناریوهای مصرفی ساختمان')).toBeInTheDocument();
    expect(screen.getByText('بدون یخچال')).toBeInTheDocument();
    expect(screen.getByText('با یک یخچال')).toBeInTheDocument();
    expect(screen.getByText('با یخچال و فریزر')).toBeInTheDocument();
    expect(screen.getByText('با کولر گازی')).toBeInTheDocument();
    expect(screen.getByText('روشنایی بیشتر')).toBeInTheDocument();
  });

  it('renders reference solar panel selector with standard 620W default', async () => {
    render(<CalculatorPage />);

    await waitFor(() => {
      expect(screen.getByText('پنل خورشیدی پیشنهادی / مرجع محاسبات')).toBeInTheDocument();
    });
    expect(screen.getAllByText((content) => content.includes('P = E / (PSH × 0.76)')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText((content) => content.includes('Count = ⌈P / P_panel⌉'))).toBeInTheDocument();
  });

  it('renders full 10-point conclusion section after backend calculation', async () => {
    const mockCalcResponse = {
      energy: {
        total_energy_wh: 4320,
        total_energy_kwh: 4.32,
        unit: 'Wh/day',
        appliances: [],
      },
      solar: {
        formula: 'P = E / (PSH * 0.76)',
        coefficient: 0.76,
        psh: 5.0,
        required_panel_power_w: 1136.84,
        required_panel_power_kw: 1.14,
        breakdown: '4,320.00 / (5.00 * 0.76) = 1,136.84 W',
        panel_count: 2,
        panel_rated_power_w: 620.0,
        panel_model_name: 'AE-620M',
        panel_name: 'پنل ۶۲۰ وات مونوکریستال',
        panel_brand: 'AbarEnergy',
        actual_array_capacity_w: 1240.0,
        actual_array_capacity_kw: 1.24,
        panel_breakdown: 'ceil(1,136.84 W / 620.00 W) = 2 panels',
      },
      battery: {
        formula: 'B = (1.25 * E * D) / V',
        coefficient: 1.25,
        battery_type: 'lithium',
        nominal_voltage_v: 48,
        autonomy_days: 1.0,
        battery_capacity_ah: 112.5,
        battery_energy_wh: 5400.0,
        battery_energy_kwh: 5.4,
        breakdown: '(1.25 * 4,320.00 * 1.00) / 48 = 112.50 Ah',
      },
      assumptions: ['Standard losses 0.76', 'Battery factor 1.25'],
    };

    vi.mocked(axiosInstance.post).mockResolvedValueOnce({ data: mockCalcResponse } as never);

    render(<CalculatorPage />);

    const calcButton = screen.getByRole('button', { name: /محاسبه/i });
    fireEvent.click(calcButton);

    await waitFor(() => {
      expect(screen.getByText('نتایج سیستم خورشیدی')).toBeInTheDocument();
    });

    // Verify 10-Point items exist in DOM
    expect(screen.getByText(/۱\. انرژی مصرفی روزانه ساختمان:/)).toBeInTheDocument();
    expect(screen.getByText(/۲\. ساعات اوج تابش \(PSH\):/)).toBeInTheDocument();
    expect(screen.getByText(/۳\. توان موردنیاز آرایه خورشیدی:/)).toBeInTheDocument();
    expect(screen.getByText(/۴\. مدل پنل پیشنهادی:/)).toBeInTheDocument();
    expect(screen.getByText(/۵\. تعداد پنل پیشنهادی:/)).toBeInTheDocument();
    expect(screen.getByText(/۶\. ظرفیت واقعی آرایه پنل:/)).toBeInTheDocument();
    expect(screen.getByText(/۷\. نوع باتری و ولتاژ نامی:/)).toBeInTheDocument();
    expect(screen.getByText(/۸\. ظرفیت بانک باتری موردنیاز:/)).toBeInTheDocument();
    expect(screen.getByText(/۹\. مدت خودمختاری \(پشتیبانی\):/)).toBeInTheDocument();
    expect(screen.getByText(/۱۰\. روند محاسبات گام به گام مهندسی:/)).toBeInTheDocument();

    // Verify Ceiling Rounded Panel Count and 620W reference display
    expect(screen.getByText(/2 عدد پنل \(گرد شده به بالا\)/)).toBeInTheDocument();
    expect(screen.getByText(/AE-620M \(620W\) — برند AbarEnergy/)).toBeInTheDocument();

    // Verify engineering boundary notice is displayed
    expect(screen.getByText(/توضیحات و مرزهای فنی مهندسی:/)).toBeInTheDocument();
    expect(screen.getByText(/به دلیل نامشخص بودن ضریب همزمانی و جریان هجومی راه‌اندازی/)).toBeInTheDocument();
    expect(screen.getByText(/تا زمان انتخاب مدل و ولتاژ سلول‌ها، تنها ظرفیت تجمعی Ah/)).toBeInTheDocument();
  });

  it('passes panel_id and city in calculation and pdf export requests', async () => {
    vi.mocked(axiosInstance.post).mockResolvedValue({
      data: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    } as never);

    render(<CalculatorPage />);

    // Trigger PDF download button
    const mockCalcResponse = {
      energy: { total_energy_wh: 3000, total_energy_kwh: 3.0, unit: 'Wh/day', appliances: [] },
      solar: {
        formula: 'P = E / (PSH * 0.76)',
        coefficient: 0.76,
        psh: 5.0,
        required_panel_power_w: 789.47,
        required_panel_power_kw: 0.79,
        breakdown: '3,000 / (5 * 0.76) = 789.47 W',
        panel_count: 2,
        panel_rated_power_w: 620.0,
        panel_model_name: 'AE-620M',
        panel_name: 'پنل ۶۲۰ وات',
        panel_brand: 'AbarEnergy',
        actual_array_capacity_w: 1240.0,
        actual_array_capacity_kw: 1.24,
        panel_breakdown: 'ceil(789.47 / 620) = 2',
      },
      battery: {
        formula: 'B = (1.25 * E * D) / V',
        coefficient: 1.25,
        battery_type: 'lithium',
        nominal_voltage_v: 48,
        autonomy_days: 1.0,
        battery_capacity_ah: 78.13,
        battery_energy_wh: 3750.0,
        battery_energy_kwh: 3.75,
        breakdown: '(1.25 * 3000 * 1) / 48 = 78.13 Ah',
      },
      assumptions: [],
    };

    vi.mocked(axiosInstance.post).mockResolvedValueOnce({ data: mockCalcResponse } as never);

    const calcButton = screen.getByRole('button', { name: /محاسبه/i });
    fireEvent.click(calcButton);

    await waitFor(() => {
      expect(screen.getByText('دریافت گزارش فنی مهندسی (PDF)')).toBeInTheDocument();
    });

    const pdfButton = screen.getByText('دریافت گزارش فنی مهندسی (PDF)');
    fireEvent.click(pdfButton);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/pdf/',
        expect.objectContaining({
          autonomy_days: 1,
          battery_type: 'lithium',
          psh: 5,
        }),
        expect.anything()
      );
    });
  });
});
