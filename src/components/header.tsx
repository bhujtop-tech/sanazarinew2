import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MountainIcon } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between rounded-b-lg border-b border-border/40 bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <Link href="#" className="flex items-center gap-2">
        <MountainIcon className="h-6 w-6" />
        <span className="font-semibold text-lg">Acme Inc</span>
      </Link>
      <div className="flex items-center gap-2">
        <nav className="hidden md:flex items-center gap-4">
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
        <ThemeToggle />
        <Button>Get Started</Button>
      </div>
    </header>
  );
}
