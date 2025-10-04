'use client';

import Link from 'next/link';
import {
  LayoutGrid,
  Bell,
  Map,
  Rss,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { useSound } from '@/context/SoundProvider';
import { logAnalyticsEvent } from '@/lib/analytics';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Construction } from 'lucide-react';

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


const navItems = [
  { label: 'App', icon: LayoutGrid, href: '/admin-rijvan/app' },
  { label: 'Notify', icon: Bell, href: '/admin-rijvan/notifications' },
  { label: 'Trips', icon: Map, href: '/admin-rijvan/trips' },
  { label: 'Feed', icon: Rss, href: '/admin-rijvan/feed' },
  { label: 'Packages', icon: Package, href: '/admin-rijvan/packages', isWip: false },
  { label: 'Shop', icon: ShoppingBag, href: '/admin-rijvan/shop', isWip: true },
];

export default function AdminBottomNavigation() {
  const pathname = usePathname();
  const { playClickSound } = useSound();

  const handleNavClick = (eventName?: string) => {
    playClickSound();
    if (eventName) {
        logAnalyticsEvent(eventName, { from: 'admin_bottom_navigation' });
    }
  };
  
  return (
    <footer className="fixed bottom-0 z-50 w-full bg-background border-t">
      <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${navItems.length}, 1fr)`}}>
        {navItems.map((item) => {
          const isActive = (item.href === '/admin-rijvan/app' && pathname.startsWith('/admin-rijvan/app') && !pathname.includes('crm')) ||
                         (item.href !== '/admin-rijvan/app' && pathname === item.href);

          const NavItemContent = (
             <div
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-sm cursor-pointer h-full',
                isActive ? 'text-primary font-bold' : 'text-muted-foreground',
              )}
              onClick={() => handleNavClick(item.label)}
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
          );

          if (item.isWip) {
              return (
                 <Dialog key={item.label}>
                    <DialogTrigger asChild>
                        {NavItemContent}
                    </DialogTrigger>
                    <ComingSoonPopup />
                </Dialog>
              )
          }

          return (
            <Link
              href={item.href}
              key={item.label}
              className="contents"
            >
              {NavItemContent}
            </Link>
          );
        })}
      </div>
    </footer>
  );
}
