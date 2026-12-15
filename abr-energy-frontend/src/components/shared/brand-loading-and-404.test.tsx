import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrandLoading } from './brand-loading';
import { PageLoading } from './loading';
import { NotFoundView } from './not-found-view';

vi.mock('@/i18n', () => ({
  useLocale: () => ({
    locale: 'fa',
    isRTL: true,
    t: (k: string) => k,
  }),
}));

describe('BrandLoading & PageLoading', () => {
  it('renders logo-based loading indicator with status role and AbarEnergy logo', () => {
    render(<BrandLoading label="در حال بارگذاری..." />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByAltText('AbarEnergy')).toBeInTheDocument();
    expect(screen.getByText('در حال بارگذاری...')).toBeInTheDocument();
  });

  it('PageLoading delegates to BrandLoading', () => {
    render(<PageLoading />);
    expect(screen.getByTestId('brand-loading')).toBeInTheDocument();
  });
});

describe('NotFoundView (404 Page)', () => {
  it('renders Persian RTL 404 page with logo and navigation links', () => {
    render(<NotFoundView forcedLocale="fa" />);
    const sec = screen.getByTestId('not-found-page');
    expect(sec.getAttribute('dir')).toBe('rtl');
    expect(screen.getByAltText('AbarEnergy')).toBeInTheDocument();
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('بازگشت به صفحه اصلی')).toBeInTheDocument();
  });

  it('renders English LTR 404 page', () => {
    render(<NotFoundView forcedLocale="en" />);
    const sec = screen.getByTestId('not-found-page');
    expect(sec.getAttribute('dir')).toBe('ltr');
    expect(screen.getByText('404 — Page Not Found')).toBeInTheDocument();
    expect(screen.getByText('Back to Home')).toBeInTheDocument();
  });
});
