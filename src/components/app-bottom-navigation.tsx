
'use client';

import Link from 'next/link';
import {
  Home,
  Package,
  Rss,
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
  { label: 'Updates', icon: Rss, href: '#', isWip: true, eventName: 'navigate_app_updates_wip' },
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
    <footer className="fixed bottom-4 inset-x-0 z-50 flex justify-center">
      <div className="flex h-16 items-center rounded-full border bg-background/70 px-4 shadow-lg backdrop-blur-sm">
        {navItems.map((item) => {
          // Home should be an exact match, others can be partial.
          // This prevents Home from being active on all /app/* routes.
          const isActive = item.href === '/app'
            ? pathname === item.href || pathname === '/app/'
            : pathname.startsWith(item.href);

          const NavItemContent = (
             <div
              className="flex h-full w-16 flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
              onClick={() => handleNavClick(item.eventName)}
            >
              <div className={cn(
                  'flex items-center justify-center rounded-full p-2.5 transition-colors',
                  isActive ? 'bg-foreground' : 'bg-transparent'
              )}>
                 <item.icon className={cn("h-5 w-5", isActive ? 'text-background' : 'text-muted-foreground')} />
              </div>
              <span className={cn(
                'text-[10px]', 
                isActive ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'
              )}>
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
            >
              {NavItemContent}
            </Link>
          );
        })}
      </div>
    </footer>
  );
}
