import type { Metadata } from 'next';
import MyTrip from '@/components/my-trip/my-trip';

export const metadata: Metadata = {
  title: 'My Trip | Sanzari Tourism',
  description: 'Apna booking wala mobile number daalo: boarding pass, hotels, day by day plan, train ticket PDF aur packing list.',
  robots: { index: false },
};

export default function MyTripPage() {
  return <MyTrip />;
}
