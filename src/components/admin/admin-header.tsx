
'use client';

import Image from 'next/image';
import DashboardSwitch from './dashboard-switch';
import { Button } from '../ui/button';
import { Settings } from 'lucide-react';
import Link from 'next/link';

export default function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <div className="flex items-center gap-3">
            <Image
                src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
                alt="Sanzari Logo"
                width={98}
                height={22}
            />
        </div>

        <div className="flex items-center gap-2">
           <DashboardSwitch />
            <Button variant="ghost" size="icon" asChild>
              <Link href="/admin-rijvan/settings">
                <Settings className="h-5 w-5" />
              </Link>
            </Button>
        </div>
      </div>
    </header>
  );
}
