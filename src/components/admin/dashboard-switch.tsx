
'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LayoutGrid, Users } from 'lucide-react';

const DashboardSwitch = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [activeDashboard, setActiveDashboard] = useState<'app' | 'crm'>('app');

  useEffect(() => {
    if (pathname.startsWith('/admin-rijvan/crm')) {
      setActiveDashboard('crm');
    } else {
      setActiveDashboard('app');
    }
  }, [pathname]);

  const handleSwitch = (dashboard: 'app' | 'crm') => {
    if (dashboard === activeDashboard) return;

    setActiveDashboard(dashboard);
    if (dashboard === 'app') {
      router.push('/admin-rijvan/app');
    } else {
      router.push('/admin-rijvan/crm');
    }
  };

  return (
    <div className="relative flex w-36 h-9 items-center rounded-full bg-muted p-1">
      <div
        className={cn(
          'absolute left-1 h-7 w-[calc(50%-4px)] rounded-full bg-background shadow-md transition-transform duration-300 ease-in-out',
          activeDashboard === 'crm' && 'translate-x-[calc(100%+6px)]'
        )}
      />
      <button
        onClick={() => handleSwitch('app')}
        className={cn(
          'relative z-10 flex flex-1 items-center justify-center gap-1.5 h-full text-xs font-medium transition-colors',
          activeDashboard === 'app' ? 'text-foreground' : 'text-muted-foreground'
        )}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span>App</span>
      </button>
      <button
        onClick={() => handleSwitch('crm')}
        className={cn(
          'relative z-10 flex flex-1 items-center justify-center gap-1.5 h-full text-xs font-medium transition-colors',
          activeDashboard === 'crm' ? 'text-foreground' : 'text-muted-foreground'
        )}
      >
        <Users className="w-3.5 h-3.5" />
        <span>CRM</span>
      </button>
    </div>
  );
};

export default DashboardSwitch;
