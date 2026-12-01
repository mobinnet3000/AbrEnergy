import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  getLocalizedApplianceName,
  getLocalizedCategoryLabel,
  getLocalizedVariantLabel,
  getLocalizedSolarPanelName,
  getCatalogTranslationStatus,
} from '@/components/calculator/catalog-i18n';
import { AdminTranslationStatusBadges } from '@/components/calculator/AdminTranslationStatusBadge';
import { ApplianceCatalogGrid } from '@/components/calculator/ApplianceCatalogGrid';
import AdminSolarPanelsPage from '@/app/[locale]/admin/panels/page';
import AdminAppliancesPage from '@/app/[locale]/admin/appliances/page';
import { adminCalculatorApi } from '@/api/calculator';
import type { ApplianceCategoryItem, ApplianceItem, ApplianceVariantItem, SolarPanelItem } from '@/api/calculator';

let mockLocale: 'fa' | 'en' | 'ar' = 'fa';

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    locale: mockLocale,
    dir: mockLocale === 'en' ? 'ltr' : 'rtl',
    t: (k: string) => k,
  }),
}));

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: { user: { role: string } }) => unknown) =>
    selector({ user: { role: 'website_admin' } }),
}));

vi.mock('@/api/calculator', async () => {
  const actual = await vi.importActual<typeof import('@/api/calculator')>('@/api/calculator');
  return {
    ...actual,
    adminCalculatorApi: {
      ...actual.adminCalculatorApi,
      listPanels: vi.fn(),
      createPanel: vi.fn(),
      updatePanel: vi.fn(),
      listAppliances: vi.fn(),
      listCategories: vi.fn(),
      createAppliance: vi.fn(),
      updateAppliance: vi.fn(),
    },
  };
});

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Phase 19.7 — Catalog Localization Helpers', () => {
  const customCategory: ApplianceCategoryItem = {
    id: 'cat-1',
    name: 'تجهیزات کشاورزی',
    name_en: 'Agricultural Equipment',
    name_ar: 'معدات زراعية',
    slug: 'agri-custom',
    display_order: 1,
    is_active: true,
  };

  const customAppliance: ApplianceItem = {
    id: 'app-1',
    category: 'cat-1',
    category_detail: customCategory,
    effective_category: 'تجهیزات کشاورزی',
    name: 'پمپ خورشیدی چاه',
    name_en: 'Solar Well Pump',
    name_ar: 'مضخة بئر شمسية',
    default_power_w: 750,
    default_daily_hours: 5,
    is_active: true,
    display_order: 1,
    is_complete: true,
    variants: [],
  };

  const customVariant: ApplianceVariantItem = {
    id: 'var-1',
    appliance: 'app-1',
    name: 'مدل ۱ اسب بخار',
    name_en: '1 HP Model',
    name_ar: 'موديل 1 حصان',
    model_identifier: 'SWP-1HP',
    power_w: 750,
    default_daily_hours: 5,
    is_active: true,
    display_order: 1,
    is_complete: true,
  };

  const customPanel: SolarPanelItem = {
    id: 'pan-1',
    name: 'پنل مونوکریستال ۶۲۰ وات',
    name_en: 'Monocrystalline 620W Panel',
    name_ar: 'لوح شمسي أحادي البلورة 620 واط',
    model_name: 'AE-620M',
    brand: 'AbarEnergy',
    rated_power_w: 620,
    is_active: true,
    is_default: true,
    display_order: 1,
  };

  it('resolves fa, en, and ar names directly from model fields', () => {
    expect(getLocalizedCategoryLabel(customCategory, customCategory.name, 'fa')).toBe('تجهیزات کشاورزی');
    expect(getLocalizedCategoryLabel(customCategory, customCategory.name, 'en')).toBe('Agricultural Equipment');
    expect(getLocalizedCategoryLabel(customCategory, customCategory.name, 'ar')).toBe('معدات زراعية');

    expect(getLocalizedApplianceName(customAppliance, 'fa')).toBe('پمپ خورشیدی چاه');
    expect(getLocalizedApplianceName(customAppliance, 'en')).toBe('Solar Well Pump');
    expect(getLocalizedApplianceName(customAppliance, 'ar')).toBe('مضخة بئر شمسية');

    expect(getLocalizedVariantLabel(customVariant, 'fa')).toBe('مدل ۱ اسب بخار');
    expect(getLocalizedVariantLabel(customVariant, 'en')).toBe('1 HP Model');
    expect(getLocalizedVariantLabel(customVariant, 'ar')).toBe('موديل 1 حصان');

    expect(getLocalizedSolarPanelName(customPanel, 'fa')).toBe('پنل مونوکریستال ۶۲۰ وات');
    expect(getLocalizedSolarPanelName(customPanel, 'en')).toBe('Monocrystalline 620W Panel');
    expect(getLocalizedSolarPanelName(customPanel, 'ar')).toBe('لوح شمسي أحادي البلورة 620 واط');
  });

  it('uses deterministic fallback chain when Arabic or English is missing', () => {
    const missingArApp: ApplianceItem = {
      ...customAppliance,
      name_ar: '',
    };
    expect(getLocalizedApplianceName(missingArApp, 'ar')).toBe('Solar Well Pump');

    const missingEnAndArApp: ApplianceItem = {
      ...customAppliance,
      name_en: '',
      name_ar: '',
    };
    expect(getLocalizedApplianceName(missingEnAndArApp, 'en')).toBe('پمپ خورشیدی چاه');
    expect(getLocalizedApplianceName(missingEnAndArApp, 'ar')).toBe('پمپ خورشیدی چاه');

    const panelMissingAr: SolarPanelItem = {
      ...customPanel,
      name_en: '',
      name_ar: '',
    };
    expect(getLocalizedSolarPanelName(panelMissingAr, 'en')).toBe('AE-620M');
    expect(getLocalizedSolarPanelName(panelMissingAr, 'ar')).toBe('AE-620M');
  });

  it('computes missing translation status and fallback preview for admins', () => {
    const status = getCatalogTranslationStatus({
      name: 'پنل ۵۵۰ وات',
      name_en: '550W Panel',
      name_ar: '',
      model_name: 'AE-550M',
    });
    expect(status.missingLocales).toEqual(['ar']);
    expect(status.fallbacks.ar).toEqual({ value: '550W Panel', sourceLocale: 'en' });

    render(
      <AdminTranslationStatusBadges
        name="پنل ۵۵۰ وات"
        nameEn="550W Panel"
        nameAr=""
        modelName="AE-550M"
        showFallbackPreview
      />,
    );
    expect(screen.getByText('AR: ناموجود')).toBeTruthy();
    expect(screen.getByText('EN: دارد')).toBeTruthy();
    expect(screen.getByText(/پیش‌نمایش جایگزین/)).toBeTruthy();
  });

  it('renders custom Arabic category and appliance labels in ApplianceCatalogGrid', () => {
    mockLocale = 'ar';
    try {
      render(
        <ApplianceCatalogGrid
          categories={[customCategory]}
          catalogAppliances={[customAppliance]}
          selectedAppliances={[]}
          onAddAppliance={vi.fn()}
        />,
      );
      expect(screen.getAllByText('معدات زراعية').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('مضخة بئر شمسية')).toBeTruthy();
    } finally {
      mockLocale = 'fa';
    }
  });
});

describe('Phase 19.7 — Admin Translation Editing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AdminSolarPanelsPage allows viewing/editing name_en and name_ar and saving empty Arabic', async () => {
    vi.mocked(adminCalculatorApi.listPanels).mockResolvedValue({
      count: 1,
      results: [
        {
          id: 'pan-1',
          name: 'پنل ۶۲۰ وات',
          name_en: '620W Panel',
          name_ar: '',
          model_name: 'AE-620M',
          brand: 'AbarEnergy',
          rated_power_w: 620,
          is_active: true,
          is_default: true,
          display_order: 1,
        },
      ],
    });
    vi.mocked(adminCalculatorApi.updatePanel).mockResolvedValue({
      id: 'pan-1',
      name: 'پنل ۶۲۰ وات',
      name_en: '620W Panel',
      name_ar: '',
      model_name: 'AE-620M',
      brand: 'AbarEnergy',
      rated_power_w: 620,
      is_active: true,
      is_default: true,
      display_order: 1,
    });

    renderWithQuery(<AdminSolarPanelsPage />);
    await waitFor(() => {
      expect(screen.getByText('پنل ۶۲۰ وات')).toBeTruthy();
    });
    expect(screen.getByText('AR: ناموجود')).toBeTruthy();

    fireEvent.click(screen.getByText('ویرایش'));
    expect(screen.getByPlaceholderText('e.g. Monocrystalline 620W Panel')).toBeTruthy();
    const arInput = screen.getByPlaceholderText('مثال: لوح شمسي أحادي البلورة 620 واط');
    fireEvent.change(arInput, { target: { value: '' } });

    fireEvent.click(screen.getByText('ذخیره تغییرات'));
    await waitFor(() => {
      expect(adminCalculatorApi.updatePanel).toHaveBeenCalledWith(
        'pan-1',
        expect.objectContaining({
          name: 'پنل ۶۲۰ وات',
          name_en: '620W Panel',
          name_ar: '',
        }),
      );
    });
  });

  it('AdminAppliancesPage allows editing name_ar and saving empty Arabic without fabrication', async () => {
    vi.mocked(adminCalculatorApi.listAppliances).mockResolvedValue({
      count: 1,
      results: [
        {
          id: 'app-1',
          category: null,
          effective_category: 'سایر',
          name: 'تجهیز تستی',
          name_en: 'Test Device',
          name_ar: 'جهاز تجريبي',
          default_power_w: 100,
          default_daily_hours: 4,
          is_active: true,
          display_order: 1,
          is_complete: true,
          variants: [],
        },
      ],
    });
    vi.mocked(adminCalculatorApi.listCategories).mockResolvedValue({ count: 0, results: [] });
    vi.mocked(adminCalculatorApi.updateAppliance).mockResolvedValue({
      id: 'app-1',
      effective_category: 'سایر',
      name: 'تجهیز تستی',
      name_en: 'Test Device',
      name_ar: '',
      default_power_w: 100,
      default_daily_hours: 4,
      is_active: true,
      display_order: 1,
      is_complete: true,
      variants: [],
    });

    renderWithQuery(<AdminAppliancesPage />);
    await waitFor(() => {
      expect(screen.getByText('تجهیز تستی')).toBeTruthy();
    });
    expect(screen.getByText('جهاز تجريبي')).toBeTruthy();

    fireEvent.click(screen.getByText('ویرایش'));
    const arInput = screen.getByLabelText('نام عربی (اختیاری)');
    fireEvent.change(arInput, { target: { value: '' } });
    fireEvent.click(screen.getByText('ذخیره مشخصات'));

    await waitFor(() => {
      expect(adminCalculatorApi.updateAppliance).toHaveBeenCalledWith(
        'app-1',
        expect.objectContaining({
          name: 'تجهیز تستی',
          name_en: 'Test Device',
          name_ar: '',
        }),
      );
    });
  });
});
