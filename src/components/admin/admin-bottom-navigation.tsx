
'use client';

import Link from 'next/link';
import {
  LayoutGrid,
  Bell,
  Map,
  Rss,
  Package,
  ShoppingBag,
  Users,
  Calculator,
  Car,
  Building
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { useSound } from '@/context/SoundProvider';
import { logAnalyticsEvent } from '@/lib/analytics';
import React from 'react';

const appItems = [
  { label: 'App', icon: LayoutGrid, href: '/admin-rijvan' },
  { label: 'Notify', icon: Bell, href: '/admin-rijvan/notifications' },
  { label: 'Trips', icon: Map, href: '/admin-rijvan/trips' },
  { label: 'Feed', icon: Rss, href: '/admin-rijvan/feed' },
];

const crmItems = [
  { label: 'Leads', icon: Users, href: '/admin-rijvan/crm' },
  { label: 'Cust.', icon: Users, href: '/admin-rijvan/crm/customers' },
  { label: 'Quote', icon: Calculator, href: '/admin-rijvan/crm/quote-generator' },
  { label: 'Cabs', icon: Car, href: '/admin-rijvan/crm/cabs' },
];

export default function AdminBottomNavigation() {
  const pathname = usePathname();
  const { playClickSound } = useSound();

  const isCrmView = pathname.startsWith('/admin-rijvan/crm');
  const activeItems = isCrmView ? crmItems : appItems;

  const handleNavClick = (eventName?: string) => {
    playClickSound();
    if (eventName) {
        logAnalyticsEvent(eventName, { from: 'admin_bottom_navigation' });
    }
  };
  
  return (
    <nav className="lg:hidden fixed bottom-6 left-4 right-4 h-20 bg-background/80 backdrop-blur-xl border border-white/20 rounded-[2.5rem] shadow-2xl z-50 flex items-center justify-around px-2 max-w-[calc(100vw-2rem)] overflow-hidden">
      {activeItems.map((item) => {
        const isActive = pathname === item.href;
        
        const NavItemContent = (
          <div className={cn(
             "flex flex-col items-center justify-center transition-all duration-300 h-full",
             isActive ? "scale-110 -translate-y-1" : "opacity-60"
          )} onClick={() => handleNavClick(item.label)}>
            <div className={cn(
              "p-2.5 rounded-2xl transition-all",
              isActive ? "bg-primary text-primary-content shadow-lg shadow-primary/20" : "text-muted-foreground"
            )}>
              <item.icon className="h-5 w-5" />
            </div>
            {isActive && (
              <span className="text-[10px] font-bold mt-1 text-primary">
                {item.label}
              </span>
            )}
          </div>
        );

        return (
          <Link key={item.label} href={item.href} className="relative h-full flex flex-col justify-center">
            {NavItemContent}
          </Link>
        );
      })}
    </nav>
  );
}
