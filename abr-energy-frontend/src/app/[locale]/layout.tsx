import { Providers } from "@/providers";
import { LocaleProvider } from "@/i18n";
import type { Locale } from "@/i18n";
import { fetchSiteConfig } from "@/lib/site-metadata";
import { TypographyRuntime } from "@/components/shared/TypographyRuntime";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale?: string }>;
}) {
  const { locale = 'fa' } = await params;
  const siteConfig = await fetchSiteConfig(locale);

  return (
    <Providers>
      <LocaleProvider locale={locale as Locale}>
        <TypographyRuntime
          locale={locale as Locale}
          initialTypography={siteConfig?.typography_settings}
        >
          {children}
        </TypographyRuntime>
      </LocaleProvider>
    </Providers>
  );
}
