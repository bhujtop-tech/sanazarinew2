
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Construction } from 'lucide-react';

export default function AdminHotelsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto bg-orange-100 dark:bg-orange-900/30 p-4 rounded-full w-fit mb-4">
                <Construction className="w-12 h-12 text-orange-500" />
            </div>
            <CardTitle className="text-2xl font-bold">Coming Soon!</CardTitle>
            <CardDescription>This section for Hotel Management is currently under construction. Please check back later.</CardDescription>
          </CardHeader>
        </Card>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
