import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Sanzari Tourism App', template: '%s | Sanzari Tourism' },
  description: 'Sanzari Tourism app: Kashmir group tour dates, tour packages, My Trip and tour updates.',
  alternates: { canonical: '/app/' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
