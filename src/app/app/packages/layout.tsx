import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tour Packages from Bhuj',
  description: 'All Sanzari Tourism tour packages from Bhuj, Kutch: Kashmir group tour, private Kashmir packages and more, with prices and day by day plans.',
  alternates: { canonical: '/app/packages/' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
