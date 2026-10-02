
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function PricingRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin-rijvan/settings/pricing-v2');
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center bg-white flex-col gap-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="font-bold text-neutral-400">Loading New Pricing Folder System...</p>
    </div>
  );
}
