import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminZonesPage from './page';
import { useAuthStore } from '@/stores/auth-store';
import type { User } from '@/types';
import { t as translate } from '@/i18n/translations';
import type { Locale } from '@/i18n/config';

let mockLocale: Locale = 'fa';

const MOCK_PROVINCES = [
  { id: 'prov-1', name: 'تهران', slug: 'tehran', cities_count: 50 },
  { id: 'prov-2', name: 'اصفهان', slug: 'isfahan', cities_count: 80 },
];

const MOCK_ZONES = [
  { id: 'zone-1', code: 'zone_1', name: 'زون ۱', display_name: 'زون ۱ - تابش خیلی بالا', psh_value: 6.5, color: '#10B981', min_psh: 6.4, max_psh: 7.0, cities_count: 120, is_active: true },
  { id: 'zone-2', code: 'zone_2', name: 'زون ۲', display_name: 'زون ۲ - تابش بالا', psh_value: 6.0, color: '#3B82F6', min_psh: 5.8, max_psh: 6.39, cities_count: 240, is_active: true },
];

const MOCK_CITIES = [
  { id: 'city-1', province: 'prov-1', province_name: 'تهران', name: 'تهران', psh: 5.4, optimum_tilt: 33, average_temperature: 17.5, zone: 'zone-2', zone_name: 'زون ۲', zone_color: '#3B82F6', is_active: true },
  { id: 'city-2', province: 'prov-2', province_name: 'اصفهان', name: 'اصفهان', psh: 6.14, optimum_tilt: 32, average_temperature: 16.0, zone: 'zone-1', zone_name: 'زون ۱', zone_color: '#10B981', is_active: true },
  { id: 'city-3', province: 'prov-2', province_name: 'اصفهان', name: 'کاشان', psh: 6.05, optimum_tilt: 33, average_temperature: 19.1, zone: null, zone_name: null, is_active: true },
];

const createZoneMock = vi.fn().mockResolvedValue({ id: 'zone-3', name: 'زون ۳', psh_value: 5.5 });
const updateCityMock = vi.fn().mockResolvedValue({ id: 'city-1', psh: 5.5 });
const bulkAssignMock = vi.fn().mockResolvedValue({ success: true, updated_count: 2, message: 'تعداد ۲ شهر با موفقیت به‌روزرسانی شدند.' });
const importExcelMock = vi.fn().mockResolvedValue({
  success: true,
  stats: {
    source_file: 'Iran-Cities - PSH.xlsx',
    total_rows_scanned: 1123,
    cities_created: 0,
    cities_updated: 1123,
    rejected_count: 0,
    total_cities: 1123,
    total_provinces: 31,
    rejected_rows: [],
  },
  message: 'عملیات ایمپورت شهرهای ایران با موفقیت پایان یافت.',
});

vi.mock('@/api/calculator', () => ({
  adminCalculatorApi: {
    listProvinces: vi.fn().mockImplementation(() => Promise.resolve(MOCK_PROVINCES)),
    listZones: vi.fn().mockImplementation(() => Promise.resolve(MOCK_ZONES)),
    listCities: vi.fn().mockImplementation(() => Promise.resolve(MOCK_CITIES)),
    createZone: (...args: unknown[]) => createZoneMock(...args),
    updateZone: vi.fn().mockResolvedValue({}),
    deleteZone: vi.fn().mockResolvedValue({}),
    updateCity: (...args: unknown[]) => updateCityMock(...args),
    bulkAssignZone: (...args: unknown[]) => bulkAssignMock(...args),
    triggerExcelImport: (...args: unknown[]) => importExcelMock(...args),
  },
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => {
    if (queryKey[0] === 'admin-provinces') return { data: MOCK_PROVINCES, isLoading: false };
    if (queryKey[0] === 'admin-zones') return { data: MOCK_ZONES, isLoading: false };
    if (queryKey[0] === 'admin-cities') return { data: MOCK_CITIES, isLoading: false };
    return { data: undefined, isLoading: false };
  },
  useMutation: ({ mutationFn, onSuccess }: { mutationFn: (...args: unknown[]) => Promise<unknown>; onSuccess?: (data: unknown, variables: unknown) => void }) => ({
    mutate: (vars: unknown) => {
      mutationFn(vars).then((res) => onSuccess && onSuccess(res, vars));
    },
    isPending: false,
  }),
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    t: (key: string) => translate(mockLocale, key),
    locale: mockLocale,
    dir: mockLocale === 'en' ? ('ltr' as const) : ('rtl' as const),
    isRTL: mockLocale !== 'en',
  }),
}));

describe('Admin Zones and Cities Management Suite (Phase 14 & Phase 20 i18n)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocale = 'fa';
    useAuthStore.setState({
      user: { id: 'u-1', email: 'admin@abarenergy.com', role: 'super_admin' } as unknown as User,
      isAuthenticated: true,
    });
  });

  it('renders cities list with province, verified PSH, and zone assignments', () => {
    render(<AdminZonesPage />);

    expect(screen.getByText('شهرها و زون‌های تابش خورشیدی (PSH)')).toBeInTheDocument();
    expect(screen.getAllByText('تهران').length).toBeGreaterThan(0);
    expect(screen.getAllByText('اصفهان').length).toBeGreaterThan(0);
    expect(screen.getByText('کاشان')).toBeInTheDocument();

    // Check PSH values
    expect(screen.getByText('6.14')).toBeInTheDocument();
    expect(screen.getByText('5.4')).toBeInTheDocument();
    expect(screen.getByText('تخصیص‌نیافته')).toBeInTheDocument();
  });

  it('switches to zones tab and renders solar radiation zone cards', () => {
    render(<AdminZonesPage />);

    const zonesTab = screen.getByRole('button', { name: /زون‌های تابش خورشیدی/i });
    fireEvent.click(zonesTab);

    expect(screen.getByText('پرتو')).toBeInTheDocument();
    expect(screen.getByText('شعله')).toBeInTheDocument();
    expect(screen.getByText('#2EC4B6')).toBeInTheDocument();
    expect(screen.getByText('#3AB6FF')).toBeInTheDocument();
    expect(screen.getByText('6.5 PSH')).toBeInTheDocument();
    expect(screen.getByText('6 PSH')).toBeInTheDocument();
  });

  it('renders localized Admin Zones UI in English (LTR) and Arabic (RTL)', () => {
    mockLocale = 'en';
    const { container, rerender } = render(<AdminZonesPage />);
    expect(container.firstChild).toHaveAttribute('dir', 'ltr');
    expect(screen.getByText('Cities & Solar Radiation Zones (PSH)')).toBeInTheDocument();
    expect(screen.getByText('Unassigned')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Solar Radiation Zones/i }));
    expect(screen.getByText('Ray')).toBeInTheDocument();
    expect(screen.getByText('Flare')).toBeInTheDocument();

    mockLocale = 'ar';
    rerender(<AdminZonesPage />);
    expect(container.firstChild).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('المدن ومناطق الإشعاع الشمسي (PSH)')).toBeInTheDocument();
    expect(screen.getByText('Ray')).toBeInTheDocument();
    expect(screen.getByText('Flare')).toBeInTheDocument();

    // City names without Arabic translation fall back to Persian name
    fireEvent.click(screen.getByRole('button', { name: /قائمة المدن الإيرانية/i }));
    expect(screen.getByText('کاشان')).toBeInTheDocument();
    expect(screen.getAllByText('تهران').length).toBeGreaterThan(0);
  });

  it('switches to import tab and triggers safe excel import', async () => {
    render(<AdminZonesPage />);

    const importTab = screen.getByRole('button', { name: /همگام‌سازی و ایمپورت اکسل/i });
    fireEvent.click(importTab);

    expect(screen.getByText('ابزار ایمپورت و اعتبارسنجی دادگان شهرهای ایران')).toBeInTheDocument();

    const runImportBtn = screen.getByText('اجرای تراکنش ایمپورت و بازخوانی دادگان');
    fireEvent.click(runImportBtn);

    expect(importExcelMock).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText('گزارش رسمی اجرای ایمپورت پایگاه داده شهرهای ایران')).toBeInTheDocument();
      expect(screen.getAllByText('1123').length).toBeGreaterThan(0);
    });
  });

  it('allows city selection and displays bulk zone assignment bar', () => {
    render(<AdminZonesPage />);

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThan(0);

    // Select first city
    fireEvent.click(checkboxes[0]);

    expect(screen.getByText(/تخصیص زون به [1۱] شهر انتخاب‌شده/i)).toBeInTheDocument();
  });
});
