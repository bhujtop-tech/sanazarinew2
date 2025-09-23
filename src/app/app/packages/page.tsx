
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import TourPackages from '@/components/tour-packages';

export default function PackagesPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1">
        <TourPackages />
      </main>
      <AppBottomNavigation />
    </div>
  );
}
