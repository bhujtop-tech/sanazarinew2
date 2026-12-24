import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Questions about our tours',
  description: 'Answers about Sanzari Tourism tours from Bhuj: booking, payment, children fare, food, hotels and what is extra in Kashmir.',
  alternates: { canonical: '/app/faq/' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
