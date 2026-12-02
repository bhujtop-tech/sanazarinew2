
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  MapPin, 
  Package, 
  Settings, 
  Bell, 
  Rss, 
  ShoppingBag, 
  Users, 
  Calculator,
  LogOut,
  ChevronRight,
  Car,
  Building,
  IndianRupee,
  LayoutGrid,
  Globe,
  Receipt,
  Ticket,
  Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// --- NAV ITEMS DEFINITIONS (DYNAMICALY SWITCHED) ---

// App View: Focuses on Day-to-Day Operations (Website Content, Feed, Trips)
const appItems = [
  { label: 'Dashboard', href: '/admin-rijvan', icon: LayoutGrid },
  { label: 'Trips', href: '/admin-rijvan/trips', icon: MapPin },
  { label: 'Packages', href: '/admin-rijvan/packages', icon: Package },
  { label: 'Feed / Posts', href: '/admin-rijvan/feed', icon: Rss },
  { label: 'Shop', href: '/admin-rijvan/shop', icon: ShoppingBag },
  { label: 'Notifications', href: '/admin-rijvan/notifications', icon: Bell },
  { label: 'Website Editor', href: '/admin-rijvan/settings', icon: Globe }, // Gear icon equivalent in sidebar
];

// CRM View: Focuses on Sales, Customers, Vendors and PRICING
const crmItems = [
  { label: 'Leads (CRM)', href: '/admin-rijvan/crm', icon: Users },
  { label: 'Customers', href: '/admin-rijvan/crm/customers', icon: Users },
  { label: 'Cab Master', href: '/admin-rijvan/crm/cabs', icon: Car },
  { label: 'Hotel Master', href: '/admin-rijvan/crm/hotels', icon: Building },
  { label: 'Payments', href: '/admin-rijvan/crm/payments', icon: IndianRupee },
  { label: 'App Tickets', href: '/admin-rijvan/crm/app-tickets', icon: Ticket },
  { label: 'App Trips', href: '/admin-rijvan/crm/app-trips', icon: Smartphone },
  { label: 'Quote Generator', href: '/admin-rijvan/crm/quote-generator', icon: Calculator },
  { label: 'Tour Quotations', href: '/admin-rijvan/crm/tour-quotations', icon: Receipt },
  { label: 'Master Pricing', href: '/admin-rijvan/settings/pricing', icon: Settings }, // Shifted from App to CRM
];

interface AdminSidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function AdminSidebar({ isCollapsed, onToggle }: AdminSidebarProps) {
  const pathname = usePathname();
  
  // Logic to determine which view we are in
  const isCrmView = pathname.startsWith('/admin-rijvan/crm') || pathname.includes('/settings/pricing');
  const activeItems = isCrmView ? crmItems : appItems;

  return (
    <aside className={cn(
      "flex flex-col h-full border-r bg-background/50 backdrop-blur-xl transition-all duration-300",
      isCollapsed ? "w-20" : "w-64"
    )}>
      {/* Sidebar Header */}
      <div className={cn("p-4 flex items-center", isCollapsed ? "justify-center" : "justify-between")}>
        {!isCollapsed && (
            <Link href={isCrmView ? "/admin-rijvan/crm" : "/admin-rijvan"} className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
                <div className={cn(
                    "p-2 rounded-xl text-primary-content shrink-0 transition-colors", 
                    isCrmView ? "bg-orange-500 shadow-lg shadow-orange-500/20" : "bg-primary shadow-lg shadow-primary/20"
                )}>
                    {isCrmView ? <Users className="h-5 w-5" /> : <LayoutGrid className="h-5 w-5" />}
                </div>
                <div className="flex flex-col leading-tight">
                    <span className="font-black text-lg tracking-tight">{isCrmView ? 'CRM' : 'Sanzari'}</span>
                    <span className="text-[10px] font-bold opacity-60 uppercase">{isCrmView ? 'Management' : 'Admin Hub'}</span>
                </div>
            </Link>
        )}
        <Button variant="ghost" size="icon" onClick={onToggle} className="rounded-xl hover:bg-primary/10 hover:text-primary transition-colors">
            {isCollapsed ? <ChevronRight className="h-5 w-5" /> : <LayoutDashboard className="h-5 w-5 rotate-90" />}
        </Button>
      </div>

      <nav className="flex-1 px-3 mt-6 space-y-1 overflow-y-auto overflow-x-hidden">
        {activeItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/admin-rijvan' && pathname.startsWith(item.href));
          
          return (
            <Link key={item.href} href={item.href} title={isCollapsed ? item.label : ""}>
              <div className={cn(
                "flex items-center px-4 py-2.5 rounded-xl transition-all group overflow-hidden mb-1",
                isActive 
                  ? "bg-primary text-white shadow-lg shadow-primary/20" 
                  : "hover:bg-slate-50 text-black hover:text-primary",
                isCollapsed ? "justify-center px-0" : "justify-between"
              )}>
                <div className="flex items-center gap-3">
                  <item.icon className={cn("h-5 w-5 shrink-0", isActive ? "text-white" : "text-black/70 group-hover:text-primary")} />
                  {!isCollapsed && <span className="text-[13px] font-bold whitespace-nowrap tracking-tight">{item.label}</span>}
                </div>
                {!isCollapsed && isActive && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-4 border-t">
        <Button variant="ghost" className={cn("w-full text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl", isCollapsed ? "px-0 justify-center" : "justify-start")} onClick={() => sessionStorage.clear()}>
          <LogOut className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span className="font-bold ml-3">Logout</span>}
        </Button>
      </div>
    </aside>
  );
}
