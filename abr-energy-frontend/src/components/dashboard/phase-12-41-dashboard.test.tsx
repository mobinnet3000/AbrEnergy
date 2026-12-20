import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { KpiCard } from './KpiCard';
import {
  ContentInventoryChart,
  StatusDonutChart,
  ContentHealthChart,
  MediaInventoryChart,
  CustomerCalculationsChart,
} from './charts';
import { DataTable } from '@/components/shared/data-table';
import type { DashboardOverview } from '@/api';
import type { CalculationHistory } from '@/types';

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    t: (key: string) => key,
    locale: 'fa' as const,
    dir: 'rtl' as const,
    isRTL: true,
  }),
}));

const sampleOverview: DashboardOverview = {
  products: {
    total: 24,
    published: 18,
    draft: 4,
    archived: 2,
    hidden: 1,
    featured: 5,
    without_image: 2,
    without_document: 6,
    without_seo_title: 3,
  },
  product_categories: { total: 8, active: 7, inactive: 1 },
  articles: { total: 12, published: 9, draft: 2, scheduled: 1, without_cover: 1 },
  services: { total: 6, active: 5, inactive: 1 },
  projects: { total: 10, featured: 4 },
  gallery: { images: 30, images_active: 28, categories: 4 },
  media: { total: 45, images: 32, documents: 13 },
  documents: { total: 14 },
  generated_at: '2026-11-12T10:00:00Z',
};

const zeroOverview: DashboardOverview = {
  products: {
    total: 0,
    published: 0,
    draft: 0,
    archived: 0,
    hidden: 0,
    featured: 0,
    without_image: 0,
    without_document: 0,
    without_seo_title: 0,
  },
  product_categories: { total: 0, active: 0, inactive: 0 },
  articles: { total: 0, published: 0, draft: 0, scheduled: 0, without_cover: 0 },
  services: { total: 0, active: 0, inactive: 0 },
  projects: { total: 0, featured: 0 },
  gallery: { images: 0, images_active: 0, categories: 0 },
  media: { total: 0, images: 0, documents: 0 },
  documents: { total: 0 },
  generated_at: '2026-11-12T10:00:00Z',
};

describe('Phase 12.41 — Enterprise Dashboard & Data Visualization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('KpiCard renders real numeric value, subtitle, and deep link', () => {
    render(
      <KpiCard
        label="admin.products"
        value={24}
        subtitle="18 published"
        href="/admin/products"
      />,
    );
    expect(screen.getByText('admin.products')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('18 published')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /common\.view_all/i })).toHaveAttribute(
      'href',
      '/fa/admin/products',
    );
  });

  it('KpiCard renders error state with retry action instead of fake zero', () => {
    const onRetry = vi.fn();
    render(
      <KpiCard
        label="admin.products"
        value={null}
        error={new Error('Network')}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText('—')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'admin.try_again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('ContentInventoryChart renders interactive series toggles and honest empty state', () => {
    const { rerender } = render(
      <ContentInventoryChart
        overview={sampleOverview}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
      />,
    );
    const draftToggle = screen.getByRole('button', { name: 'admin.status_draft' });
    expect(draftToggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(draftToggle);
    expect(draftToggle).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <ContentInventoryChart
        overview={zeroOverview}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('admin.show_none')).toBeInTheDocument();
  });

  it('StatusDonutChart renders real breakdown percentages and center total', () => {
    render(
      <StatusDonutChart
        title="Products Status"
        segments={[
          { name: 'Published', value: 18, color: '#065F46' },
          { name: 'Draft', value: 6, color: '#D97706' },
        ]}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('admin.total_items: 24')).toBeInTheDocument();
    expect(screen.getByText('(75%)')).toBeInTheDocument();
    expect(screen.getByText('(25%)')).toBeInTheDocument();
  });

  it('ContentHealthChart and MediaInventoryChart render honest empty states on zero data', () => {
    const { rerender } = render(
      <ContentHealthChart
        overview={zeroOverview}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('admin.show_none')).toBeInTheDocument();

    rerender(
      <MediaInventoryChart
        overview={zeroOverview}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText('admin.show_none')).toBeInTheDocument();
  });

  it('CustomerCalculationsChart renders real records and empty state when none exist', () => {
    const records: CalculationHistory[] = [
      {
        id: 'c1',
        city: 'Tehran',
        system_type: 'on_grid',
        daily_consumption: 22.5,
        estimated_cost: 4200,
        roi_years: 4.5,
        created_at: '2026-10-01T10:00:00Z',
      },
    ];
    const { rerender } = render(
      <CustomerCalculationsChart calculations={records} isLoading={false} />,
    );
    expect(screen.getByText('dashboard.calculation_analytics')).toBeInTheDocument();

    rerender(<CustomerCalculationsChart calculations={[]} isLoading={false} />);
    expect(screen.getByText('dashboard.no_calculations_yet')).toBeInTheDocument();
  });

  it('DataTable renders localized search, empty state, and pagination controls', () => {
    const onSearch = vi.fn();
    const onPageChange = vi.fn();
    render(
      <DataTable
        columns={[{ key: 'name', header: 'Name' }]}
        data={[]}
        keyField="id"
        searchable
        onSearch={onSearch}
        page={1}
        totalPages={3}
        onPageChange={onPageChange}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText('common.search_placeholder'), {
      target: { value: 'solar' },
    });
    expect(onSearch).toHaveBeenCalledWith('solar');
    expect(screen.getByText('common.no_data_found')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'common.next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
