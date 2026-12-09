import type { Metadata } from 'next';
import { CreatorPortfolioClient } from '@/components/portfolio/CreatorPortfolioClient';

export const metadata: Metadata = {
  title: 'AbarEnergy',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function HiddenCreatorPortfolioPage() {
  return <CreatorPortfolioClient />;
}
