import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CalculatorPage from '@/app/[locale]/(public)/calculator/page';
import axiosInstance from '@/api/axios';
import faLocale from '../../../locales/fa.json';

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

const MOCK_CATALOG_APPLIANCES = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'یخچال و فریزر',
    effective_category: 'برودتی و یخچال',
    category_detail: { id: 'c1', name: 'برودتی و یخچال', slug: 'refrigeration', display_order: 1, is_active: true },
    default_power_w: 180,
    default_daily_hours: 24,
    min_daily_hours: 12,
    max_daily_hours: 24,
    default_quantity: 1,
    is_active: true,
    display_order: 1,
    is_complete: true,
    variants: [
      {
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        appliance: '11111111-1111-1111-1111-111111111111',
        name: 'کمبو ۱۴ تا ۱۸ فوت',
        power_w: 180,
        default_daily_hours: 24,
        min_daily_hours: 12,
        max_daily_hours: 24,
        default_quantity: 1,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
    ],
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'لامپ روشنایی',
    effective_category: 'روشنایی',
    category_detail: { id: 'c2', name: 'روشنایی', slug: 'lighting', display_order: 2, is_active: true },
    default_power_w: 15,
    default_daily_hours: 6,
    min_daily_hours: 1,
    max_daily_hours: 24,
    default_quantity: 8,
    is_active: true,
    display_order: 2,
    is_complete: true,
    variants: [
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        appliance: '22222222-2222-2222-2222-222222222222',
        name: 'لامپ ال‌ای‌دی ۱۵ وات',
        power_w: 15,
        default_daily_hours: 6,
        min_daily_hours: 1,
        max_daily_hours: 24,
        default_quantity: 8,
        is_active: true,
        display_order: 1,
        is_complete: true,
      },
    ],
  },
];

describe('Phase 17.1 — Catalog Payload Integrity & Disabled Exclusion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axiosInstance.get).mockImplementation(((url: string) => {
      if (url.includes('/catalog/appliances/')) {
        return Promise.resolve({ data: { results: MOCK_CATALOG_APPLIANCES } });
      }
      return Promise.resolve({ data: { results: [] } });
    }) as never);
    vi.mocked(axiosInstance.post).mockImplementation(((url: string) => {
      if (url.includes('/calculator/pdf/')) {
        return Promise.resolve({
          data: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
        });
      }
      return Promise.resolve({
        data: {
          energy: { total_energy_wh: 720, total_energy_kwh: 0.72, unit: 'Wh/day', appliances: [] },
          solar: {
            formula: 'P = E / (PSH × 0.76)',
            coefficient: 0.76,
            psh: 5.0,
            required_panel_power_w: 189.47,
            required_panel_power_kw: 0.19,
            breakdown: '720 / (5 * 0.76) = 189.47 W',
            panel_count: 1,
            panel_rated_power_w: 620,
            panel_model_name: 'AE-620M',
            panel_name: 'پنل ۶۲۰ وات',
            panel_brand: 'AbarEnergy',
            actual_array_capacity_w: 620,
            actual_array_capacity_kw: 0.62,
            panel_breakdown: '1',
          },
          battery: {
            formula: 'B = (1.25 * E * D) / V',
            coefficient: 1.25,
            battery_type: 'lithium',
            nominal_voltage_v: 48,
            autonomy_days: 1.0,
            battery_capacity_ah: 18.75,
            battery_energy_wh: 900,
            battery_energy_kwh: 0.9,
            breakdown: '18.75 Ah',
          },
          assumptions: [],
        },
      });
    }) as never);
  });

  it('sends catalog appliance_id/variant_id without power_w and excludes disabled appliances from calculate and pdf payloads', async () => {
    render(<CalculatorPage />);

    // Wait for catalog hydration (180 W from catalog variant instead of initial 150 W)
    await waitFor(() => {
      expect(screen.getAllByText('180 W').length).toBeGreaterThanOrEqual(1);
    });

    // Disable the first appliance (یخچال و فریزر)
    const disableBtns = screen.getAllByRole('button', { name: 'غیرفعال کردن تجهیز' });
    const totalInitial = disableBtns.length;
    fireEvent.click(disableBtns[0]);

    // Trigger calculate
    const calcBtn = screen.getByRole('button', { name: /محاسبه/i });
    fireEvent.click(calcBtn);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/calculate/',
        expect.objectContaining({
          appliances: expect.any(Array),
        })
      );
    });

    const calcCall = vi.mocked(axiosInstance.post).mock.calls.find((c) => c[0] === '/calculator/calculate/');
    const calcPayload = calcCall?.[1] as { appliances: Array<Record<string, unknown>> };
    expect(calcPayload.appliances).toHaveLength(totalInitial - 1);

    const catalogItemInCalc = calcPayload.appliances.find(
      (a) => a.appliance_id === '22222222-2222-2222-2222-222222222222'
    );
    expect(catalogItemInCalc).toBeDefined();
    expect(catalogItemInCalc?.variant_id).toBe('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
    expect(catalogItemInCalc).not.toHaveProperty('power_w');
    expect(
      calcPayload.appliances.find((a) => a.appliance_id === '11111111-1111-1111-1111-111111111111')
    ).toBeUndefined();

    // Trigger PDF export
    const pdfBtn = screen.getByRole('button', { name: /PDF/i });
    fireEvent.click(pdfBtn);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/pdf/',
        expect.objectContaining({
          appliances: expect.any(Array),
        }),
        expect.any(Object)
      );
    });

    const pdfCall = vi.mocked(axiosInstance.post).mock.calls.find((c) => c[0] === '/calculator/pdf/');
    const pdfPayload = pdfCall?.[1] as { appliances: Array<Record<string, unknown>> };
    expect(pdfPayload.appliances).toHaveLength(totalInitial - 1);
    const catalogItemInPdf = pdfPayload.appliances.find(
      (a) => a.appliance_id === '22222222-2222-2222-2222-222222222222'
    );
    expect(catalogItemInPdf).toBeDefined();
    expect(catalogItemInPdf).not.toHaveProperty('power_w');
    expect(
      pdfPayload.appliances.find((a) => a.appliance_id === '11111111-1111-1111-1111-111111111111')
    ).toBeUndefined();
  });

  it('sends explicit is_custom=true contract for custom appliances alongside catalog items', async () => {
    render(<CalculatorPage />);

    await waitFor(() => {
      expect(screen.getAllByText('180 W').length).toBeGreaterThanOrEqual(1);
    });

    // Open CustomApplianceDialog
    const customBtn = screen.getByRole('button', { name: /افزودن بار دلخواه دستی/i });
    fireEvent.click(customBtn);

    const nameInput = screen.getByPlaceholderText(/دستگاه ساکشن/i);
    const powerInput = screen.getByLabelText(/توان الکتریکی/i);
    const hoursInput = screen.getByLabelText(/ساعات کارکرد/i);

    fireEvent.change(nameInput, { target: { value: 'دستگاه اختصاصی تست' } });
    fireEvent.change(powerInput, { target: { value: '350' } });
    fireEvent.change(hoursInput, { target: { value: '3' } });

    const form = screen.getByRole('dialog').querySelector('form')!;
    fireEvent.submit(form);

    // Trigger calculate
    const calcBtn = screen.getByRole('button', { name: /محاسبه/i });
    fireEvent.click(calcBtn);

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith(
        '/calculator/calculate/',
        expect.objectContaining({
          appliances: expect.any(Array),
        })
      );
    });

    const calcCall = vi.mocked(axiosInstance.post).mock.calls.find((c) => c[0] === '/calculator/calculate/');
    const calcPayload = calcCall?.[1] as { appliances: Array<Record<string, unknown>> };

    const customItem = calcPayload.appliances.find((a) => a.name === 'دستگاه اختصاصی تست');
    expect(customItem).toEqual({
      is_custom: true,
      name: 'دستگاه اختصاصی تست',
      power_w: 350,
      quantity: 1,
      usage_hours: 3,
    });
    expect(customItem).not.toHaveProperty('appliance_id');
    expect(customItem).not.toHaveProperty('variant_id');
  });
});
