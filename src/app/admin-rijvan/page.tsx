
'use client';

import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Smile } from 'lucide-react';

export default function AdminRijvanPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6 flex items-center justify-center">
        <Card className="shadow-lg rounded-2xl w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Smile className="w-16 h-16 mx-auto text-primary animate-pulse" />
            <h1 className="text-2xl font-bold tracking-tight mt-4">Welcome, Admin!</h1>
            <p className="text-muted-foreground mt-2">
              Please use the navigation bar below to manage your app content.
            </p>
          </CardContent>
        </Card>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
