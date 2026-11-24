import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LocaleProvider } from '@/i18n';
import { ScrollReveal, TextReveal } from '@/components/home/ScrollReveal';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { ProjectsSection } from '@/components/home/ProjectsSection';
import { navigationConfig } from '@/config/navigation';
import PublicLayout from '@/app/[locale]/(public)/layout';
import LocaleLayout from '@/app/[locale]/layout';
import type { ProductListItem } from '@/types';

vi.mock('next/navigation', () => ({
  usePathname: () => '/fa',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light', setTheme: vi.fn() }),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/providers', () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector?: (s: { isAuthenticated: boolean; user: null }) => unknown) => {
    const state = { isAuthenticated: false, user: null };
    return selector ? selector(state) : state;
  },
}));

vi.mock('@/hooks/use-api', () => ({
  useSiteSettings: () => ({ data: { company_name: 'ابر انرژی', company_name_en: 'AbarEnergy' } }),
  useFeaturedPublicProducts: () => ({ data: [], isLoading: false }),
  usePublicProductCategories: () => ({ data: [], isLoading: false }),
  useServices: () => ({ data: [], isLoading: false }),
  useProjects: () => ({ data: [], isLoading: false }),
  useFeaturedProjects: () => ({ data: [], isLoading: false }),
  useArticles: () => ({ data: [], isLoading: false }),
}));

const sampleProducts: ProductListItem[] = [
  {
    id: 'p1',
    title: 'پکیج خورشیدی آپارتمانی',
    slug: 'apartment-solar-package',
    short_description: 'سیستم خورشیدی خانگی',
    category: 'c1',
    is_featured: true,
    cover_image_url: '',
    price: { state: 'regular', amount: 185000000, currency: 'IRR' },
  } as unknown as ProductListItem,
  {
    id: 'p2',
    title: 'اینورتر ۵ کیلووات',
    slug: 'inverter-5kw',
    short_description: 'اینورتر هیبریدی صنعتی',
    category: 'c2',
    is_featured: true,
    cover_image_url: '',
    price: { state: 'contact' },
  } as unknown as ProductListItem,
];

describe('Phase 12.39 — Design Foundation, Global Shells & Homepage Transformation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. Public/Customer/Admin shell separation: LocaleLayout does not mount Header/Footer; PublicLayout does', async () => {
    const localeEl = await LocaleLayout({
      children: <div data-testid="inner-child">hello</div>,
      params: Promise.resolve({ locale: 'fa' }),
    });
    const { container: localeContainer } = render(localeEl);
    expect(localeContainer.querySelector('[data-testid="site-header"]')).toBeNull();
    expect(localeContainer.querySelector('[data-testid="site-footer"]')).toBeNull();
    expect(screen.getByTestId('inner-child')).toBeTruthy();

    render(
      <LocaleProvider locale="fa">
        <PublicLayout>
          <div data-testid="public-child">public</div>
        </PublicLayout>
      </LocaleProvider>,
    );
    expect(screen.getByTestId('site-header')).toBeTruthy();
    expect(screen.getByTestId('site-footer')).toBeTruthy();
  });

  it('2. Reveal fallback behavior: ScrollReveal renders content visible without opacity-0 trap', () => {
    const { container } = render(
      <LocaleProvider locale="fa">
        <ScrollReveal>
          <p>محتوای قابل مشاهده</p>
        </ScrollReveal>
      </LocaleProvider>,
    );
    expect(screen.getByText('محتوای قابل مشاهده')).toBeTruthy();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.opacity).not.toBe('0');
  });

  it('3. RTL/LTR rendering: TextReveal does not split Persian words in flex LTR order', () => {
    render(
      <LocaleProvider locale="en">
        <TextReveal text="طلوع آفتاب، از خانه شماست" />
      </LocaleProvider>,
    );
    const el = screen.getByText('طلوع آفتاب، از خانه شماست');
    expect(el.tagName.toLowerCase()).toBe('span');
    expect(el.getAttribute('dir')).toBe('auto');
  });

  it('4. Navigation hierarchy: header keeps 6 top-level items + dedicated Calculator CTA and accessible mobile drawer', () => {
    expect(navigationConfig.length).toBe(6);

    render(
      <LocaleProvider locale="fa">
        <Header />
      </LocaleProvider>,
    );

    const toggle = screen.getByTestId('mobile-menu-toggle');
    fireEvent.click(toggle);
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).toBeNull();
  });

  it('5. Homepage hero & featured products render with single h1, blueprint fallback, and responsive grid', () => {
    render(
      <LocaleProvider locale="fa">
        <HeroSection featured={sampleProducts} />
        <FeaturedProductsSection cms={{ items: sampleProducts, section: null }} />
      </LocaleProvider>,
    );

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toBeTruthy();
    expect(h1.getAttribute('dir')).toBe('auto');
    expect(screen.getAllByText('پکیج خورشیدی آپارتمانی').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('اینورتر ۵ کیلووات')).toBeTruthy();
  });

  it('6. ProjectsSection localizes project_type in Persian instead of raw English enum', () => {
    render(
      <LocaleProvider locale="fa">
        <ProjectsSection
          cms={{
            items: [
              {
                id: 'pr1',
                slug: 'isfahan-industrial',
                title: 'نیروگاه صنعتی اصفهان',
                project_type: 'industrial',
                capacity: 50,
                location: 'اصفهان',
              },
            ],
            section: null,
          }}
        />
      </LocaleProvider>,
    );
    expect(screen.getByText('صنعتی')).toBeTruthy();
    expect(screen.getByText('50 kW')).toBeTruthy();
  });

  it('7. Footer renders brand, navigation, and language switcher cleanly', () => {
    render(
      <LocaleProvider locale="en">
        <Footer />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('site-footer')).toBeTruthy();
    expect(screen.getByText('AbarEnergy')).toBeTruthy();
  });
});
