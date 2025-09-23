
'use client';

import Link from 'next/link';
import {
  Home,
  Package,
  BookMarked,
  CloudSun,
  HelpCircle,
  Construction,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';

const navItems = [
  { label: 'Home', icon: Home, href: '/app' },
  { label: 'Packages', icon: Package, href: '/app/packages' },
  { label: 'Booking', icon: BookMarked, href: '#', isWip: true },
  { label: 'Weather', icon: CloudSun, href: '#', isWip: true },
  { label: 'FAQ', icon: HelpCircle, href: '/app/faq' },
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

  return (
    <footer className="fixed bottom-0 z-50 w-full bg-background border-t">
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item) => {
          const isActive = pathname === item.href && !item.isWip;
          const NavItemContent = (
            <div
              className={cn(
                'flex flex-col items-center justify-center text-sm gap-1',
                isActive ? 'text-foreground font-bold' : 'text-muted-foreground',
                item.isWip ? 'cursor-pointer' : 'cursor-default'
              )}
            >
              <div
                className={cn(
                  'flex items-center justify-center rounded-full p-3 transition-colors',
                  isActive && 'bg-foreground text-background'
                )}
              >
                <item.icon className="h-5 w-5" />
              </div>
              <span
                className={cn(
                  'text-xs',
                  isActive ? 'font-semibold' : 'font-medium'
                )}
              >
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
            );
          }

          return (
            <Link
              href={item.href}
              key={item.label}
              className="contents" // To make Link not add any extra DOM element
            >
              {NavItemContent}
            </Link>
          );
        })}
      </div>
    </footer>
  );
}
