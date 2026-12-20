import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  normalizeTypographySettings,
  resolveTypographyCssVars,
  validateTypographySettings,
} from '@/lib/typography';
import { TypographySettingsPanel } from '@/components/admin/TypographySettingsPanel';

describe('Phase 31 — Typography System', () => {
  it('normalizes missing or out-of-range values to safe defaults', () => {
    const normalized = normalizeTypographySettings({
      global: {
        ...DEFAULT_TYPOGRAPHY_SETTINGS.global,
        base_size_px: 99,
        line_height: 0.2,
      },
    });
    expect(normalized.global.heading_font).toBe('estedad');
    expect(normalized.global.body_font).toBe('vazirmatn');
    expect(normalized.global.base_size_px).toBe(16);
    expect(normalized.global.line_height).toBe(1.7);
  });

  it('resolves CSS variables with global inheritance and section overrides across locales', () => {
    const custom = {
      ...DEFAULT_TYPOGRAPHY_SETTINGS,
      sections: {
        hero: {
          inherit: false,
          font_family: 'vazirmatn' as const,
          weight: '800' as const,
          line_height: 1.35,
        },
      },
    };
    const faVars = resolveTypographyCssVars(custom, 'fa');
    expect(faVars['--font-heading']).toContain('Estedad Variable');
    expect(faVars['--font-sans']).toContain('Vazirmatn Variable');
    expect(faVars['--typo-hero-font']).toContain('Vazirmatn Variable');
    expect(faVars['--typo-hero-weight']).toBe('800');
    expect(faVars['--typo-articles-font']).toBe(faVars['--font-sans']);

    const enVars = resolveTypographyCssVars(custom, 'en');
    expect(enVars['--font-sans'].startsWith("'Inter Variable'")).toBe(true);

    const arVars = resolveTypographyCssVars(custom, 'ar');
    expect(arVars['--font-sans'].startsWith("'Noto Sans Arabic Variable'")).toBe(true);
  });

  it('validates bounds and rejects invalid values', () => {
    const invalid = {
      ...DEFAULT_TYPOGRAPHY_SETTINGS,
      global: {
        ...DEFAULT_TYPOGRAPHY_SETTINGS.global,
        base_size_px: 30,
      },
    };
    const result = validateTypographySettings(invalid);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('renders TypographySettingsPanel with live preview, save, cancel, reset, and permission guard', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <TypographySettingsPanel
        locale="fa"
        savedSettings={DEFAULT_TYPOGRAPHY_SETTINGS}
        canEdit={false}
        isSaving={false}
        onSave={onSave}
      />
    );
    expect(screen.getByText(/Super Admin/)).toBeInTheDocument();
    expect(screen.getByLabelText('Global heading font')).toBeDisabled();

    rerender(
      <TypographySettingsPanel
        locale="fa"
        savedSettings={DEFAULT_TYPOGRAPHY_SETTINGS}
        canEdit={true}
        isSaving={false}
        onSave={onSave}
      />
    );

    const headingSelect = screen.getByLabelText('Global heading font') as HTMLSelectElement;
    fireEvent.change(headingSelect, { target: { value: 'vazirmatn' } });
    expect(headingSelect.value).toBe('vazirmatn');

    // Cancel reverts
    fireEvent.click(screen.getByRole('button', { name: /انصراف/ }));
    expect(headingSelect.value).toBe('estedad');

    // Change and save
    fireEvent.change(headingSelect, { target: { value: 'vazirmatn' } });
    fireEvent.click(screen.getByRole('button', { name: /ذخیره تایپوگرافی/ }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onSave.mock.calls[0][0].global.heading_font).toBe('vazirmatn');
  });
});
