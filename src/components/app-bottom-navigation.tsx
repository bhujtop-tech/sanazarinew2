
'use client';

import Link from 'next/link';
import {
  Home,
  Package,
  Rss,
  ShoppingBag,
  HelpCircle,
  Construction,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';
import React from 'react';
import { collection, query, onSnapshot, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface NavItem {
  label: string;
  icon: React.ComponentType<any>;
  href: string;
  eventName: string;
  isWip?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Home', icon: Home, href: '/app', eventName: 'app_nav_home' },
  { label: 'Updates', icon: Rss, href: '/app/updates', eventName: 'app_nav_updates' },
  { label: 'Packages', icon: Package, href: '/app/packages', eventName: 'app_nav_packages' },
  { label: 'Shop', icon: ShoppingBag, href: '/app/shop', eventName: 'app_nav_shop' },
  { label: 'FAQ', icon: HelpCircle, href: '/app/faq', eventName: 'app_nav_faq' },
];

const ComingSoonPopup = () => (
  <DialogContent className="sm:max-w-[425px] rounded-2xl">
    <DialogHeader className="items-center text-center">
      <div className="bg-foreground text-background rounded-full p-3 w-fit">
        <Construction className="h-8 w-8" />
      </div>
      <DialogTitle className="text-2xl font-bold pt-2">Feature Coming Soon!</DialogTitle>
      <DialogDescription>
        We are working hard to bring this feature to you. Stay tuned!
      </DialogDescription>
    </DialogHeader>
  </DialogContent>
);

export default function AppBottomNavigation() {
  const pathname = usePathname();
  const { playClickSound } = useSound();
  const [unreadUpdates, setUnreadUpdates] = React.useState(0);
  
  React.useEffect(() => {
    // Only run on client
    if (typeof window !== 'undefined') {
      const lastViewedString = localStorage.getItem('lastUpdatesView');
      const lastViewed = lastViewedString ? new Date(lastViewedString) : new Date(0); // If never viewed, use a very old date

      const postsCollection = collection(db, 'posts');
      const q = query(postsCollection, where('timestamp', '>', Timestamp.fromDate(lastViewed)));
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        setUnreadUpdates(querySnapshot.size);
      });

      return () => unsubscribe();
    }
  }, []);
  
  const handleNavClick = (label: string, eventName?: string) => {
    playClickSound();
    if (eventName) {
        logAnalyticsEvent(eventName, { from: 'bottom_navigation' });
    }
    if (label === 'Updates') {
        localStorage.setItem('lastUpdatesView', new Date().toISOString());
        setUnreadUpdates(0);
    }
  };

  return (
    <footer className="fixed bottom-4 inset-x-0 z-50 flex justify-center">
      <div className="flex h-16 items-center rounded-full border bg-background/70 px-6 shadow-lg backdrop-blur-sm">
        {navItems.map((item) => {
          const isActive = (item.href === '/app' && pathname === '/app') || (item.href !== '/app' && pathname.startsWith(item.href));

          const NavItemContent = (
             <div
              className="relative flex h-full w-14 flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
              onClick={() => handleNavClick(item.label, item.eventName || (item.isWip ? 'navigate_app_wip' : undefined))}
            >
              <div className={cn(
                  'flex items-center justify-center rounded-full p-2.5 transition-colors',
                  isActive ? 'bg-foreground' : 'bg-transparent'
              )}>
                 <item.icon className={cn("h-5 w-5", isActive ? 'text-background' : 'text-muted-foreground')} />
              </div>
              <span className={cn(
                'text-[11px]', 
                isActive ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'
              )}>
                {item.label}
              </span>
              {item.label === 'Updates' && unreadUpdates > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white">
                    {unreadUpdates}
                  </span>
              )}
            </div>
          );

          if (item.isWip) {
            return (
              <Dialog key={item.label}>
                <DialogTrigger asChild>
                  {NavItemContent}
                </DialogTrigger>
                <ComingSoonPopup />
              </Dialog>
            );
          }

          return (
            <Link
              href={item.href}
              key={item.label}
            >
              {NavItemContent}
            </Link>
          );
        })}
      </div>
    </footer>
  );
}
