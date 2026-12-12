import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ScrollProgress } from "@/components/home/ScrollProgress";
import { PageTransition } from "@/components/shared/page-transition";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-testid="public-shell" className="flex min-h-screen flex-col">
      <ScrollProgress />
      <Header />
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
    </div>
  );
}
