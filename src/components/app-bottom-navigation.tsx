
'use client';

import Link from 'next/link';
import {
  Home,
  Package,
  Book,
  Phone,
  HelpCircle,
  BookMarked,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Home', icon: Home, href: '/app' },
  { label: 'Packages', icon: Package, href: '/app/packages' },
  { label: 'Booking', icon: BookMarked, href: '#' },
  { label: 'Contact', icon: Phone, href: '#' },
  { label: 'FAQ', icon: HelpCircle, href: '/app/faq' },
];

export default function AppBottomNavigation() {
  const pathname = usePathname();

  return (
    <footer className="fixed bottom-0 z-50 w-full bg-background border-t">
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              href={item.href}
              key={item.label}
              className={cn(
                'flex flex-col items-center justify-center text-sm gap-1',
                isActive ? 'text-primary font-bold' : 'text-muted-foreground'
              )}
            >
              <div
                className={cn(
                  'flex items-center justify-center rounded-full p-3 transition-colors',
                  isActive && 'bg-primary text-primary-foreground'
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
            </Link>
          );
        })}
      </div>
    </footer>
  );
}
