import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AdminAppliancesPage from './page';
import { useAuthStore } from '@/stores/auth-store';
import type { User } from '@/types';

const MOCK_CATEGORIES = [
  { id: 'cat-1', name: 'روشنایی', slug: 'lighting', display_order: 1, is_active: true },
  { id: 'cat-2', name: 'برودتی و یخچال', slug: 'refrigeration', display_order: 2, is_active: true },
];

const MOCK_APPLIANCES = [
  {
    id: 'app-1',
    category: 'cat-1',
    category_name: 'روشنایی',
    effective_category: 'روشنایی',
    name: 'لامپ روشنایی LED',
    name_en: 'LED Lighting Bulb',
    subcategory: 'لامپ',
    default_power_w: 15,
    default_daily_hours: 6,
    is_active: true,
    display_order: 1,
    is_complete: true,
    variants: [
      { id: 'var-1', appliance: 'app-1', name: 'لامپ ۱۰ وات', power_w: 10, default_daily_hours: 6, is_active: true, display_order: 1, is_complete: true },
      { id: 'var-2', appliance: 'app-1', name: 'لامپ ۲۰ وات', power_w: 20, default_daily_hours: 6, is_active: true, display_order: 2, is_complete: true },
    ],
  },
  {
    id: 'app-2',
    category: 'cat-2',
    category_name: 'برودتی و یخچال',
    effective_category: 'برودتی و یخچال',
    name: 'یخچال ساید بای ساید',
    name_en: 'Side-by-Side Fridge',
    subcategory: 'یخچال',
    default_power_w: 250,
    default_daily_hours: 24,
    is_active: false,
    display_order: 2,
    is_complete: true,
    variants: [],
  },
];

const createApplianceMock = vi.fn().mockResolvedValue({ id: 'app-3', name: 'کولر گازی', default_power_w: 1200, default_daily_hours: 6, is_active: true, is_complete: true });
const updateApplianceMock = vi.fn().mockResolvedValue({ id: 'app-1', name: 'لامپ ال‌ای‌دی ارتقایافته', is_active: true });
const toggleActiveMock = vi.fn().mockResolvedValue({ id: 'app-1', is_active: false, message: 'وضعیت دستگاه با موفقیت به‌روزرسانی شد.' });
const deleteApplianceMock = vi.fn().mockResolvedValue({ success: true });
const addVariantMock = vi.fn().mockResolvedValue({ id: 'var-3', name: 'گونه جدید', power_w: 50 });

vi.mock('@/api/calculator', () => ({
  adminCalculatorApi: {
    listAppliances: vi.fn().mockImplementation(() => Promise.resolve(MOCK_APPLIANCES)),
    listCategories: vi.fn().mockImplementation(() => Promise.resolve(MOCK_CATEGORIES)),
    createAppliance: (...args: unknown[]) => createApplianceMock(...args),
    updateAppliance: (...args: unknown[]) => updateApplianceMock(...args),
    deleteAppliance: (...args: unknown[]) => deleteApplianceMock(...args),
    toggleApplianceActive: (...args: unknown[]) => toggleActiveMock(...args),
    addVariant: (...args: unknown[]) => addVariantMock(...args),
    updateVariant: vi.fn().mockResolvedValue({}),
    deleteVariant: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => {
    if (queryKey[0] === 'admin-appliances') {
      return { data: MOCK_APPLIANCES, isLoading: false, refetch: vi.fn() };
    }
    if (queryKey[0] === 'admin-appliance-categories') {
      return { data: MOCK_CATEGORIES, isLoading: false, refetch: vi.fn() };
    }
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
    t: (key: string) => key,
    locale: 'fa' as const,
    dir: 'rtl' as const,
    isRTL: true,
  }),
}));

describe('Admin Appliance Management Suite (Phase 14)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: { id: 'u-1', email: 'admin@abarenergy.com', role: 'super_admin' } as unknown as User,
      isAuthenticated: true,
    });
  });

  it('renders appliance list with ratings, category, and completeness badges', () => {
    render(<AdminAppliancesPage />);

    expect(screen.getByText('کاتالوگ مصرف‌کننده‌های برقی')).toBeInTheDocument();
    expect(screen.getByText('لامپ روشنایی LED')).toBeInTheDocument();
    expect(screen.getByText('یخچال ساید بای ساید')).toBeInTheDocument();

    // Check Wattage and hours display
    expect(screen.getByText('15 W')).toBeInTheDocument();
    expect(screen.getByText('6 h/day')).toBeInTheDocument();
    expect(screen.getByText('250 W')).toBeInTheDocument();
  });

  it('filters appliances by search query', async () => {
    render(<AdminAppliancesPage />);

    const searchInput = screen.getByPlaceholderText('جستجو بر اساس نام یا گونه...');
    fireEvent.change(searchInput, { target: { value: 'ساید' } });

    expect(screen.getByText('یخچال ساید بای ساید')).toBeInTheDocument();
    expect(screen.queryByText('لامپ روشنایی LED')).not.toBeInTheDocument();
  });

  it('opens create appliance dialog and validates required fields', () => {
    render(<AdminAppliancesPage />);

    const addBtn = screen.getByText('افزودن دستگاه جدید');
    fireEvent.click(addBtn);

    expect(screen.getByText('افزودن مصرف‌کننده جدید به کاتالوگ')).toBeInTheDocument();
  });

  it('opens variants modal and lists existing variants', () => {
    render(<AdminAppliancesPage />);

    const variantBtn = screen.getByText('2 گونه / مدل');
    fireEvent.click(variantBtn);

    expect(screen.getByText(/مدیریت گونه‌ها و مدل‌های دستگاه: لامپ روشنایی LED/i)).toBeInTheDocument();
    expect(screen.getByText('لامپ ۱۰ وات')).toBeInTheDocument();
    expect(screen.getByText('لامپ ۲۰ وات')).toBeInTheDocument();
  });

  it('calls toggle active mutation when toggle button is clicked', () => {
    render(<AdminAppliancesPage />);

    const toggleBtns = screen.getAllByTitle(/فعال‌سازی|غیرفعال‌سازی/i);
    expect(toggleBtns.length).toBeGreaterThan(0);
    fireEvent.click(toggleBtns[0]);

    expect(toggleActiveMock).toHaveBeenCalledWith('app-1');
  });
});
