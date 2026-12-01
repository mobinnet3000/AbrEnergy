import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminPanelsPage from './page';
import { adminCalculatorApi } from '@/api/calculator';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (state: { user: { id: string; role: string } }) => unknown) =>
    selector({
      user: { id: 'admin-1', role: 'super_admin' },
    }),
}));

vi.mock('@/api/calculator', () => ({
  adminCalculatorApi: {
    listPanels: vi.fn(),
    createPanel: vi.fn(),
    updatePanel: vi.fn(),
    deletePanel: vi.fn(),
    togglePanelActive: vi.fn(),
    setPanelDefault: vi.fn(),
  },
}));

const mockPanels = [
  {
    id: 'p-1',
    name: 'پنل ۶۲۰ وات مونوکریستال',
    model_name: 'AE-620M',
    brand: 'AbarEnergy',
    rated_power_w: 620,
    efficiency_pct: 21.8,
    is_active: true,
    is_default: true,
    description: 'پنل استاندارد و پیش‌فرض محاسبه‌گر',
    created_at: '2026-11-25T10:00:00Z',
    updated_at: '2026-11-25T10:00:00Z',
  },
  {
    id: 'p-2',
    name: 'پنل ۵۵۰ وات مونوکریستال',
    model_name: 'AE-550M',
    brand: 'AbarEnergy',
    rated_power_w: 550,
    efficiency_pct: 21.3,
    is_active: false,
    is_default: false,
    description: 'پنل اقتصادی',
    created_at: '2026-11-25T10:00:00Z',
    updated_at: '2026-11-25T10:00:00Z',
  },
];

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe('Phase 16 — Admin Solar Panels Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(adminCalculatorApi.listPanels).mockResolvedValue(mockPanels);
  });

  it('renders panels list and default panel indicator badge', async () => {
    renderWithClient(<AdminPanelsPage />);

    expect(await screen.findByText('AE-620M')).toBeInTheDocument();
    expect(screen.getByText('AE-550M')).toBeInTheDocument();
    expect(screen.getByText('پیش‌فرض محاسبه‌گر')).toBeInTheDocument();
    expect(screen.getByText(/620 W/)).toBeInTheDocument();
  });

  it('allows filtering by search text', async () => {
    renderWithClient(<AdminPanelsPage />);

    expect(await screen.findByText('AE-620M')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/جست‌وجو/);
    fireEvent.change(searchInput, { target: { value: '550' } });

    expect(screen.getByText('AE-550M')).toBeInTheDocument();
    expect(screen.queryByText('AE-620M')).not.toBeInTheDocument();
  });

  it('calls toggle active mutation when toggle button is clicked', async () => {
    vi.mocked(adminCalculatorApi.togglePanelActive).mockResolvedValue({
      id: 'p-2',
      is_active: true,
      message: 'وضعیت تغییر یافت',
    });

    renderWithClient(<AdminPanelsPage />);

    expect(await screen.findByText('AE-550M')).toBeInTheDocument();

    const activateButton = screen.getByTitle('فعال کردن');
    expect(activateButton).toBeInTheDocument();
    fireEvent.click(activateButton);

    await waitFor(() => {
      expect(adminCalculatorApi.togglePanelActive).toHaveBeenCalledWith('p-2');
    });
  });

  it('calls setPanelDefault when button is clicked', async () => {
    vi.mocked(adminCalculatorApi.setPanelDefault).mockResolvedValue({
      id: 'p-2',
      is_default: true,
      is_active: true,
      message: 'پنل پیش‌فرض تنظیم شد',
    });

    renderWithClient(<AdminPanelsPage />);

    expect(await screen.findByText('AE-550M')).toBeInTheDocument();

    const defaultButtons = screen.getAllByRole('button', { name: /تعیین پیش‌فرض/i });
    expect(defaultButtons.length).toBeGreaterThan(0);
    fireEvent.click(defaultButtons[0]);

    await waitFor(() => {
      expect(adminCalculatorApi.setPanelDefault).toHaveBeenCalledWith('p-2');
    });
  });
});
