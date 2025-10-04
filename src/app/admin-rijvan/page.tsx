
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Loader2, MapPin, Rss, CheckCircle, Calendar, Users } from 'lucide-react';
import { collection, query, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/lib/firebase/trips';
import { AppNotification } from '@/lib/firebase/notifications';
import { Post } from '@/lib/firebase/posts';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

type ActivityItem = (Trip & { type: 'trip' }) | (AppNotification & { type: 'notification' }) | (Post & { type: 'post' });

const ActivityCard = ({ item }: { item: ActivityItem }) => {
  let Icon, title, description, timestamp, iconClass;

  switch (item.type) {
    case 'trip':
      Icon = MapPin;
      title = `Trip: ${item.title}`;
      description = `Status changed to ${item.status}`;
      timestamp = item.startDate ? new Date(item.startDate) : new Date();
      iconClass = 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
      break;
    case 'notification':
      Icon = Bell;
      title = `Notification: ${item.title}`;
      description = item.description;
      timestamp = item.timestamp;
      iconClass = 'bg-primary/10 text-primary';
      break;
    case 'post':
        Icon = Rss;
        title = `Post: ${item.caption.substring(0, 30)}...`;
        description = "New post was added to the feed";
        timestamp = item.timestamp;
        iconClass = 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400';
        break;
  }
  
  const finalTimestamp = timestamp instanceof Timestamp ? timestamp.toDate() : timestamp;
  const isValidDate = finalTimestamp instanceof Date && !isNaN(finalTimestamp.getTime());

  return (
    <Card>
      <CardContent className="p-3 flex items-start gap-3">
        <div className={`mt-1 p-2 rounded-lg ${iconClass}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="font-bold text-sm">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {isValidDate ? formatDistanceToNow(finalTimestamp, { addSuffix: true }) : 'Just now'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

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
  const [activities, setActivities] = React.useState<ActivityItem[]>([]);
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

    const unsubscribers: (() => void)[] = [];
    let activityData: Record<string, any[]> = { trips: [], notifications: [], posts: [] };
    let loadingStates: Record<string, boolean> = { trips: true, notifications: true, posts: true };

    const updateActivitiesAndStats = () => {
        const allActivities = [
            ...activityData.trips,
            ...activityData.notifications,
            ...activityData.posts,
        ];
        
        allActivities.sort((a, b) => {
             const getDate = (item: any): Date => {
                if (item.type === 'trip') {
                    // Trips don't have a standard timestamp, use start date for sorting
                    return item.startDate ? new Date(item.startDate) : new Date(0);
                }
                // For posts and notifications, convert Firebase Timestamp to JS Date if needed
                const ts = item.timestamp;
                if (ts instanceof Timestamp) {
                    return ts.toDate();
                }
                if (ts instanceof Date) {
                    return ts;
                }
                return new Date(0); // Fallback for invalid/missing timestamps
             };

            const dateA = getDate(a);
            const dateB = getDate(b);
            
            return dateB.getTime() - dateA.getTime();
        });

        setActivities(allActivities);
        
        if(Object.values(loadingStates).every(s => !s)) {
            setIsLoading(false);
        }
    };
    
    unsubscribers.push(onSnapshot(collections.trips, (snapshot) => {
        const tripsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'trip' } as ActivityItem));
        activityData.trips = tripsData;
        
        setStats(prev => ({
            ...prev,
            liveTrips: tripsData.filter(t => t.status === 'live').length,
            completedTrips: tripsData.filter(t => t.status === 'completed').length,
            upcomingTrips: tripsData.filter(t => t.status === 'upcoming').length,
        }));
        
        loadingStates.trips = false;
        updateActivitiesAndStats();
    }));

    unsubscribers.push(onSnapshot(collections.notifications, (snapshot) => {
        const notificationsData = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                ...data,
                id: doc.id,
                type: 'notification',
                timestamp: data.timestamp // Keep as Timestamp for now
            } as ActivityItem;
        });
        activityData.notifications = notificationsData;

        setStats(prev => ({ ...prev, totalNotifications: notificationsData.length }));

        loadingStates.notifications = false;
        updateActivitiesAndStats();
    }));
    
    unsubscribers.push(onSnapshot(collections.posts, (snapshot) => {
        const postsData = snapshot.docs.map(doc => {
             const data = doc.data();
             return {
                ...data,
                id: doc.id,
                type: 'post',
                timestamp: data.timestamp // Keep as Timestamp for now
             } as ActivityItem;
        });
        activityData.posts = postsData;

        setStats(prev => ({ ...prev, totalPosts: postsData.length }));
        
        loadingStates.posts = false;
        updateActivitiesAndStats();
    }));

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };

  }, []);
  
  const renderActivityList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (activities.length > 0) {
      // Show only latest 20 activities
      return activities.slice(0, 20).map(item => <ActivityCard key={`${item.type}-${item.id}`} item={item} />);
    }
    return <p className="text-muted-foreground text-center py-8">No recent activity found.</p>
  };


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

         <Card className="w-full shadow-lg rounded-2xl">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {renderActivityList()}
          </CardContent>
        </Card>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
