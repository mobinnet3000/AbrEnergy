import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AdminAnalyticsPage from './page';

const mockUseAuthStore = vi.fn();
const mockUseLocale = vi.fn();
const mockGetFilters = vi.fn();
const mockGetOverview = vi.fn();
const mockGetTrends = vi.fn();
const mockGetAppliances = vi.fn();
const mockGetGeography = vi.fn();
const mockGetCapacity = vi.fn();
const mockGetCalculations = vi.fn();
const mockDownloadExcel = vi.fn();

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: { user: { role: string } | null }) => unknown) => mockUseAuthStore(selector),
}));

vi.mock('@/i18n', () => ({
  useLocale: () => mockUseLocale(),
}));

vi.mock('@/api/analytics', () => ({
  analyticsApi: {
    getFilters: () => mockGetFilters(),
    getOverview: (p: unknown) => mockGetOverview(p),
    getTrends: (p: unknown) => mockGetTrends(p),
    getAppliances: (p: unknown) => mockGetAppliances(p),
    getGeography: (p: unknown) => mockGetGeography(p),
    getCapacity: (p: unknown) => mockGetCapacity(p),
    getCalculations: (p: unknown) => mockGetCalculations(p),
    downloadExcel: (p: unknown, cb: (pct: number) => void) => mockDownloadExcel(p, cb),
  },
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="chart">{children}</div>,
  AreaChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Area: () => null,
  Bar: () => null,
  Pie: () => null,
  Cell: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}));

function renderPage() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <AdminAnalyticsPage />
    </QueryClientProvider>,
  );
}

const sampleOverview = {
  kpis: {
    total_calculations: { status: 'AVAILABLE', value: 42, unit: 'count' },
    successful_calculations: { status: 'AVAILABLE', value: 42, unit: 'count' },
    failed_calculations: { status: 'UNAVAILABLE', value: null, unit: 'count', reason: 'Not persisted' },
    completion_rate: { status: 'UNAVAILABLE', value: null, unit: '%', reason: 'No denominator' },
    registered_calculator_users: { status: 'AVAILABLE', value: 12, unit: 'users' },
    active_calculator_users: { status: 'AVAILABLE', value: 8, unit: 'users', anonymous_sessions_count: 5 },
    avg_daily_consumption_wh: { status: 'AVAILABLE', value: 3200, unit: 'Wh/day' },
    avg_pv_capacity_kw: { status: 'AVAILABLE', value: 2.5, unit: 'kW' },
    avg_panel_count: { status: 'AVAILABLE', value: 4, unit: 'panels' },
    avg_battery_capacity_ah: { status: 'AVAILABLE', value: 200, unit: 'Ah' },
    energy_cards_created: { status: 'AVAILABLE', value: 10, unit: 'cards' },
    energy_cards_public: { status: 'AVAILABLE', value: 4, unit: 'cards' },
  },
  comparison_period: null,
  timezone: 'Asia/Tehran',
};

describe('AdminAnalyticsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseLocale.mockReturnValue({
      t: (k: string) => k,
      locale: 'fa',
      isRTL: true,
    });
    mockUseAuthStore.mockImplementation((sel) => sel({ user: { role: 'super_admin' } }));
    mockGetFilters.mockResolvedValue({
      provinces: [{ id: 'p1', name: 'تهران', name_en: 'Tehran' }],
      cities: [{ id: 'c1', name: 'تهران', name_en: 'Tehran', province_id: 'p1', zone_id: 'z1' }],
      zones: [{ id: 'z1', code: 'zone_1', display_name: 'زون ۱' }],
      categories: [],
      appliances: [],
      panel_models: ['AE-620M'],
      system_types: [{ value: 'off_grid', label: 'Off Grid' }],
      battery_types: [{ value: 'lithium', label: 'Lithium' }],
    });
    mockGetOverview.mockResolvedValue(sampleOverview);
    mockGetTrends.mockResolvedValue({
      granularity: 'daily',
      timezone: 'Asia/Tehran',
      series: [{ date: '2026-11-28', calculations: 5, successful_calculations: 5, new_calculator_users: 2, energy_cards_created: 1 }],
      failed_calculations_series: { status: 'UNAVAILABLE', reason: 'Not persisted' },
    });
    mockGetAppliances.mockResolvedValue({
      snapshot_coverage: { records_with_snapshot: 40, records_without_snapshot: 2, total_energy_wh: 12000 },
      top_appliances: [{ appliance_id: 'a1', name: 'LED', is_custom: false, usage_count: 10, total_quantity: 20, avg_daily_hours: 6, total_energy_wh: 1200, energy_share_pct: 10 }],
      variant_usage: [],
      category_share: [{ category_id: 'cat1', category_name: 'روشنایی', calculation_count: 10, item_count: 10, total_energy_wh: 1200, energy_share_pct: 100 }],
    });
    mockGetGeography.mockResolvedValue({
      by_province: [{ province: 'تهران', calculations_count: 10, avg_daily_consumption_wh: 3200, avg_pv_capacity_kw: 2.5, avg_panel_count: 4 }],
      by_city: [],
      by_zone: [{ zone_code: 'zone_1', zone_name: 'زون ۱', zone_status: 'VERIFIED', calculations_count: 10, avg_daily_consumption_wh: 3200, avg_pv_capacity_kw: 2.5, avg_panel_count: 4 }],
    });
    mockGetCapacity.mockResolvedValue({
      pv_capacity_distribution: [{ label: '1 - 3 kW', count: 10 }],
      panel_count_distribution: [],
      battery_capacity_distribution: [],
      system_voltage_distribution: [{ label: '48V', count: 10 }],
      panel_model_distribution: [{ label: 'AE-620M', count: 10 }],
      system_type_distribution: [],
      battery_type_distribution: [],
    });
    mockGetCalculations.mockResolvedValue({
      count: 15,
      next: null,
      previous: null,
      results: [
        {
          id: 'calc-1',
          created_at: '2026-11-28 10:00:00',
          city: 'تهران',
          province: 'تهران',
          zone_name: 'زون ۱',
          appliance_count: 2,
          daily_consumption_wh: 3200,
          daily_consumption_kwh: 3.2,
          panel_capacity_kw: 2.5,
          panel_count: 4,
          panel_model: 'AE-620M',
          battery_capacity_ah: 200,
          battery_type: 'lithium',
          system_type: 'off_grid',
          status: 'completed',
        },
      ],
    });
    mockDownloadExcel.mockResolvedValue(undefined);
  });

  it('denies access for customer role without calling analytics APIs', () => {
    mockUseAuthStore.mockImplementation((sel) => sel({ user: { role: 'customer' } }));
    renderPage();
    expect(screen.getAllByText('admin.permission_denied').length).toBeGreaterThan(0);
    expect(mockGetOverview).not.toHaveBeenCalled();
  });

  it('renders KPIs, charts, table, and UNAVAILABLE badges', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('analytics.title')).toBeInTheDocument();
      expect(screen.getAllByText('analytics.unavailable').length).toBe(2);
      expect(screen.getByText('2026-11-28 10:00:00')).toBeInTheDocument();
    });
  });

  it('updates queries when filters change and resets filters', async () => {
    renderPage();
    await waitFor(() => expect(mockGetOverview).toHaveBeenCalledTimes(1));

    const provinceSelect = screen.getByLabelText('analytics.province');
    await waitFor(() => expect(provinceSelect.querySelectorAll('option').length).toBeGreaterThan(1));
    fireEvent.change(provinceSelect, { target: { value: 'p1' } });

    await waitFor(() => {
      expect(mockGetOverview).toHaveBeenLastCalledWith(expect.objectContaining({ province_id: 'p1' }));
    });

    fireEvent.click(screen.getByText('analytics.reset_filters'));
    await waitFor(() => {
      expect(mockGetOverview).toHaveBeenLastCalledWith(expect.objectContaining({ province_id: '' }));
    });
  });

  it('handles pagination and Excel export', async () => {
    renderPage();
    await waitFor(() => expect(screen.getByText('analytics.next_page')).toBeInTheDocument());

    fireEvent.click(screen.getByText('analytics.next_page'));
    await waitFor(() => {
      expect(mockGetCalculations).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });

    fireEvent.click(screen.getByText('analytics.export_excel'));
    await waitFor(() => {
      expect(mockDownloadExcel).toHaveBeenCalledTimes(1);
    });
  });

  it('shows error state without mock data when overview fails', async () => {
    mockGetOverview.mockRejectedValue(new Error('Network error'));
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('admin.server_connection_failed')).toBeInTheDocument();
    });
  });

  it('renders empty state when calculations list is empty and supports LTR', async () => {
    mockUseLocale.mockReturnValue({ t: (k: string) => k, locale: 'en', isRTL: false });
    mockGetCalculations.mockResolvedValue({ count: 0, next: null, previous: null, results: [] });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('analytics.no_data')).toBeInTheDocument();
    });
  });
});
