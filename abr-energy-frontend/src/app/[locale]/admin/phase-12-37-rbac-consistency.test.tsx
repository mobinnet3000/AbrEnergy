import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { adminNavSections } from '@/config/navigation';
import { canViewAdminItem } from '@/lib/admin-permissions';
import type { UserRole } from '@/types';

const mockUseAuthStore = vi.fn();

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: { user: { role: UserRole } | null }) => unknown) =>
    mockUseAuthStore(selector),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/admin',
}));

vi.mock('@/i18n', () => ({
  useLocale: () => ({ t: (k: string) => k, locale: 'fa' }),
}));

vi.mock('@/hooks/use-api', () => ({
  useAdminProducts: () => ({ data: { results: [] }, isLoading: false, error: null, refetch: vi.fn() }),
  useAdminArticles: () => ({ data: { results: [] }, isLoading: false, error: null, refetch: vi.fn() }),
  useAdminServices: () => ({ data: { results: [] }, isLoading: false, error: null, refetch: vi.fn() }),
  useAdminDashboardOverview: () => ({ data: undefined, isLoading: false, error: null, refetch: vi.fn() }),
}));

import AdminDashboardPage from './page';

describe('Phase 12.37 — Frontend/Backend RBAC Consistency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines explicit roles arrays on every adminNavSections item', () => {
    const allItems = adminNavSections.flatMap((s) => s.items);
    for (const item of allItems) {
      expect(Array.isArray(item.roles), `Missing roles on ${item.href}`).toBe(true);
      expect(item.roles!.length, `Empty roles on ${item.href}`).toBeGreaterThan(0);
    }
  });

  it('shows only backend-authorized sidebar routes per role', () => {
    const visibleFor = (role: UserRole) =>
      adminNavSections
        .flatMap((s) => s.items)
        .filter((item) => canViewAdminItem(item.roles, role))
        .map((item) => item.href);

    // product_manager sees products/categories, NOT articles/services/projects/homepage/seo/users
    const pm = visibleFor('product_manager');
    expect(pm).toContain('/admin/products');
    expect(pm).toContain('/admin/products/categories');
    expect(pm).not.toContain('/admin/articles');
    expect(pm).not.toContain('/admin/services');
    expect(pm).not.toContain('/admin/projects');
    expect(pm).not.toContain('/admin/content/homepage');
    expect(pm).not.toContain('/admin/seo');
    expect(pm).not.toContain('/admin/users');

    // seo_manager sees seo, NOT homepage/articles/products
    const seo = visibleFor('seo_manager');
    expect(seo).toContain('/admin/seo');
    expect(seo).not.toContain('/admin/content/homepage');
    expect(seo).not.toContain('/admin/articles');
    expect(seo).not.toContain('/admin/products');

    // analyst sees seo and activity-log, NOT content/products/contacts/users
    const analyst = visibleFor('analyst');
    expect(analyst).toContain('/admin/seo');
    expect(analyst).toContain('/admin/activity-log');
    expect(analyst).not.toContain('/admin/articles');
    expect(analyst).not.toContain('/admin/products');
    expect(analyst).not.toContain('/admin/contacts');
    expect(analyst).not.toContain('/admin/users');

    // engineer sees inquiries, NOT contacts/content/products
    const engineer = visibleFor('engineer');
    expect(engineer).toContain('/admin/inquiries');
    expect(engineer).not.toContain('/admin/contacts');
    expect(engineer).not.toContain('/admin/articles');
    expect(engineer).not.toContain('/admin/products');

    // customer sees nothing in admin sidebar
    expect(visibleFor('customer')).toEqual([]);
  });

  it('hides content quick actions from product_manager on AdminDashboardPage', () => {
    mockUseAuthStore.mockImplementation((sel) => sel({ user: { role: 'product_manager' } }));
    render(<AdminDashboardPage />);

    expect(screen.getByRole('button', { name: /admin\.create_product/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /admin\.create_category/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /admin\.create_article/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /admin\.create_service/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /admin\.create_project/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /admin\.homepage_studio/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /admin\.media/i })).toBeNull();
  });

  it('hides Homepage Studio and content quick actions from seo_manager on AdminDashboardPage', () => {
    mockUseAuthStore.mockImplementation((sel) => sel({ user: { role: 'seo_manager' } }));
    render(<AdminDashboardPage />);

    expect(screen.queryByRole('button', { name: /admin\.homepage_studio/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /admin\.create_article/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /admin\.create_product/i })).toBeNull();
  });

  it('keeps full content and product quick actions for content_manager on AdminDashboardPage', () => {
    mockUseAuthStore.mockImplementation((sel) => sel({ user: { role: 'content_manager' } }));
    render(<AdminDashboardPage />);

    const quickActions = within(screen.getByRole('region', { name: 'admin.quick_actions' }));
    expect(quickActions.getByRole('button', { name: /admin\.create_product/i })).toBeInTheDocument();
    expect(quickActions.getByRole('button', { name: /admin\.create_article/i })).toBeInTheDocument();
    expect(quickActions.getByRole('button', { name: /admin\.create_service/i })).toBeInTheDocument();
    expect(quickActions.getByRole('button', { name: /admin\.create_project/i })).toBeInTheDocument();
    expect(quickActions.getByRole('button', { name: /admin\.homepage_studio/i })).toBeInTheDocument();
    expect(quickActions.getByRole('button', { name: /admin\.media/i })).toBeInTheDocument();
    expect(quickActions.queryByRole('button', { name: /admin\.site_settings/i })).toBeNull();
  });
});
