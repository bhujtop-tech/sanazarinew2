import type { Metadata } from 'next';
import { getStaticPackages } from '@/lib/packages-static';
import HomePage from '@/components/home/home-page';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Page() {
  return <HomePage initialPackages={await getStaticPackages()} />;
}
