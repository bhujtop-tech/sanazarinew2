import type { Metadata } from 'next';
import KashmirGroupTourLanding from '@/components/kashmir-group-tour/landing';

export const metadata: Metadata = {
  title: 'Kashmir Group Tour 2026 from Bhuj, ₹14,000 | Sanzari Tourism',
  description:
    'Kashmir Winter Tour 2026 from Bhuj: 10 days, 15 places, 5 nights in 2 star hotels, breakfast and dinner, private car in Kashmir. From ₹14,000 per person. Departures Nov 2026 to Jan 2027.',
  openGraph: {
    title: 'Kashmir Group Tour 2026 from Bhuj | Sanzari Tourism',
    description: '10 days, 15 places, from ₹14,000 per person. Departures 26 Nov 2026 to 28 Jan 2027.',
    images: ['/videos/kashmir-winter-2026-poster.jpg'],
    url: 'https://www.sanzaritourism.com/kashmirgrouptour',
  },
};

export default function KashmirGroupTourPage() {
  return <KashmirGroupTourLanding />;
}
