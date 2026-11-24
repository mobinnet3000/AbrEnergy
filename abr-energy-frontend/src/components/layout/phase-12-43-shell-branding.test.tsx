import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrandLogo } from './brand-logo';
import { Header } from './header';
import { Footer } from './footer';
import PublicLayout from '@/app/[locale]/(public)/layout';
import AdminLayout from '@/app/[locale]/admin/layout';
import DashboardLayout from '@/app/[locale]/dashboard/layout';
import { LocaleContext } from '@/i18n/locale-context';
import type { Locale } from '@/i18n/config';

const mockUseAuthStore = vi.fn();

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector?: (s: Record<string, unknown>) => unknown) => {
    const state = mockUseAuthStore();
    return typeof selector === 'function' ? selector(state) : state;
  },
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/fa/admin',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock('@/hooks/use-api', () => ({
  useSiteSettings: () => ({
    data: {
      company_name: 'ابر انرژی',
      company_name_en: 'AbrEnergy',
      email: 'info@abarenergy.ir',
      phone_number: '+98 21 8888 7777',
      address: 'تهران، خیابان آزادی',
    },
  }),
  usePublicProductCategories: () => ({ data: [] }),
  useServices: () => ({ data: [] }),
  useProjects: () => ({ data: [] }),
  useUnreadCount: () => ({ data: { count: 0 } }),
}));

vi.mock('@/components/home', () => ({
  ScrollProgress: () => <div data-testid="scroll-progress" />,
}));

vi.mock('@/components/shared/page-transition', () => ({
  PageTransition: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function renderWithLocale(ui: React.ReactNode, locale: Locale = 'fa') {
  return render(
    <LocaleContext.Provider
      value={{
        locale,
        setLocale: vi.fn(),
        t: (k: string) => k,
        dir: locale === 'en' ? 'ltr' : 'rtl',
        isRTL: locale !== 'en',
      }}
    >
      {ui}
    </LocaleContext.Provider>,
  );
}

beforeEach(() => {
  mockUseAuthStore.mockReturnValue({
    user: { id: '1', email: 'admin@abrenv.com', full_name: 'Admin User', role: 'super_admin' },
    isAuthenticated: true,
    isInitializing: false,
    logout: vi.fn(),
  });
});

describe('Phase 12.43 — Brand Naming & Shell Separation', () => {
  it.each(['fa', 'en', 'ar'] as Locale[])(
    'BrandLogo renders exact "AbarEnergy" logotype in %s locale',
    (locale) => {
      renderWithLocale(<BrandLogo />, locale);
      const logo = screen.getByTestId('brand-logo');
      expect(logo).toHaveTextContent('AbarEnergy');
      expect(logo.textContent).not.toContain('AbrEnergy');
    },
  );

  it('Header and Footer render AbarEnergy brand and expected landmarks', () => {
    renderWithLocale(
      <>
        <Header />
        <Footer />
      </>,
      'fa',
    );
    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('site-footer')).toBeInTheDocument();
    expect(screen.getAllByTestId('brand-logo').every((el) => el.textContent?.includes('AbarEnergy'))).toBe(true);
  });

  it('PublicLayout renders public-shell with Header and Footer', () => {
    renderWithLocale(
      <PublicLayout>
        <div data-testid="public-child">Public Content</div>
      </PublicLayout>,
      'fa',
    );
    expect(screen.getByTestId('public-shell')).toBeInTheDocument();
    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('site-footer')).toBeInTheDocument();
    expect(screen.getByTestId('public-child')).toBeInTheDocument();
  });

  it('AdminLayout renders admin-shell without public Header or Footer', () => {
    renderWithLocale(
      <AdminLayout>
        <div data-testid="admin-child">Admin Content</div>
      </AdminLayout>,
      'fa',
    );
    expect(screen.getByTestId('admin-shell')).toBeInTheDocument();
    expect(screen.getByTestId('admin-child')).toBeInTheDocument();
    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument();
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument();
  });

  it('DashboardLayout renders dashboard-shell without public Header or Footer', () => {
    mockUseAuthStore.mockReturnValue({
      user: { id: '2', email: 'customer@abrenv.com', full_name: 'Customer User', role: 'customer' },
      isAuthenticated: true,
      isInitializing: false,
      logout: vi.fn(),
    });
    renderWithLocale(
      <DashboardLayout>
        <div data-testid="dashboard-child">Dashboard Content</div>
      </DashboardLayout>,
      'fa',
    );
    expect(screen.getByTestId('dashboard-shell')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-child')).toBeInTheDocument();
    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument();
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument();
  });
});
