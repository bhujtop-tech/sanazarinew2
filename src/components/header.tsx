
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './theme-toggle';
import Image from 'next/image';
import InstallButton from './install-button';
import { logAnalyticsEvent } from '@/lib/analytics';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between rounded-b-2xl bg-gray-50/80 px-4 backdrop-blur-sm shadow-md md:px-6">
      <Link href="/" className="flex items-center gap-2" onClick={() => logAnalyticsEvent('navigate_home_logo')}>
        <Image
          src="https://preview--sanzariv2-56.lovable.app/sanzari-logo.png"
          alt="Sanzari Logo"
          width={98}
          height={22}
        />
      </Link>
      <div className="flex items-center gap-2">
        <nav className="hidden md:flex items-center gap-4">
          <Button asChild variant="ghost" onClick={() => logAnalyticsEvent('navigate_home_header')}>
            <Link href="#">Home</Link>
          </Button>
          <Button asChild variant="ghost" onClick={() => logAnalyticsEvent('navigate_about_header')}>
            <Link href="#">About</Link>
          </Button>
          <Button asChild variant="ghost" onClick={() => logAnalyticsEvent('navigate_services_header')}>
            <Link href="#">Services</Link>
          </Button>
          <Button asChild variant="ghost" onClick={() => logAnalyticsEvent('navigate_contact_header')}>
            <Link href="#">Contact</Link>
          </Button>
        </nav>
        <InstallButton />
        <ThemeToggle />
      </div>
    </header>
  );
}
