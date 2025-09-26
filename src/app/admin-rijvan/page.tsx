
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, Loader2, MapPin } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/lib/firebase/trips';
import { AppNotification } from '@/lib/firebase/notifications';
import { formatDistanceToNow } from 'date-fns';

type ActivityItem = (Trip & { type: 'trip' }) | (AppNotification & { type: 'notification' });

const ActivityCard = ({ item }: { item: ActivityItem }) => {
  const isTrip = item.type === 'trip';
  const Icon = isTrip ? MapPin : Bell;
  const title = isTrip ? `Trip: ${item.title}` : `Notification: ${item.title}`;
  const description = isTrip ? `Status changed to ${item.status}` : item.description;
  const timestamp = item.timestamp instanceof Timestamp ? item.timestamp.toDate() : item.timestamp;

  return (
    <Card>
      <CardContent className="p-4 flex items-start gap-4">
        <div className={`mt-1 p-2 rounded-full ${isTrip ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'bg-primary/10 text-primary'}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="font-bold">{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="text-xs text-muted-foreground mt-2">
            {timestamp ? formatDistanceToNow(timestamp, { addSuffix: true }) : 'Just now'}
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
    setIsLoading(true);

    const tripsQuery = query(collection(db, 'trips'), orderBy('startDate', 'desc'));
    const notificationsQuery = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));

    const unsubscribeTrips = onSnapshot(tripsQuery, (querySnapshot) => {
      const tripsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        type: 'trip'
      } as (Trip & { type: 'trip' })));
      
      setActivities(prevActivities => {
        const otherActivities = prevActivities.filter(a => a.type !== 'trip');
        const combined = [...tripsData, ...otherActivities];
        // Sort by timestamp or a fallback date for trips
        combined.sort((a, b) => {
            const dateA = a.type === 'trip' ? new Date(a.startDate || 0) : a.timestamp;
            const dateB = b.type === 'trip' ? new Date(b.startDate || 0) : b.timestamp;
            return dateB.getTime() - dateA.getTime();
        });
        return combined;
      });
      setIsLoading(false);
    });

    const unsubscribeNotifications = onSnapshot(notificationsQuery, (querySnapshot) => {
      const notificationsData = querySnapshot.docs.map(doc => {
         const data = doc.data();
         return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp?.toDate(),
            type: 'notification',
         } as (AppNotification & { type: 'notification' });
      });

       setActivities(prevActivities => {
        const otherActivities = prevActivities.filter(a => a.type !== 'notification');
        const combined = [...notificationsData, ...otherActivities];
         combined.sort((a, b) => {
            const dateA = a.timestamp;
            const dateB = b.timestamp;
            return (dateB?.getTime() || 0) - (dateA?.getTime() || 0);
        });
        return combined;
      });
      setIsLoading(false);
    });

    return () => {
      unsubscribeTrips();
      unsubscribeNotifications();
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
