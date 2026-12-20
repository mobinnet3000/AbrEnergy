'use client';

import { useContext, useEffect, useMemo } from 'react';
import { QueryClientContext, useQuery } from '@tanstack/react-query';
import axiosInstance from '@/api/axios';
import type { Locale } from '@/i18n/config';
import type { SiteSettings, TypographySettings } from '@/types';
import { resolveTypographyCssVars } from '@/lib/typography';

interface TypographyRuntimeProps {
  locale: Locale;
  initialTypography?: TypographySettings | null;
  children: React.ReactNode;
}

function TypographyQueryReader({
  locale,
  initialTypography,
  children,
}: TypographyRuntimeProps) {
  const { data: siteConfig } = useQuery<Partial<SiteSettings>>({
    queryKey: ['site-config'],
    queryFn: async () => {
      const res = await axiosInstance.get('/site-config/');
      return res.data;
    },
    initialData: initialTypography ? { typography_settings: initialTypography } : undefined,
    staleTime: 60_000,
  });

  const cssVars = useMemo(
    () => resolveTypographyCssVars(siteConfig?.typography_settings ?? initialTypography, locale),
    [siteConfig?.typography_settings, initialTypography, locale]
  );

  useEffect(() => {
    const root = document.documentElement;
    for (const [key, val] of Object.entries(cssVars)) {
      root.style.setProperty(key, val);
    }
  }, [cssVars]);

  return (
    <div style={cssVars as React.CSSProperties} className="contents">
      {children}
    </div>
  );
}

export function TypographyRuntime({
  locale,
  initialTypography,
  children,
}: TypographyRuntimeProps) {
  const queryClient = useContext(QueryClientContext);

  const fallbackVars = useMemo(
    () => resolveTypographyCssVars(initialTypography, locale),
    [initialTypography, locale]
  );

  if (queryClient) {
    return (
      <TypographyQueryReader locale={locale} initialTypography={initialTypography}>
        {children}
      </TypographyQueryReader>
    );
  }

  return (
    <div style={fallbackVars as React.CSSProperties} className="contents">
      {children}
    </div>
  );
}
