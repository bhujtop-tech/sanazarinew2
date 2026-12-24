import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Delete your data',
  description: 'Ask Sanzari Tourism to delete your app data.',
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
