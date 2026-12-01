import type { Metadata } from 'next';
import TripDemo from '@/components/trip-demo/trip-demo';

// Demo of the page a customer gets after booking a package. Sample data only.
export const metadata: Metadata = {
  title: 'My Trip (demo) | Sanzari Tourism',
  description: 'Demo of the booked trip page: day by day plan, train tickets and travellers.',
  robots: { index: false, follow: false },
};

export default function TripDemoPage() {
  return <TripDemo />;
}
