import { Providers } from "@/providers";
import { LocaleProvider } from "@/i18n";
import type { Locale } from "@/i18n";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale?: string }>;
}) {
  const { locale = 'fa' } = await params;

  return (
    <Providers>
      <LocaleProvider locale={locale as Locale}>
        {children}
      </LocaleProvider>
    </Providers>
  );
}
