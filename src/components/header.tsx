
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './theme-toggle';
import Image from 'next/image';
import InstallButton from './install-button';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between rounded-b-2xl bg-background/80 border-b border-border/40 px-4 backdrop-blur-md shadow-sm md:px-6">
      <Link href="/" className="flex items-center gap-2">
        <Image
          src="/images/sanzari-logo.png"
          alt="Sanzari Logo"
          width={98}
          height={22}
        />
      </Link>
      <div className="flex items-center gap-2">
        <nav className="hidden items-center gap-1 md:flex">
          <Button asChild variant="ghost">
            <Link href="/">Home</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="#kashmir-tour">Kashmir Tour</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="#packages">Packages</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="#contact">Contact</Link>
          </Button>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <InstallButton />
        </div>
      </div>
    </header>
  );
}
