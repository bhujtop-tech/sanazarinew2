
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
import { cn } from '@/lib/utils';
import { ThemeToggle } from './theme-toggle';

export default function AppHeader() {
  const [notifications, setNotifications] = React.useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [readNotifications, setReadNotifications] = React.useState<Set<string>>(new Set());

  // Load read notifications from localStorage on initial render
  React.useEffect(() => {
    try {
      const storedReadIds = localStorage.getItem('readNotificationIds');
      if (storedReadIds) {
        setReadNotifications(new Set(JSON.parse(storedReadIds)));
      }
    } catch (error) {
      console.error('Failed to parse read notifications from localStorage', error);
      // If parsing fails, clear the corrupted data
      localStorage.removeItem('readNotificationIds');
    }
  }, []);

  // Fetch notifications from Firestore in real-time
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

  const handleNotificationClick = (notificationId: string) => {
    const newReadNotifications = new Set(readNotifications);
    if (!newReadNotifications.has(notificationId)) {
        newReadNotifications.add(notificationId);
        setReadNotifications(newReadNotifications);
        try {
            localStorage.setItem('readNotificationIds', JSON.stringify(Array.from(newReadNotifications)));
        } catch (error) {
            console.error('Failed to save read notifications to localStorage', error);
        }
    }
  };
  
  const unreadCount = notifications.filter(n => !readNotifications.has(n.id)).length;

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <div className="flex items-center gap-3">
          <Image
            src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
            alt="Sanzari Logo"
            width={98}
            height={22}
            className="dark:invert"
          />
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" onClick={() => logAnalyticsEvent('open_notifications')}>
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                    {unreadCount}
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
                  <div className="flex flex-col gap-2">
                    {notifications.map((notification) => {
                      const isUnread = !readNotifications.has(notification.id);
                      return (
                        <div 
                          key={notification.id}
                          className="p-3 rounded-lg hover:bg-muted cursor-pointer"
                          onClick={() => handleNotificationClick(notification.id)}
                        >
                            <div className="flex items-start gap-3">
                                <div className={cn("mt-1 flex h-8 w-8 items-center justify-center rounded-full shrink-0", isUnread ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/10 text-muted-foreground')}>
                                    <Bell className="h-4 w-4" />
                                </div>
                                <div className="grid gap-1 flex-1">
                                  <div className="flex items-center justify-between">
                                      <p className={cn("font-semibold", !isUnread && "text-muted-foreground")}>{notification.title}</p>
                                      {isUnread && <div className="h-2 w-2 rounded-full bg-sky-500" />}
                                  </div>
                                  <p className="text-sm text-muted-foreground">{notification.description}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {notification.timestamp ? formatDistanceToNow(notification.timestamp, { addSuffix: true }) : 'Just now'}
                                  </p>
                                </div>
                            </div>
                        </div>
                      )
                    })}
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
