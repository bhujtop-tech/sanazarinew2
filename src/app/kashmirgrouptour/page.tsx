import type { Metadata } from 'next';
import KashmirGroupTourLanding from '@/components/kashmir-group-tour/landing';
import JsonLd from '@/components/seo/json-ld';
import { kashmirTourLd } from '@/lib/seo-kashmir';

export const metadata: Metadata = {
  title: { absolute: 'Kashmir Group Tour from Bhuj 2026-27, 9 Days ₹14,000 | Sanzari Tourism' },
  description:
    'Kashmir group tour from Bhuj, Kutch: 9 days, 15 places, Gulmarg, Sonamarg, Pahalgam, Dal Lake. 2 star hotels, breakfast and dinner, private car. ₹14,000 (sleeper) or ₹16,000 (3AC). Dates Dec 2026 to Jan 2027.',
  alternates: { canonical: '/kashmirgrouptour/' },
  openGraph: {
    title: 'Kashmir Group Tour from Bhuj, 9 days from ₹14,000',
    description: '9 days, 15 places, hotels, breakfast, dinner and private car in Kashmir. Group departures till 28 Jan 2027.',
    images: [{ url: '/images/hero/kashmir-winter.jpg', width: 1280, height: 853, alt: 'Kashmir in winter' }],
    url: '/kashmirgrouptour/',
  },
};

export default function KashmirGroupTourPage() {
  return (
    <>
      <JsonLd data={kashmirTourLd()} />
      <KashmirGroupTourLanding />
    </>
  );
}
