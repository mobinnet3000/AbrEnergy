import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import { LocaleProvider } from '@/i18n/locale-provider';
import { activeLocales, localeDirections, type Locale } from '@/i18n/config';
import { t as translate } from '@/i18n/translations';
import { buildHomepageMetadata, homepageCopy } from '@/lib/homepage';
import { HomepageAmbientLayer } from './HomepageAmbientLayer';
import { HeroSection } from './HeroSection';
import { AboutSection } from './AboutSection';
import { CalculatorSection } from './CalculatorSection';
import { ContactSection } from './ContactSection';
import { HomepageClient } from '@/app/[locale]/(public)/homepage-client';
import { LocaleSwitcherMenu } from '@/components/layout/shell-controls';
import type { HomepagePayload } from '@/types';

const pushMock = vi.fn();
let currentPathname = '/fa';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => currentPathname,
}));

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    const { fill: _f, priority: _p, ...rest } = props;
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...rest} />;
  },
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...rest }: { children: ReactNode; href: string }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock('@/hooks/use-api', () => ({
  useHomepage: () => ({ data: undefined, isLoading: false }),
  useSiteSettings: () => ({
    data: {
      company_name: 'ابر انرژی',
      company_name_en: 'AbarEnergy',
      footer_text: 'متن فوتر فارسی',
      hero_subtitle: 'زیرعنوان فارسی از تنظیمات',
    },
  }),
  useFeaturedPublicProducts: () => ({ data: [], isLoading: false }),
  usePublicProductCategories: () => ({ data: [], isLoading: false }),
  useServices: () => ({ data: [], isLoading: false, error: null, refetch: vi.fn() }),
  useFeaturedProjects: () => ({ data: [], isLoading: false, error: null }),
  useArticles: () => ({ data: [], isLoading: false }),
}));

function mockMatchMedia({ reduced = false, fine = true } = {}) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        query.includes('prefers-reduced-motion')
          ? reduced
          : query.includes('pointer: fine')
            ? fine
            : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

const persianCmsPayload: HomepagePayload = {
  hero: {
    eyebrow: 'ابر انرژی — پیشرو در انرژی خورشیدی',
    title: 'طلوع آفتاب، از خانه شماست',
    subtitle: 'راهکارهای مهندسی نیروگاه خورشیدی',
    primary_cta: { label: 'مشاهده محصولات', url: '/products', enabled: true },
    secondary_cta: { label: 'محاسبه سیستم خورشیدی', url: '/calculator', enabled: true },
    enabled: true,
  },
  sections: [],
  featured_products: [],
  categories: [],
  services: [],
  calculator: {
    title: 'سیستم خورشیدی خود را طراحی کنید',
    subtitle: '',
    description: 'تخمین ظرفیت و بازگشت سرمایه',
    cta_label: 'شروع محاسبه',
    cta_url: '/calculator',
    enabled: true,
  },
  projects: [],
  articles: [],
  contact: {
    title: 'آماده شروع پروژه خورشیدی خود هستید؟',
    subtitle: '',
    description: 'برای مشاوره تماس بگیرید',
    cta_label: 'تماس با ما',
    cta_url: '/contact',
    secondary_cta: { label: 'درخواست قیمت', url: '/contact' },
    enabled: true,
  },
  visuals: [],
  seo: {
    title: 'عنوان فارسی',
    description: 'توضیح فارسی',
    canonical_url: '',
    robots: 'index_follow',
    og_title: '',
    og_description: '',
    og_image_url: '',
  },
};

function renderWithLocale(locale: Locale, ui: ReactNode) {
  return render(<LocaleProvider locale={locale}>{ui}</LocaleProvider>);
}

describe('Phase 12.42 — Homepage Ambient Experience & Multilingual Launch', () => {
  beforeEach(() => {
    pushMock.mockReset();
    currentPathname = '/fa';
    mockMatchMedia({ reduced: false, fine: true });
  });

  it('mounts HomepageAmbientLayer inside homepage-experience-root only on homepage', () => {
    renderWithLocale('fa', <HomepageClient previewPayload={persianCmsPayload} />);
    const root = screen.getByTestId('homepage-experience-root');
    const ambient = screen.getByTestId('homepage-ambient-layer');
    expect(root).toHaveClass('homepage-experience');
    expect(ambient).toHaveAttribute('aria-hidden', 'true');
    expect(ambient).toHaveClass('pointer-events-none');
  });

  it('respects prefers-reduced-motion by falling back to static ambient glow without canvas', () => {
    mockMatchMedia({ reduced: true, fine: true });
    render(<HomepageAmbientLayer />);
    const ambient = screen.getByTestId('homepage-ambient-layer');
    expect(ambient).toHaveAttribute('data-motion-mode', 'reduced');
    expect(screen.queryByTestId('homepage-ambient-canvas')).toBeNull();
  });

  it('disables pointer canvas on touch-only devices', () => {
    mockMatchMedia({ reduced: false, fine: false });
    render(<HomepageAmbientLayer />);
    const ambient = screen.getByTestId('homepage-ambient-layer');
    expect(ambient).toHaveAttribute('data-motion-mode', 'touch');
    expect(screen.queryByTestId('homepage-ambient-canvas')).toBeNull();
  });

  it('renders English homepage without Persian CMS leftovers and sets dir="ltr"', () => {
    currentPathname = '/en';
    renderWithLocale(
      'en',
      <>
        <HeroSection hero={persianCmsPayload.hero} featured={[]} categories={[]} visuals={[]} />
        <AboutSection />
        <CalculatorSection cms={persianCmsPayload.calculator} />
        <ContactSection cms={persianCmsPayload.contact} />
      </>,
    );
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('hero-slogan')).toHaveTextContent('Sunrise starts at your home');
    expect(screen.getByTestId('hero-cta-primary')).toHaveTextContent('Browse products');
    expect(screen.getByTestId('hero-cta-secondary')).toHaveTextContent('Calculate Solar System');
    expect(screen.getByText('End-to-End EPC Delivery')).toBeInTheDocument();
    expect(screen.getByText('Design Your Solar System')).toBeInTheDocument();
    expect(screen.getByText('Ready to Start Your Solar Project?')).toBeInTheDocument();
    // No Persian strings from persianCmsPayload leaked into English
    expect(screen.queryByText(/طلوع آفتاب/)).toBeNull();
    expect(screen.queryByText(/مشاهده محصولات/)).toBeNull();
  });

  it('renders Arabic homepage without Persian CMS leftovers and sets dir="rtl"', () => {
    currentPathname = '/ar';
    renderWithLocale(
      'ar',
      <>
        <HeroSection hero={persianCmsPayload.hero} featured={[]} categories={[]} visuals={[]} />
        <AboutSection />
        <CalculatorSection cms={persianCmsPayload.calculator} />
        <ContactSection cms={persianCmsPayload.contact} />
      </>,
    );
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByTestId('hero-slogan')).toHaveTextContent('شروق الشمس، من منزلك');
    expect(screen.getByTestId('hero-cta-primary')).toHaveTextContent('عرض المنتجات');
    expect(screen.getByText('سير العمل الهندسي والتنفيذي')).toBeInTheDocument();
    expect(screen.getByText('صمم نظامك الشمسي')).toBeInTheDocument();
    expect(screen.queryByText(/طلوع آفتاب/)).toBeNull();
  });

  it('exposes fa, en, and ar in LocaleSwitcherMenu and switches homepage route', () => {
    currentPathname = '/fa';
    renderWithLocale('fa', <LocaleSwitcherMenu />);
    const trigger = screen.getByRole('button', { name: 'زبان' });
    fireEvent.click(trigger);

    expect(activeLocales).toEqual(['fa', 'en', 'ar']);
    const enBtn = screen.getByRole('button', { name: /English/ });
    fireEvent.click(enBtn);
    expect(pushMock).toHaveBeenCalledWith('/en');
  });

  it('builds localized homepage metadata for fa, en, and ar', () => {
    const enMeta = buildHomepageMetadata(persianCmsPayload, 'en');
    expect(enMeta.title).toContain('AbarEnergy');
    expect(enMeta.openGraph?.locale).toBe('en_US');
    expect((enMeta.alternates as { canonical: string }).canonical).toContain('/en');

    const arMeta = buildHomepageMetadata(persianCmsPayload, 'ar');
    expect(arMeta.title).toContain('أبر إنيرجي');
    expect(arMeta.openGraph?.locale).toBe('ar_SA');
    expect((arMeta.alternates as { canonical: string }).canonical).toContain('/ar');
  });

  it('has complete homepage translation keys in fa, en, and ar without raw keys', () => {
    const requiredKeys = [
      'common.site_name', 'common.site_slogan', 'common.login', 'common.language',
      'common.view_all', 'common.learn_more', 'common.previous', 'common.next',
      'nav.home', 'nav.products', 'nav.services', 'nav.projects', 'nav.resources', 'nav.contact', 'nav.calculator',
      'home.hero_slogan', 'home.hero_lead', 'home.hero_point_1', 'home.hero_point_2', 'home.hero_point_3',
      'home.hero_cta_products', 'home.cta_calculator', 'home.featured_title', 'home.categories_title',
      'home.services_title', 'home.calculator_title', 'home.projects_title', 'home.articles_title',
      'home.contact_title', 'footer.company', 'footer.copyright',
    ];
    for (const loc of ['fa', 'en', 'ar'] as const) {
      expect(localeDirections[loc]).toBe(loc === 'en' ? 'ltr' : 'rtl');
      for (const k of requiredKeys) {
        const val = translate(loc, k);
        expect(val, `${loc}:${k}`).toBeTruthy();
        expect(val, `${loc}:${k} should not be raw key`).not.toBe(k);
        expect(val, `${loc}:${k} should not be last segment`).not.toBe(k.split('.').pop());
      }
    }
    expect(homepageCopy('طلوع آفتاب، از خانه شماست', 'Sunrise starts at your home', 'en')).toBe(
      'Sunrise starts at your home',
    );
  });
});
