import type { Metadata } from 'next';
import MyTrip from '@/components/my-trip/my-trip';

export const metadata: Metadata = {
  title: 'My Trip | Sanzari Tourism',
  description: 'Apna booking wala mobile number daalo: boarding pass, hotels, day by day plan, train ticket PDF aur packing list.',
  robots: { index: false },
  // iPhone "Add to Home Screen": opens full screen from its own icon (needed for notifications there)
  manifest: '/mytrip.webmanifest',
  appleWebApp: { capable: true, title: 'My Trip', statusBarStyle: 'default' },
  other: { 'apple-mobile-web-app-capable': 'yes' },
};

export default function MyTripPage() {
  return <MyTrip />;
}
