'use client';

import React from 'react';
import Link from 'next/link';
import { locales, type Locale } from './config';
import { useLocale } from './locale-context';

const EXTERNAL_OR_SPECIAL_RE = /^(?:[a-zA-Z][a-zA-Z\d+\-.]*:|\/\/|#)/;
const NON_LOCALIZED_PREFIXES = ['/_next', '/api', '/media', '/static', '/fonts', '/images', '/locales'];
const STATIC_EXTENSION_RE = /\.[a-zA-Z0-9]{2,8}(?:[?#].*)?$/;

/**
 * Prefix a relative app path with `/${locale}` safely:
 * - Preserves external URLs (`https://`, `mailto:`, `tel:`, `//`), hash-only (`#...`)
 * - Preserves API routes (`/api/...`), Next internals (`/_next/...`), media/static/fonts/assets
 * - Never double-prefixes an already-localized path (`/fa/...`, `/en`, `/ar/...`)
 * - Preserves query strings (`?foo=bar`) and hash fragments (`#section`)
 */
export function localizeHref(href: string, locale: Locale): string {
  if (!href) return `/${locale}`;
  const trimmed = href.trim();
  if (!trimmed) return `/${locale}`;

  if (EXTERNAL_OR_SPECIAL_RE.test(trimmed)) {
    return trimmed;
  }

  // Separate path from ?query and #hash
  const match = trimmed.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  const rawPath = match?.[1] ?? trimmed;
  const query = match?.[2] ?? '';
  const hash = match?.[3] ?? '';

  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

  // Skip API, Next internals, media, static assets
  if (
    NON_LOCALIZED_PREFIXES.some(
      (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
    ) ||
    STATIC_EXTENSION_RE.test(normalizedPath)
  ) {
    return `${normalizedPath}${query}${hash}`;
  }

  // Already localized? Collapse repeated leading locale segments (e.g. /fa/fa/... -> /fa/...)
  const segments = normalizedPath.split('/').filter(Boolean);
  if (segments.length > 0 && locales.includes(segments[0] as Locale)) {
    const primaryLocale = segments[0];
    let idx = 1;
    while (idx < segments.length && locales.includes(segments[idx] as Locale)) {
      idx += 1;
    }
    const rest = segments.slice(idx);
    const dedupedPath = rest.length > 0 ? `/${primaryLocale}/${rest.join('/')}` : `/${primaryLocale}`;
    return `${dedupedPath}${query}${hash}`;
  }

  const targetPath = normalizedPath === '/' ? `/${locale}` : `/${locale}${normalizedPath}`;
  return `${targetPath}${query}${hash}`;
}

export interface LocalizedLinkProps
  extends Omit<React.ComponentProps<typeof Link>, 'href'> {
  href: string;
  locale?: Locale;
  children: React.ReactNode;
  'data-home-nav-link'?: string;
}

export function LocalizedLink({
  href,
  locale: overrideLocale,
  children,
  ...rest
}: LocalizedLinkProps) {
  const { locale: activeLocale } = useLocale();
  const targetLocale = overrideLocale ?? activeLocale;
  const resolvedHref = localizeHref(href, targetLocale);

  if (EXTERNAL_OR_SPECIAL_RE.test(resolvedHref)) {
    return (
      <a href={resolvedHref} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link href={resolvedHref} {...rest}>
      {children}
    </Link>
  );
}
