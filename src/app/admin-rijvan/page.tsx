
'use client';

import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, Rss, Map, Package, ArrowRight } from 'lucide-react';
import { logAnalyticsEvent } from '@/lib/analytics';

const adminActions = [
  {
    title: 'Manage Notifications',
    description: 'Send alerts and updates to all users.',
    icon: <Bell className="w-6 h-6 text-primary" />,
    eventName: 'admin_manage_notifications',
  },
  {
    title: 'Manage Live Trips',
    description: 'Update status of ongoing trips.',
    icon: <Map className="w-6 h-6 text-primary" />,
    eventName: 'admin_manage_live_trips',
  },
  {
    title: 'Manage Updates Feed',
    description: 'Post new content to the Updates tab.',
    icon: <Rss className="w-6 h-6 text-primary" />,
    eventName: 'admin_manage_updates_feed',
  },
    {
    title: 'Manage Tour Packages',
    description: 'Add, edit, or remove tour packages.',
    icon: <Package className="w-6 h-6 text-primary" />,
    eventName: 'admin_manage_tour_packages',
  },
];

export default function AdminRijvanPage() {

  const handleManageClick = (eventName: string) => {
    logAnalyticsEvent(eventName);
    // TODO: Navigate to the specific management page
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">Welcome, Admin!</h1>
            <p className="text-muted-foreground">Manage your app content from here.</p>
        </div>
        
        <div className="grid gap-4">
            {adminActions.map((action) => (
                <Card key={action.title} className="shadow-md rounded-2xl">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <div className="flex items-center gap-4">
                            {action.icon}
                            <CardTitle className="text-base font-bold">{action.title}</CardTitle>
                        </div>
                         <Button variant="ghost" size="icon" onClick={() => handleManageClick(action.eventName)}>
                            <ArrowRight className="h-5 w-5" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <CardDescription>{action.description}</CardDescription>
                    </CardContent>
                </Card>
            ))}
        </div>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
