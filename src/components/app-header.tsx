
'use client';

import * as React from 'react';
import { Bell, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet';
import { Separator } from './ui/separator';
import { logAnalyticsEvent } from '@/lib/analytics';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AppNotification } from '@/lib/firebase/notifications';
import { formatDistanceToNow } from 'date-fns';

export default function AppHeader() {
  const [notifications, setNotifications] = React.useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    setIsLoading(true);
    const notificationsCollection = collection(db, 'notifications');
    const q = query(notificationsCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allNotifications = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          // Convert Firestore Timestamp to JS Date
          timestamp: data.timestamp?.toDate(), 
        } as AppNotification;
      });
      setNotifications(allNotifications);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching notifications in real-time: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <div className="flex items-center gap-3">
          <Image
            src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
            alt="Sanzari Logo"
            width={98}
            height={22}
          />
        </div>

        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" onClick={() => logAnalyticsEvent('open_notifications')}>
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                    {notifications.length}
                  </span>
                )}
                <span className="sr-only">Notifications</span>
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Notifications</SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                {isLoading ? (
                   <div className="flex justify-center items-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin" />
                   </div>
                ) : notifications.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {notifications.map((notification, index) => (
                      <div key={notification.id}>
                        <div className="flex items-start gap-3">
                          <div className="mt-1 flex h-2 w-2 translate-y-1 rounded-full bg-sky-500" />
                          <div className="grid gap-1">
                            <p className="font-semibold">{notification.title}</p>
                            <p className="text-sm text-muted-foreground">{notification.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {notification.timestamp ? formatDistanceToNow(notification.timestamp, { addSuffix: true }) : 'Just now'}
                            </p>
                          </div>
                        </div>
                        {index < notifications.length - 1 && <Separator className="my-4" />}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No new notifications.</p>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
