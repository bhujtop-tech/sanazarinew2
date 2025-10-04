
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Construction } from 'lucide-react';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';

export default function AdminPackagesPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto bg-blue-100 dark:bg-blue-900/30 p-4 rounded-full w-fit mb-4">
                <Construction className="w-12 h-12 text-blue-500" />
            </div>
            <CardTitle className="text-2xl font-bold">Coming Soon!</CardTitle>
            <CardDescription>This section for Package Management is currently under construction. Please check back later.</CardDescription>
          </CardHeader>
        </Card>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
