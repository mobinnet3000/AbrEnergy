import type { Metadata } from "next";
import "@fontsource-variable/estedad";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-arabic";
import "./globals.css";
import { buildIconsMetadata, fetchSiteConfig, DEFAULT_BRAND_ICONS } from '@/lib/site-metadata';

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
}

// Phase 12.30 — metadata is generated so the brand favicon is guaranteed
// across all routes. When CMS settings define a custom favicon, it is used;
// otherwise the official AbarEnergy brand icons are explicitly advertised.
export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteConfig();
  const icons = buildIconsMetadata(settings);
  return {
    // Phase 5.2: env-driven base so relative OpenGraph image URLs resolve to
    // absolute ones. No production domain is hardcoded (localhost fallback).
    metadataBase: new URL(siteUrl()),
    title: "AbarEnergy | Professional Solar Energy Solutions",
    description: "AbarEnergy provides professional solar energy solutions including design, engineering, EPC services.",
    icons: icons || DEFAULT_BRAND_ICONS,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var m = window.location.pathname.match(/^\/(fa|ar|en)(\/|$)/);
                var locale = m ? m[1] : (localStorage.getItem('locale') || 'fa');
                var dirs = { fa: 'rtl', ar: 'rtl', en: 'ltr' };
                document.documentElement.lang = locale;
                document.documentElement.dir = dirs[locale] || 'rtl';
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
