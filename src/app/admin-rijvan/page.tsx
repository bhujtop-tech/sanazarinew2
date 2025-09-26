
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Loader2, MapPin, Rss } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/lib/firebase/trips';
import { AppNotification } from '@/lib/firebase/notifications';
import { Post } from '@/lib/firebase/posts';
import { formatDistanceToNow } from 'date-fns';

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
      timestamp = item.timestamp instanceof Timestamp ? item.timestamp.toDate() : item.timestamp;
      iconClass = 'bg-primary/10 text-primary';
      break;
    case 'post':
        Icon = Rss;
        title = `Post: ${item.caption.substring(0, 30)}...`;
        description = "New post was added to the feed";
        timestamp = item.timestamp instanceof Timestamp ? item.timestamp.toDate() : item.timestamp;
        iconClass = 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400';
        break;
  }
  
  const finalTimestamp = timestamp instanceof Timestamp ? timestamp.toDate() : timestamp;

  return (
    <Card>
      <CardContent className="p-4 flex items-start gap-4">
        <div className={`mt-1 p-2 rounded-full ${iconClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="font-bold">{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="text-xs text-muted-foreground mt-2">
            {finalTimestamp ? formatDistanceToNow(finalTimestamp, { addSuffix: true }) : 'Just now'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};


export default function AdminRijvanPage() {
  const [activities, setActivities] = React.useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    
    const collections = {
        trips: query(collection(db, 'trips'), orderBy('startDate', 'desc')),
        notifications: query(collection(db, 'notifications'), orderBy('timestamp', 'desc')),
        posts: query(collection(db, 'posts'), orderBy('timestamp', 'desc')),
    };

    const unsubscribers: (() => void)[] = [];
    let activityData: Record<string, any[]> = { trips: [], notifications: [], posts: [] };
    let loadingStates: Record<string, boolean> = { trips: true, notifications: true, posts: true };

    const updateActivities = () => {
        const allActivities = [
            ...activityData.trips,
            ...activityData.notifications,
            ...activityData.posts,
        ];
        
        allActivities.sort((a, b) => {
            const getDate = (item: ActivityItem) => {
                if (item.type === 'trip') return item.startDate ? new Date(item.startDate) : new Date(0);
                const ts = item.timestamp;
                return ts instanceof Timestamp ? ts.toDate() : ts || new Date(0);
            };
            return getDate(b).getTime() - getDate(a).getTime();
        });

        setActivities(allActivities);
        
        if(Object.values(loadingStates).every(s => !s)) {
            setIsLoading(false);
        }
    };
    
    unsubscribers.push(onSnapshot(collections.trips, (snapshot) => {
        activityData.trips = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'trip' } as ActivityItem));
        loadingStates.trips = false;
        updateActivities();
    }));

    unsubscribers.push(onSnapshot(collections.notifications, (snapshot) => {
        activityData.notifications = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'notification' } as ActivityItem));
        loadingStates.notifications = false;
        updateActivities();
    }));
    
    unsubscribers.push(onSnapshot(collections.posts, (snapshot) => {
        activityData.posts = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, type: 'post' } as ActivityItem));
        loadingStates.posts = false;
        updateActivities();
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
      <main className="flex-1 p-4 md:p-6">
         <Card className="w-full shadow-lg rounded-2xl">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {renderActivityList()}
          </CardContent>
        </Card>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
