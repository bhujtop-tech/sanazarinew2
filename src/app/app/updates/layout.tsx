import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tour updates',
  description: 'Latest updates for travellers on Sanzari Tourism group tours.',
  alternates: { canonical: '/app/updates/' },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
