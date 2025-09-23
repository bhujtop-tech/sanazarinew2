import Link from 'next/link';
import {
  Home,
  Package,
  Book,
  Phone,
  Settings,
  BookMarked,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Home', icon: Home, href: '/app', active: true },
  { label: 'Packages', icon: Package, href: '#' },
  { label: 'Booking', icon: BookMarked, href: '#' },
  { label: 'Contact', icon: Phone, href: '#' },
  { label: 'Settings', icon: Settings, href: '#' },
];

export default function AppBottomNavigation() {
  return (
    <footer className="fixed bottom-0 z-50 w-full bg-background border-t">
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item) => (
          <Link
            href={item.href}
            key={item.label}
            className={cn(
              'flex flex-col items-center justify-center text-sm gap-1',
              item.active ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <div
              className={cn(
                'flex items-center justify-center rounded-full p-3',
                item.active && 'bg-primary/10'
              )}
            >
              <item.icon className="h-5 w-5" />
            </div>
            <span
              className={cn(
                'text-xs',
                item.active ? 'font-semibold' : 'font-medium'
              )}
            >
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </footer>
  );
}
