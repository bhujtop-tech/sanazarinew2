import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Sanzari Tourism, Bhuj collects, uses and protects your data on our website and app.',
  alternates: { canonical: '/privacy-policy/' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
