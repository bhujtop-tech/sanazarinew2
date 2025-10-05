
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Loader2, MapPin, Rss, CheckCircle, Calendar, Users } from 'lucide-react';
import { collection, query, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/lib/firebase/trips';
import { Skeleton } from '@/components/ui/skeleton';


const StatCard = ({ title, value, icon, isLoading }: { title: string, value: number, icon: React.ReactNode, isLoading: boolean }) => {
    if (isLoading) {
        return <Skeleton className="h-28 w-full" />;
    }
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
            </CardContent>
        </Card>
    )
};


export default function AdminAppDashboardPage() {
  const [isLoading, setIsLoading] = React.useState(true);
  const [stats, setStats] = React.useState({
    totalPosts: 0,
    liveTrips: 0,
    completedTrips: 0,
    upcomingTrips: 0,
    totalNotifications: 0,
  });

  React.useEffect(() => {
    const collections = {
        trips: query(collection(db, 'trips')),
        notifications: query(collection(db, 'notifications')),
        posts: query(collection(db, 'posts')),
    };

    let loadingStates: Record<string, boolean> = { trips: true, notifications: true, posts: true };
    const unsubscribers: (() => void)[] = [];

    const checkLoading = () => {
        if (Object.values(loadingStates).every(s => !s)) {
            setIsLoading(false);
        }
    };
    
    unsubscribers.push(onSnapshot(collections.trips, (snapshot) => {
        const tripsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'trip' } as Trip));
        
        setStats(prev => ({
            ...prev,
            liveTrips: tripsData.filter(t => t.status === 'live').length,
            completedTrips: tripsData.filter(t => t.status === 'completed').length,
            upcomingTrips: tripsData.filter(t => t.status === 'upcoming').length,
        }));
        
        loadingStates.trips = false;
        checkLoading();
    }));

    unsubscribers.push(onSnapshot(collections.notifications, (snapshot) => {
        setStats(prev => ({ ...prev, totalNotifications: snapshot.size }));
        loadingStates.notifications = false;
        checkLoading();
    }));
    
    unsubscribers.push(onSnapshot(collections.posts, (snapshot) => {
        setStats(prev => ({ ...prev, totalPosts: snapshot.size }));
        loadingStates.posts = false;
        checkLoading();
    }));

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };

  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6 space-y-6">
        <h1 className="text-2xl font-bold">App Dashboard</h1>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
            <StatCard 
                title="Total Posts"
                value={stats.totalPosts}
                icon={<Rss className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Live Trips"
                value={stats.liveTrips}
                icon={<MapPin className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Completed Trips"
                value={stats.completedTrips}
                icon={<CheckCircle className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Upcoming Trips"
                value={stats.upcomingTrips}
                icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Notifications"
                value={stats.totalNotifications}
                icon={<Bell className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
            />
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
