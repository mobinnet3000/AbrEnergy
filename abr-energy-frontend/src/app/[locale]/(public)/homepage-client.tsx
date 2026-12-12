'use client';
import { Fragment } from 'react';
import {
  HeroSection, AboutSection,
  ServicesSection, ProjectsSection, ArticlesSection,
  CalculatorSection, ContactSection, FeaturedProductsSection,
  ProductRailSection, HomepageAmbientLayer,
} from '@/components/home';
import { useHomepage } from '@/hooks/use-api';
import { homepageSection } from '@/lib/homepage';
import type { HomepagePayload, HomepageSectionKey } from '@/types';

const FALLBACK_ORDER: HomepageSectionKey[] = [
  'hero',
  'categories',
  'featured_products',
  'services',
  'calculator',
  'projects',
  'articles',
  'contact',
];

function sectionKeyOf(s: { key: string }): HomepageSectionKey | null {
  return (FALLBACK_ORDER as string[]).includes(s.key) ? (s.key as HomepageSectionKey) : null;
}

export function HomepageClient({ previewPayload }: { previewPayload?: HomepagePayload | null }) {
  const { data, isLoading } = useHomepage({ enabled: !previewPayload });
  const payload = (previewPayload ?? data) as HomepagePayload | undefined;
  const isCmsPending = !previewPayload && isLoading;

  const orderedKeys: HomepageSectionKey[] = payload?.sections?.length
    ? [...payload.sections]
        .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
        .map((s) => sectionKeyOf(s))
        .filter((k): k is HomepageSectionKey => k !== null)
    : [...FALLBACK_ORDER];

  const keys = (() => {
    const base = (orderedKeys.length > 0 ? orderedKeys : [...FALLBACK_ORDER]).filter(
      (k) => k !== 'hero' && k !== 'categories' && k !== 'featured_products',
    );
    return ['hero', 'featured_products', 'categories', ...base] as HomepageSectionKey[];
  })();

  const renderSection = (key: HomepageSectionKey) => {
    switch (key) {
      case 'hero':
        return (
          <HeroSection
            hero={payload?.hero ?? null}
            featured={payload ? payload.featured_products : undefined}
            visuals={payload ? payload.visuals : undefined}
            categories={payload ? payload.categories : undefined}
            pending={isCmsPending}
          />
        );
      case 'featured_products':
        return (
          <FeaturedProductsSection
            cms={payload ? { items: payload.featured_products, section: homepageSection(payload, key) } : (isCmsPending ? { items: null, pending: true, section: null } : null)}
          />
        );
      case 'categories':
        return (
          <Fragment>
            <ProductRailSection
              cms={payload ? { items: payload.categories, section: homepageSection(payload, key) } : (isCmsPending ? { items: null, pending: true, section: null } : null)}
            />
            <AboutSection />
          </Fragment>
        );
      case 'services':
        return (
          <ServicesSection
            cms={payload ? { items: payload.services, section: homepageSection(payload, key) } : (isCmsPending ? { items: null, pending: true, section: null } : null)}
          />
        );
      case 'calculator':
        return <CalculatorSection cms={payload?.calculator ?? null} />;
      case 'projects':
        return (
          <ProjectsSection
            cms={payload ? { items: payload.projects, section: homepageSection(payload, key) } : (isCmsPending ? { items: null, pending: true, section: null } : null)}
          />
        );
      case 'articles':
        return (
          <ArticlesSection
            cms={payload ? { items: payload.articles, section: homepageSection(payload, key) } : (isCmsPending ? { items: null, pending: true, section: null } : null)}
          />
        );
      case 'contact':
        return <ContactSection cms={payload?.contact ?? null} />;
      default:
        return null;
    }
  };

  return (
    <div
      data-testid="homepage-experience-root"
      className="homepage-experience relative flex flex-col overflow-x-clip bg-background text-foreground"
    >
      <HomepageAmbientLayer />
      <div className="relative z-[2] flex flex-col">
        {keys.map((key) => (
          <Fragment key={key}>{renderSection(key)}</Fragment>
        ))}
      </div>
    </div>
  );
}
