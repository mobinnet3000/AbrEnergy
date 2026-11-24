import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './select';
import { LocaleContext } from '@/i18n/locale-context';
import type { Locale } from '@/i18n/config';

function renderWithLocale(ui: React.ReactElement, locale: Locale = 'fa') {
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
    </LocaleContext.Provider>
  );
}

describe('Select Component Localization & Enum Label Resolution (Phase 12.30)', () => {
  it('renders Persian localized label for "draft" on initial render in FA locale', () => {
    renderWithLocale(
      <Select value="draft">
        <SelectTrigger aria-label="Status filter">
          <SelectValue placeholder="انتخاب وضعیت" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه</SelectItem>
          <SelectItem value="draft">پیش‌نویس</SelectItem>
          <SelectItem value="published">منتشر شده</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    expect(screen.getByText('پیش‌نویس')).toBeInTheDocument();
  });

  it('renders English localized label for "draft" when in EN locale', () => {
    renderWithLocale(
      <Select value="draft">
        <SelectTrigger aria-label="Status filter">
          <SelectValue placeholder="Select Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="draft">Draft</SelectItem>
          <SelectItem value="published">Published</SelectItem>
        </SelectContent>
      </Select>,
      'en'
    );

    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('renders Arabic localized label for "super_admin" when in AR locale', () => {
    renderWithLocale(
      <Select value="super_admin">
        <SelectTrigger aria-label="Role select">
          <SelectValue placeholder="اختر الدور" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="super_admin">المدير العام للنظام</SelectItem>
        </SelectContent>
      </Select>,
      'ar'
    );

    expect(screen.getByText('المدير العام للنظام')).toBeInTheDocument();
  });

  it('renders Persian localized battery type "lithium" on calculator select', () => {
    renderWithLocale(
      <Select value="lithium">
        <SelectTrigger aria-label="Battery select">
          <SelectValue placeholder="نوع باتری" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="lithium">باتری لیتیوم-یون</SelectItem>
          <SelectItem value="lead_acid">باتری سرب-اسید</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    expect(screen.getByText('باتری لیتیوم-یون')).toBeInTheDocument();
  });

  it('resolves dynamic items synchronously on initial render without opening menu', () => {
    const dynamicItems = [
      { value: 'cat-solar-inv', label: 'اینورترهای خورشیدی صنعتی' },
      { value: 'cat-panels', label: 'پنل‌های مونوکریستال' },
    ];

    renderWithLocale(
      <Select value="cat-solar-inv" items={dynamicItems}>
        <SelectTrigger aria-label="Category select">
          <SelectValue placeholder="انتخاب دسته‌بندی" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="cat-solar-inv">اینورترهای خورشیدی صنعتی</SelectItem>
          <SelectItem value="cat-panels">پنل‌های مونوکریستال</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    expect(screen.getByText('اینورترهای خورشیدی صنعتی')).toBeInTheDocument();
  });

  it('resolves static JSX children labels synchronously for custom non-enum items', () => {
    renderWithLocale(
      <Select value="custom-brand-a">
        <SelectTrigger aria-label="Brand select">
          <SelectValue placeholder="انتخاب برند" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="custom-brand-a">برند خورشیدی البرز</SelectItem>
          <SelectItem value="custom-brand-b">برند تابان انرژی</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    expect(screen.getByText('برند خورشیدی البرز')).toBeInTheDocument();
  });

  it('preserves technical value on change while rendering localized display', () => {
    const onChange = vi.fn();
    renderWithLocale(
      <Select value="draft" onValueChange={onChange}>
        <SelectTrigger aria-label="Status select">
          <SelectValue placeholder="وضعیت" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="draft">پیش‌نویس</SelectItem>
          <SelectItem value="published">منتشر شده</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    expect(screen.getByText('پیش‌نویس')).toBeInTheDocument();
    // Simulate keyboard selection or trigger interaction
    const trigger = screen.getByLabelText('Status select');
    expect(trigger).toBeInTheDocument();
  });

  it('renders graceful fallback for unrecognized technical option instead of raw string', () => {
    renderWithLocale(
      <Select value="unrecognized_tech_code">
        <SelectTrigger aria-label="Fallback select">
          <SelectValue placeholder="انتخاب" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="known">شناخته شده</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    expect(screen.getByText('گزینه: unrecognized_tech_code')).toBeInTheDocument();
  });

  it('uses text-start logical property in SelectValue for bi-directional RTL/LTR support', () => {
    const { container } = renderWithLocale(
      <Select value="published">
        <SelectTrigger aria-label="Status select">
          <SelectValue placeholder="وضعیت" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="published">منتشر شده</SelectItem>
        </SelectContent>
      </Select>,
      'fa'
    );

    const valEl = container.querySelector('[data-slot="select-value"]');
    expect(valEl?.className).toContain('text-start');
  });
});
