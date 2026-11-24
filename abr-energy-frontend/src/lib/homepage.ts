import type { Metadata } from 'next';
import type { HomepagePayload, HomepageSection, HomepageSectionKey } from '@/types';
import { apiBaseUrl, resolveMediaUrl, siteUrl } from './media-url';

// ── Homepage CMS helpers (Phase 7) ──────────────────────────────────────
// Client sections consume the public `useHomepage()` payload through these
// helpers; the server `generateMetadata` consumes `fetchHomepage()`.
// Every helper degrades gracefully when the CMS payload is absent so the
// pre-CMS data sources (site settings / locale strings / list endpoints)
// keep working untouched.

export function homepageSection(
  payload: HomepagePayload | undefined | null,
  key: HomepageSectionKey,
): HomepageSection | undefined {
  return payload?.sections?.find((s) => s.key === key);
}

/** CMS-disabled sections must not render. `undefined` = no CMS opinion. */
export function homepageSectionEnabled(
  payload: HomepagePayload | undefined | null,
  key: HomepageSectionKey,
): boolean | undefined {
  const section = homepageSection(payload, key);
  if (!section) return undefined;
  return section.enabled;
}

/** CMS copy wins when non-empty in Persian; for en/ar, localized i18n copy wins over single-language Persian CMS text. */
export function homepageCopy(
  cmsValue: string | undefined | null,
  fallback: string,
  locale: string = 'fa',
): string {
  const v = (cmsValue ?? '').trim();
  if (v === '') return fallback;
  if (locale === 'en' && /[\u0600-\u06FF]/.test(v)) return fallback;
  if (locale === 'ar') return fallback;
  return cmsValue as string;
}

/** Server-side fetch of the public homepage (for `generateMetadata`). */
export async function fetchHomepage(locale = 'fa'): Promise<HomepagePayload | null> {
  try {
    const res = await fetch(`${apiBaseUrl()}/homepage/`, {
      headers: { 'Accept-Language': locale },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as HomepagePayload;
  } catch {
    return null;
  }
}

type RobotsKey = 'index_follow' | 'noindex_follow' | 'index_nofollow' | 'noindex_nofollow';

function mapRobots(robots?: string): { index: boolean; follow: boolean } {
  switch ((robots ?? 'index_follow') as RobotsKey) {
    case 'noindex_follow':
      return { index: false, follow: true };
    case 'index_nofollow':
      return { index: true, follow: false };
    case 'noindex_nofollow':
      return { index: false, follow: false };
    default:
      return { index: true, follow: true };
  }
}

const HOMEPAGE_SEO_FALLBACKS: Record<
  string,
  { title: string; description: string; siteName: string; ogLocale: string }
> = {
  fa: {
    title: 'طلوع آفتاب، از خانه شماست | ابر انرژی',
    description:
      'راهکارهای حرفه‌ای انرژی خورشیدی؛ از طراحی و نصب نیروگاه تا استقلال انرژی خانه و کسب‌وکار شما',
    siteName: 'ابر انرژی',
    ogLocale: 'fa_IR',
  },
  en: {
    title: 'Sunrise Starts at Your Home | AbarEnergy',
    description:
      'Professional solar energy solutions — from engineering and EPC installation to energy independence for your home and business.',
    siteName: 'AbarEnergy',
    ogLocale: 'en_US',
  },
  ar: {
    title: 'شروق الشمس، من منزلك | أبر إنيرجي',
    description:
      'حلول احترافية للطاقة الشمسية؛ من الهندسة والتصميم والتركيب إلى استقلال الطاقة لمنزلك وعملك.',
    siteName: 'أبر إنيرجي',
    ogLocale: 'ar_SA',
  },
};

/** Homepage metadata: CMS SEO wins in Persian, localized SEO fallbacks apply for en/ar. */
export function buildHomepageMetadata(
  homepage: HomepagePayload | null,
  locale: string = 'fa',
): Metadata {
  const base = siteUrl();
  const loc = HOMEPAGE_SEO_FALLBACKS[locale] ? locale : 'fa';
  const fb = HOMEPAGE_SEO_FALLBACKS[loc];
  const seo = homepage?.seo;
  const allowCmsSeo = loc === 'fa';
  const title = allowCmsSeo && seo?.title?.trim() ? seo.title : fb.title;
  const description = allowCmsSeo && seo?.description?.trim() ? seo.description : fb.description;
  const ogTitle = allowCmsSeo && seo?.og_title?.trim() ? seo.og_title : title;
  const ogDescription = allowCmsSeo && seo?.og_description?.trim() ? seo.og_description : description;
  const images = seo?.og_image_url?.trim() ? [resolveMediaUrl(seo.og_image_url)] : undefined;
  const canonical = allowCmsSeo && seo?.canonical_url?.trim() ? seo.canonical_url : `${base}/${loc}`;
  const robots = mapRobots(seo?.robots);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        fa: `${base}/fa`,
        en: `${base}/en`,
        ar: `${base}/ar`,
      },
    },
    robots,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      type: 'website',
      siteName: fb.siteName,
      locale: fb.ogLocale,
      ...(images ? { images } : {}),
    },
  };
}
