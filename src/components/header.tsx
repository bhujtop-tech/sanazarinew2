
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './theme-toggle';
import Image from 'next/image';
import InstallButton from './install-button';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between rounded-b-2xl bg-gray-50/80 px-4 backdrop-blur-sm shadow-md md:px-6">
      <Link href="/" className="flex items-center gap-2">
        <Image
          src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
          alt="Sanzari Logo"
          width={98}
          height={22}
          className="dark:invert"
        />
      </Link>
      <div className="flex items-center gap-2">
        <nav className="hidden items-center gap-1 md:flex">
          <Button asChild variant="ghost">
            <Link href="#">Home</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="#">About</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="#">Services</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="#">Contact</Link>
          </Button>
        </nav>
        <div className="flex items-center gap-2">
          <InstallButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
