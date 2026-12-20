import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  usePathname: () => '/ar/register',
}));
import { localizeHref, LocalizedLink, locales } from '@/i18n';
import { LocaleContext } from '@/i18n/locale-context';
import { middleware, config as middlewareConfig } from '@/middleware';
import { useAuthStore } from '@/stores/auth-store';

describe('Phase 31 — Comprehensive Routing, Auth & Middleware Audit', () => {
  it('localizeHref prefixes relative routes for every supported locale (fa, en, ar)', () => {
    for (const loc of locales) {
      expect(localizeHref('/', loc)).toBe(`/${loc}`);
      expect(localizeHref('/login', loc)).toBe(`/${loc}/login`);
      expect(localizeHref('/dashboard', loc)).toBe(`/${loc}/dashboard`);
      expect(localizeHref('/admin', loc)).toBe(`/${loc}/admin`);
      expect(localizeHref('/admin/products', loc)).toBe(`/${loc}/admin/products`);
    }
  });

  it('localizeHref prevents repeated locale prefixes (/fa/fa/..., /en/ar/...)', () => {
    expect(localizeHref('/fa/fa/dashboard', 'fa')).toBe('/fa/dashboard');
    expect(localizeHref('/en/ar/admin/products', 'en')).toBe('/en/admin/products');
    expect(localizeHref(localizeHref('/calculator', 'ar'), 'ar')).toBe('/ar/calculator');
    expect(localizeHref('/fa/calculator', 'fa')).toBe('/fa/calculator');
    expect(localizeHref('/en/products/ae-620m', 'fa')).toBe('/en/products/ae-620m');
  });

  it('localizeHref never modifies external URLs, schemes, API paths, or static/media/font assets', () => {
    expect(localizeHref('https://abarenergy.com/docs', 'fa')).toBe('https://abarenergy.com/docs');
    expect(localizeHref('http://example.com', 'en')).toBe('http://example.com');
    expect(localizeHref('//cdn.example.com/app.js', 'fa')).toBe('//cdn.example.com/app.js');
    expect(localizeHref('mailto:info@abarenergy.com', 'en')).toBe('mailto:info@abarenergy.com');
    expect(localizeHref('tel:+982100000000', 'ar')).toBe('tel:+982100000000');
    expect(localizeHref('/api/v1/site-config/', 'fa')).toBe('/api/v1/site-config/');
    expect(localizeHref('/_next/static/chunks/app.js', 'en')).toBe('/_next/static/chunks/app.js');
    expect(localizeHref('/static/admin/css/base.css', 'fa')).toBe('/static/admin/css/base.css');
    expect(localizeHref('/media/company/logo.png', 'fa')).toBe('/media/company/logo.png');
    expect(localizeHref('/fonts/estedad/Estedad.woff2', 'en')).toBe('/fonts/estedad/Estedad.woff2');
    expect(localizeHref('/abar-energy-logo.png', 'ar')).toBe('/abar-energy-logo.png');
    expect(localizeHref('/robots.txt', 'en')).toBe('/robots.txt');
    expect(localizeHref('/sitemap.xml', 'fa')).toBe('/sitemap.xml');
  });

  it('localizeHref preserves query strings, hash fragments, and dynamic route parameters', () => {
    expect(localizeHref('/calculator?edit=42#step-2', 'fa')).toBe('/fa/calculator?edit=42#step-2');
    expect(localizeHref('/products/mono-620w?ref=home#specs', 'en')).toBe(
      '/en/products/mono-620w?ref=home#specs'
    );
    expect(localizeHref('/articles/solar-guide-2026?lang=ar#summary', 'ar')).toBe(
      '/ar/articles/solar-guide-2026?lang=ar#summary'
    );
    expect(localizeHref('#top', 'ar')).toBe('#top');
  });

  it('LocalizedLink renders localized hrefs for admin, dashboard, dynamic routes, and raw <a> for external/mailto/tel', () => {
    render(
      <LocaleContext.Provider
        value={{
          locale: 'ar',
          setLocale: () => {},
          t: (k) => k,
          dir: 'rtl',
          isRTL: true,
        }}
      >
        <LocalizedLink href="/admin">Admin</LocalizedLink>
        <LocalizedLink href="/admin/products">Admin Products</LocalizedLink>
        <LocalizedLink href="/dashboard/calculations">Dashboard Calcs</LocalizedLink>
        <LocalizedLink href="/products/solar-1?tab=specs#top">Products</LocalizedLink>
        <LocalizedLink href="https://example.com">External</LocalizedLink>
        <LocalizedLink href="mailto:info@abarenergy.com">Email</LocalizedLink>
        <LocalizedLink href="tel:+982100000000">Phone</LocalizedLink>
      </LocaleContext.Provider>
    );

    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/ar/admin');
    expect(screen.getByRole('link', { name: 'Admin Products' })).toHaveAttribute('href', '/ar/admin/products');
    expect(screen.getByRole('link', { name: 'Dashboard Calcs' })).toHaveAttribute('href', '/ar/dashboard/calculations');
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/ar/products/solar-1?tab=specs#top');
    expect(screen.getByRole('link', { name: 'External' })).toHaveAttribute('href', 'https://example.com');
    expect(screen.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:info@abarenergy.com');
    expect(screen.getByRole('link', { name: 'Phone' })).toHaveAttribute('href', 'tel:+982100000000');
  });

  it('middleware redirects unprefixed routes using cookie or default locale and preserves query', () => {
    const reqRoot = new NextRequest('https://abarenergy.com/');
    const resRoot = middleware(reqRoot);
    expect(resRoot.status).toBe(307);
    expect(resRoot.headers.get('location')).toBe('https://abarenergy.com/fa');

    const reqEnCookie = new NextRequest('https://abarenergy.com/calculator?edit=7', {
      headers: { cookie: 'locale=en' },
    });
    const resEn = middleware(reqEnCookie);
    expect(resEn.status).toBe(307);
    expect(resEn.headers.get('location')).toBe('https://abarenergy.com/en/calculator?edit=7');

    const reqPrefixed = new NextRequest('https://abarenergy.com/ar/products');
    const resPrefixed = middleware(reqPrefixed);
    expect(resPrefixed.status).toBe(200);
    expect(resPrefixed.cookies.get('locale')?.value).toBe('ar');
  });

  it('middleware matcher excludes /api, /_next, /media, /static, /fonts, and static extensions', () => {
    const pattern = middlewareConfig.matcher[0];
    const re = new RegExp(`^${pattern}$`);
    expect(re.test('/api/v1/health/')).toBe(false);
    expect(re.test('/_next/static/chunks/main.js')).toBe(false);
    expect(re.test('/media/uploads/logo.png')).toBe(false);
    expect(re.test('/static/admin/css/base.css')).toBe(false);
    expect(re.test('/fonts/estedad.woff2')).toBe(false);
    expect(re.test('/favicon.ico')).toBe(false);
    expect(re.test('/robots.txt')).toBe(false);
    expect(re.test('/sitemap.xml')).toBe(false);
    expect(re.test('/')).toBe(true);
    expect(re.test('/dashboard')).toBe(true);
    expect(re.test('/fa/admin/products')).toBe(true);
  });

  it('localizeHref & LocalizedLink produce exact fa, en, and ar prefixes for public and admin CRUD routes', () => {
    const routes = [
      '/products',
      '/products/category',
      '/services',
      '/projects',
      '/articles',
      '/calculator',
      '/contact',
      '/about',
      '/admin',
      '/admin/products/categories',
      '/admin/products/categories/12/edit',
      '/admin/articles/new',
      '/admin/projects',
      '/admin/services',
    ];

    for (const loc of locales) {
      for (const route of routes) {
        expect(localizeHref(route, loc)).toBe(`/${loc}${route}`);
      }

      const { unmount } = render(
        <LocaleContext.Provider
          value={{
            locale: loc,
            setLocale: () => {},
            t: (k) => k,
            dir: loc === 'en' ? 'ltr' : 'rtl',
            isRTL: loc !== 'en',
          }}
        >
          <LocalizedLink href="/products">Products</LocalizedLink>
          <LocalizedLink href="/admin">Admin</LocalizedLink>
          <LocalizedLink href="/admin/products/categories">Categories</LocalizedLink>
        </LocaleContext.Provider>
      );

      expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', `/${loc}/products`);
      expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', `/${loc}/admin`);
      expect(screen.getByRole('link', { name: 'Categories' })).toHaveAttribute(
        'href',
        `/${loc}/admin/products/categories`
      );
      unmount();
    }
  });

  it('middleware redirects unprefixed routes for fa, en, and ar cookies and preserves locale cookie on prefixed paths', () => {
    for (const loc of locales) {
      const unprefixed = new NextRequest('https://abarenergy.com/admin/products/categories', {
        headers: { cookie: `locale=${loc}` },
      });
      const redirectRes = middleware(unprefixed);
      expect(redirectRes.status).toBe(307);
      expect(redirectRes.headers.get('location')).toBe(
        `https://abarenergy.com/${loc}/admin/products/categories`
      );

      const prefixed = new NextRequest(`https://abarenergy.com/${loc}/services`);
      const passRes = middleware(prefixed);
      expect(passRes.status).toBe(200);
      expect(passRes.cookies.get('locale')?.value).toBe(loc);
    }
  });

  it('middleware applies private, no-store Cache-Control on sensitive routes and leaves public routes cacheable', () => {
    const privateRoutes = [
      '/fa/admin',
      '/en/admin/products',
      '/ar/dashboard',
      '/fa/dashboard/profile',
      '/fa/login',
      '/en/register',
      '/ar/forgot-password',
      '/fa/preview/homepage',
      '/en/account',
      '/login',
      '/dashboard',
    ];

    for (const route of privateRoutes) {
      const res = middleware(new NextRequest(`https://abarenergy.com${route}`));
      expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    }

    const publicRoutes = ['/fa', '/en/products', '/ar/calculator', '/fa/articles/solar-guide'];
    for (const route of publicRoutes) {
      const res = middleware(new NextRequest(`https://abarenergy.com${route}`));
      expect(res.headers.get('Cache-Control')).toBeNull();
    }
  });

  it('middleware redirects using NEXT_PUBLIC_SITE_URL instead of internal 127.0.0.1:3000 origin while preserving query and private cache headers', () => {
    const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = 'https://abarenergy.com';
    try {
      const rootRes = middleware(new NextRequest('http://127.0.0.1:3000/'));
      expect(rootRes.status).toBe(307);
      expect(rootRes.headers.get('location')).toBe('https://abarenergy.com/fa');

      const queryRes = middleware(
        new NextRequest('http://127.0.0.1:3000/calculator?edit=42', {
          headers: { cookie: 'locale=en' },
        })
      );
      expect(queryRes.status).toBe(307);
      expect(queryRes.headers.get('location')).toBe('https://abarenergy.com/en/calculator?edit=42');
      expect(queryRes.headers.get('Cache-Control')).toBeNull();

      const privateRes = middleware(
        new NextRequest('http://127.0.0.1:3000/login?next=/fa/admin', {
          headers: { cookie: 'locale=ar' },
        })
      );
      expect(privateRes.status).toBe(307);
      expect(privateRes.headers.get('location')).toBe('https://abarenergy.com/ar/login?next=/fa/admin');
      expect(privateRes.headers.get('Cache-Control')).toBe('private, no-store');
    } finally {
      if (prevSiteUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL;
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;
      }
    }
  });
});

describe('Phase 31 — Auth & Axios Refresh Redirect Preservation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it('axios 401 refresh failure redirects to /${storedLocale}/login', async () => {
    const originalLocation = window.location;
    const mockLocation = { pathname: '/en/dashboard', href: 'https://abarenergy.com/en/dashboard' };
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: mockLocation,
    });
    localStorage.setItem('locale', 'en');

    const { default: axiosInstance } = await import('@/api/axios');
    const axiosMod = await import('axios');
    vi.spyOn(axiosMod.default, 'get').mockResolvedValue({ data: { csrfToken: 'tok' } });
    vi.spyOn(axiosMod.default, 'post').mockRejectedValueOnce(new Error('Refresh expired'));

    const handlers = (axiosInstance.interceptors.response as unknown as {
      handlers: Array<{ rejected: (err: unknown) => Promise<unknown> }>;
    }).handlers;
    const rejectedHandler = handlers[0].rejected;

    await expect(
      rejectedHandler({
        response: { status: 401 },
        config: { url: '/users/me/', headers: {} },
      })
    ).rejects.toThrow('Refresh expired');

    expect(mockLocation.href).toBe('/en/login');

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('LoginPage and RegisterPage render locale-prefixed auth switch links', async () => {
    const { default: LoginPage } = await import('@/app/[locale]/(auth)/login/page');
    const { default: RegisterPage } = await import('@/app/[locale]/(auth)/register/page');

    const wrapper = (ui: React.ReactNode) => (
      <LocaleContext.Provider
        value={{ locale: 'en', setLocale: () => {}, t: (k) => k, dir: 'ltr', isRTL: false }}
      >
        {ui}
      </LocaleContext.Provider>
    );

    const { unmount } = render(wrapper(<LoginPage />));
    expect(screen.getByRole('link', { name: 'common.register' })).toHaveAttribute('href', '/en/register');
    unmount();

    render(wrapper(<RegisterPage />));
    expect(screen.getByRole('link', { name: 'auth.login_cta' })).toHaveAttribute('href', '/en/login');
  });

  it('RegisterPage submits and redirects to /${locale}/dashboard across locales', async () => {
    const { default: axiosInstance } = await import('@/api/axios');
    vi.spyOn(axiosInstance, 'post').mockResolvedValueOnce({
      data: { user: { id: 'u1', email: 'new@abarenergy.com', role: 'customer', full_name: 'New User' } },
    });

    const { default: RegisterPage } = await import('@/app/[locale]/(auth)/register/page');
    render(
      <LocaleContext.Provider
        value={{ locale: 'ar', setLocale: () => {}, t: (k) => k, dir: 'rtl', isRTL: true }}
      >
        <RegisterPage />
      </LocaleContext.Provider>
    );

    fireEvent.change(screen.getByLabelText('auth.full_name'), { target: { value: 'New User' } });
    fireEvent.change(screen.getByLabelText('auth.email_label'), { target: { value: 'new@abarenergy.com' } });
    fireEvent.change(screen.getByLabelText('auth.password_label'), { target: { value: 'StrongPass123!' } });
    fireEvent.change(screen.getByLabelText('auth.confirm_password'), { target: { value: 'StrongPass123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'auth.register_cta' }));

    await waitFor(() => {
      expect(axiosInstance.post).toHaveBeenCalledWith('/auth/register/', expect.any(Object));
      expect(mockPush).toHaveBeenCalledWith('/ar/dashboard');
    });
  });
});
