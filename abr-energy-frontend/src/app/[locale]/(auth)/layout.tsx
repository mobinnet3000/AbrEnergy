import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandLogo } from '@/components/layout/brand-logo';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-testid="auth-shell" className="min-h-screen flex flex-col bg-background text-foreground tech-grid-bg">
      <header className="border-b border-[#086634]/12 bg-card/90 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between">
          <BrandLogo priority />
          <Link
            href="/"
            aria-label="Home"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-sm font-medium text-muted-foreground hover:bg-[#EAF4EE] hover:text-[#064B2B] transition-colors rtl:rotate-180"
          >
            ←
          </Link>
        </div>
      </header>
      <main className="flex-1 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-5xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
