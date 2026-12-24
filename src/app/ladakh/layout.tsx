import type { Metadata } from 'next';
import JsonLd from '@/components/seo/json-ld';
import { breadcrumbLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Ladakh Private Tour from Gujarat',
  description: 'Ladakh (Leh) private trip planned by Sanzari Tourism, Bhuj, Kutch. Tell us your dates and group size on WhatsApp 63551 35992 and we plan the route, hotels and car.',
  alternates: { canonical: '/ladakh/' },
  openGraph: { url: '/ladakh/', title: 'Ladakh Private Tour | Sanzari Tourism' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Ladakh Private Tour', path: '/ladakh/' }])} />
      {children}
    </>
  );
}
