
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Loader2, MapPin, Rss, CheckCircle, Calendar, Users, Package, ShoppingBag, Building, Car, IndianRupee } from 'lucide-react';
import { collection, query, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/lib/firebase/trips';
import { Skeleton } from '@/components/ui/skeleton';
import { PaymentAccount } from '@/lib/firebase/payments';


const StatCard = ({ title, value, icon, isLoading, isCurrency = false }: { title: string, value: number, icon: React.ReactNode, isLoading: boolean, isCurrency?: boolean }) => {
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
                <div className="text-xl font-bold">
                    {isCurrency ? `₹${value.toLocaleString('en-IN')}` : value}
                </div>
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
    totalPackages: 0,
    totalShopProducts: 0,
    totalHotels: 0,
    totalCabs: 0,
    totalBalance: 0,
  });

  React.useEffect(() => {
    const collections = {
        trips: query(collection(db, 'trips')),
        notifications: query(collection(db, 'notifications')),
        posts: query(collection(db, 'posts')),
        packages: query(collection(db, 'packages')),
        shopProducts: query(collection(db, 'shopProducts')),
        hotels: query(collection(db, 'hotels')),
        cabs: query(collection(db, 'cabs')),
        paymentAccounts: query(collection(db, 'paymentAccounts')),
    };

    let loadingStates: Record<string, boolean> = { 
        trips: true, 
        notifications: true, 
        posts: true,
        packages: true,
        shopProducts: true,
        hotels: true,
        cabs: true,
        paymentAccounts: true,
    };
    const unsubscribers: (() => void)[] = [];

    const checkLoading = () => {
        if (Object.values(loadingStates).every(s => !s)) {
            setIsLoading(false);
        }
    };
    
    unsubscribers.push(onSnapshot(collections.trips, (snapshot) => {
        const tripsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'trip' } as unknown as Trip));
        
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

    unsubscribers.push(onSnapshot(collections.packages, (snapshot) => {
        setStats(prev => ({ ...prev, totalPackages: snapshot.size }));
        loadingStates.packages = false;
        checkLoading();
    }));

    unsubscribers.push(onSnapshot(collections.shopProducts, (snapshot) => {
        setStats(prev => ({ ...prev, totalShopProducts: snapshot.size }));
        loadingStates.shopProducts = false;
        checkLoading();
    }));
    
    unsubscribers.push(onSnapshot(collections.hotels, (snapshot) => {
        setStats(prev => ({ ...prev, totalHotels: snapshot.size }));
        loadingStates.hotels = false;
        checkLoading();
    }));
    
    unsubscribers.push(onSnapshot(collections.cabs, (snapshot) => {
        setStats(prev => ({ ...prev, totalCabs: snapshot.size }));
        loadingStates.cabs = false;
        checkLoading();
    }));

    unsubscribers.push(onSnapshot(collections.paymentAccounts, (snapshot) => {
        const accounts = snapshot.docs.map(doc => doc.data() as PaymentAccount);
        const total = accounts.reduce((acc, account) => acc + account.currentBalance, 0);
        setStats(prev => ({ ...prev, totalBalance: total }));
        loadingStates.paymentAccounts = false;
        checkLoading();
    }));


    return () => {
      unsubscribers.forEach(unsub => unsub());
    };

  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h1 className="text-3xl font-black tracking-tight">App Dashboard</h1>
                <p className="text-muted-foreground font-medium">Overview of your tourism operations.</p>
            </div>
             <div className="text-xs font-bold text-muted-foreground bg-background/50 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white/20 shadow-sm">
                Last updated: {new Date().toLocaleTimeString()}
             </div>
        </div>

        <div className="grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            <StatCard 
                title="Total Posts"
                value={stats.totalPosts}
                icon={<Rss className="h-4 w-4 text-primary" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Live Trips"
                value={stats.liveTrips}
                icon={<MapPin className="h-4 w-4 text-green-500" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Completed Trips"
                value={stats.completedTrips}
                icon={<CheckCircle className="h-4 w-4 text-blue-500" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Upcoming Trips"
                value={stats.upcomingTrips}
                icon={<Calendar className="h-4 w-4 text-orange-500" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Notifications"
                value={stats.totalNotifications}
                icon={<Bell className="h-4 w-4 text-purple-500" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Total Packages"
                value={stats.totalPackages}
                icon={<Package className="h-4 w-4 text-cyan-500" />}
                isLoading={isLoading}
            />
             <StatCard 
                title="Shop Products"
                value={stats.totalShopProducts}
                icon={<ShoppingBag className="h-4 w-4 text-pink-500" />}
                isLoading={isLoading}
            />
             <StatCard 
                title="Hotels"
                value={stats.totalHotels}
                icon={<Building className="h-4 w-4 text-amber-500" />}
                isLoading={isLoading}
            />
             <StatCard 
                title="Cabs"
                value={stats.totalCabs}
                icon={<Car className="h-4 w-4 text-slate-500" />}
                isLoading={isLoading}
            />
            <StatCard 
                title="Available Balance"
                value={stats.totalBalance}
                icon={<IndianRupee className="h-4 w-4 text-emerald-500" />}
                isLoading={isLoading}
                isCurrency
            />
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
