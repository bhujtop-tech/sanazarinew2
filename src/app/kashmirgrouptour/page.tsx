import type { Metadata } from 'next';
import KashmirGroupTourLanding from '@/components/kashmir-group-tour/landing';

export const metadata: Metadata = {
  title: 'Kashmir Group Tour 2026 from Bhuj, ₹13,999 | Sanzari Tourism',
  description:
    'Kashmir Winter Tour 2026 from Bhuj: 9 days, 15 places, Dal Lake houseboat, breakfast and dinner, private car in Kashmir. From ₹13,999 per person. Departures Oct to Dec 2026.',
  openGraph: {
    title: 'Kashmir Group Tour 2026 from Bhuj | Sanzari Tourism',
    description: '9 days, 15 places, from ₹13,999 per person. Departures 24 Oct to 26 Dec 2026.',
    images: ['/videos/kashmir-winter-2026-poster.jpg'],
    url: 'https://www.sanzaritourism.com/kashmirgrouptour',
  },
};

export default function KashmirGroupTourPage() {
  return <KashmirGroupTourLanding />;
}
