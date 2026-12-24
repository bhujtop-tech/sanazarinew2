import PackagesPage from './packages-page';
import { getStaticPackages } from '@/lib/packages-static';

export default async function Page() {
  return <PackagesPage initialPackages={await getStaticPackages()} />;
}
