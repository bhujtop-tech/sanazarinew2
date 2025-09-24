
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
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';

const navItems = [
  { label: 'Home', icon: Home, href: '/app', eventName: 'navigate_app_home' },
  { label: 'Booking', icon: BookMarked, href: '#', isWip: true, eventName: 'navigate_app_booking_wip' },
  { label: 'Packages', icon: Package, href: '/app/packages', eventName: 'navigate_app_packages' },
  { label: 'Weather', icon: CloudSun, href: '#', isWip: true, eventName: 'navigate_app_weather_wip' },
  { label: 'FAQ', icon: HelpCircle, href: '/app/faq', eventName: 'navigate_app_faq' },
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

  const handleNavClick = (eventName: string) => {
    playClickSound();
    logAnalyticsEvent(eventName, { from: 'bottom_navigation' });
  };

  return (
    <footer className="fixed bottom-0 z-50 w-full bg-background border-t">
      <div className="grid h-16 grid-cols-5">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const isPackages = item.label === 'Packages';

          const NavItemContent = (
            <div
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-sm',
                isActive
                  ? isPackages ? 'text-red-500 font-bold' : 'text-foreground font-bold'
                  : 'text-muted-foreground',
                isPackages && !isActive && 'text-red-500',
                'cursor-pointer'
              )}
              onClick={() => handleNavClick(item.eventName)}
            >
              <div
                className={cn(
                  'flex items-center justify-center rounded-full p-3 transition-colors',
                  isActive && (isPackages ? 'bg-red-500 text-white' : 'bg-foreground text-background')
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
