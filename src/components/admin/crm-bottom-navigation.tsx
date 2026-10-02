'use client';

import Link from 'next/link';
import {
  Users,
  Building,
  Car,
  IndianRupee,
  Receipt,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { useSound } from '@/context/SoundProvider';
import { logAnalyticsEvent } from '@/lib/analytics';

const navItems = [
  { label: 'Customers', icon: Users, href: '/admin-rijvan/crm/customers', eventName: 'crm_nav_customers' },
  { label: 'Hotels', icon: Building, href: '/admin-rijvan/crm/hotels', eventName: 'crm_nav_hotels' },
  { label: 'Cabs', icon: Car, href: '/admin-rijvan/crm/cabs', eventName: 'crm_nav_cabs' },
  { label: 'Payments', icon: IndianRupee, href: '/admin-rijvan/crm/payments', eventName: 'crm_nav_payments' },
  { label: 'Quotes', icon: Receipt, href: '/admin-rijvan/crm/tour-quotations', eventName: 'crm_nav_tour_quotations' },
];

export default function CrmBottomNavigation() {
  const pathname = usePathname();
  const { playClickSound } = useSound();

  const handleNavClick = (eventName: string) => {
    playClickSound();
    logAnalyticsEvent(eventName, { from: 'crm_bottom_navigation' });
  };

  return (
    <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-40 w-full max-w-[100vw] bg-white border-t border-slate-100 shadow-[0_-4px_10px_rgba(0,0,0,0.03)] backdrop-blur-md bg-white/90 overflow-hidden">
      <div className="grid h-16 grid-cols-5 w-full">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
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
                <span className={cn('text-xs', isActive ? 'font-semibold' : 'font-medium')}>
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
