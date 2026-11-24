import { describe, it, expect } from 'vitest';
import { navigationConfig, adminNavSections } from '@/config/navigation';

function allNavEntries() {
  return navigationConfig.flatMap((item) => [item, ...(item.children ?? [])]);
}

describe('Phase 12.20 / 12.39 — Navigation Information Architecture', () => {
  it('strictly separates Gallery and Downloads inside Resources navigation', () => {
    const entries = allNavEntries();
    const galleryItem = entries.find((i) => i.href === '/gallery');
    const downloadsItem = entries.find((i) => i.href === '/downloads');

    expect(galleryItem).toBeDefined();
    expect(galleryItem?.labelKey).toBe('nav.gallery');
    expect(galleryItem?.href).toBe('/gallery');

    expect(downloadsItem).toBeDefined();
    expect(downloadsItem?.labelKey).toBe('nav.downloads');
    expect(downloadsItem?.href).toBe('/downloads');

    // Downloads and Gallery must have different routes and labels
    expect(galleryItem?.href).not.toBe(downloadsItem?.href);
    expect(galleryItem?.labelKey).not.toBe(downloadsItem?.labelKey);
  });

  it('keeps top-level navigation focused (6 items) with Resources grouping', () => {
    expect(navigationConfig).toHaveLength(6);
    const resources = navigationConfig.find((i) => i.labelKey === 'nav.resources');
    expect(resources?.children?.map((c) => c.href)).toEqual([
      '/articles',
      '/gallery',
      '/downloads',
      '/about',
    ]);
  });

  it('includes public content routes in navigation', () => {
    const hrefs = allNavEntries().map((i) => i.href);
    expect(hrefs).toContain('/services');
    expect(hrefs).toContain('/projects');
    expect(hrefs).toContain('/articles');
    expect(hrefs).toContain('/gallery');
    expect(hrefs).toContain('/downloads');
    expect(hrefs).toContain('/about');
    expect(hrefs).toContain('/contact');
  });

  it('keeps admin gallery and media management routes active', () => {
    const adminHrefs = adminNavSections.flatMap((s) => s.items).map((i) => i.href);
    expect(adminHrefs).toContain('/admin/gallery');
    expect(adminHrefs).toContain('/admin/media');
  });
});