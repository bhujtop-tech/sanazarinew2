'use client';

import Link from 'next/link';
import {
  Home,
  LayoutGrid,
  Bell,
  Map,
  Rss,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { useSound } from '@/context/SoundProvider';
import { logAnalyticsEvent } from '@/lib/analytics';

const navItems = [
  { label: 'Home', icon: Home, href: '/admin-rijvan', eventName: 'admin_nav_home' },
  { label: 'App', icon: LayoutGrid, href: '/admin-rijvan/app', eventName: 'admin_nav_app_dashboard' },
  { label: 'Notify', icon: Bell, href: '/admin-rijvan/notifications', eventName: 'admin_nav_notify' },
  { label: 'Trips', icon: Map, href: '/admin-rijvan/trips', eventName: 'admin_nav_trips' },
  { label: 'Feed', icon: Rss, href: '/admin-rijvan/feed', eventName: 'admin_nav_feed' },
  { label: 'CRM', icon: Users, href: '/admin-rijvan/crm', eventName: 'admin_nav_crm' },
];

export default function AdminBottomNavigation() {
  const pathname = usePathname();
  const { playClickSound } = useSound();

  const handleNavClick = (eventName: string) => {
    playClickSound();
    logAnalyticsEvent(eventName, { from: 'admin_bottom_navigation' });
  };
  
  // Exclude 'CRM' from this main nav, as it has its own
  const itemsToShow = navItems.filter(item => item.label !== 'CRM');

  return (
    <footer className="fixed bottom-0 z-50 w-full bg-background border-t">
      <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${itemsToShow.length}, 1fr)`}}>
        {itemsToShow.map((item) => {
          // Special check for App Dashboard to highlight correctly
          const isActive = (item.href === '/admin-rijvan/app' && pathname.startsWith('/admin-rijvan/app')) ||
                         (item.href !== '/admin-rijvan/app' && pathname === item.href);
          return (
            <Link
              href={item.href}
              key={item.label}
              className="contents"
            >
              <div
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-sm cursor-pointer',
                  isActive
                    ? 'text-primary font-bold'
                    : 'text-muted-foreground',
                )}
                onClick={() => handleNavClick(item.eventName)}
              >
                <div className={cn(
                  'flex items-center justify-center rounded-full p-3 transition-colors',
                   isActive && 'bg-primary/10'
                )}>
                  <item.icon className="h-5 w-5" />
                </div>
                <span className={cn('text-[10px]', isActive ? 'font-semibold' : 'font-medium')}>
                  {item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </footer>
  );
}
