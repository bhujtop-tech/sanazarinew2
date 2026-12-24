import type { Metadata } from 'next';
import JsonLd from '@/components/seo/json-ld';
import { breadcrumbLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Tour Packages from Bhuj',
  description: 'All Sanzari Tourism tour packages from Bhuj, Kutch: Kashmir group tour, private Kashmir packages and more, with prices and day by day plans.',
  alternates: { canonical: '/app/packages/' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Tour Packages', path: '/app/packages/' }])} />
      {children}
    </>
  );
}
