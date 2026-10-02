
'use client';

import Image from 'next/image';
import DashboardSwitch from './dashboard-switch';
import { Button } from '../ui/button';
import { Settings, Menu } from 'lucide-react';
import Link from 'next/link';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import AdminSidebar from './admin-sidebar';

export default function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="flex items-center justify-between h-14 px-4 md:px-6">
        <div className="flex items-center gap-3">
            <Sheet>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden rounded-xl">
                        <Menu className="h-5 w-5" />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="p-0 w-72 border-none">
                    <AdminSidebar isCollapsed={false} onToggle={() => {}} />
                </SheetContent>
            </Sheet>
            
            <div className="flex items-center gap-3 lg:hidden shrink-0">
                <Image
                    src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
                    alt="Sanzari Logo"
                    width={80}
                    height={20}
                    className="brightness-0"
                />
            </div>
        </div>

        <div className="hidden lg:block">
            {/* Can show dynamic breadcrumbs or search here later */}
        </div>

        <div className="flex items-center gap-3">
           <DashboardSwitch />
            <Button variant="ghost" size="icon" className="rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" asChild>
              <Link href="/admin-rijvan/settings">
                <Settings className="h-5 w-5" />
              </Link>
            </Button>
        </div>
      </div>
    </header>
  );
}
