import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MountainIcon } from 'lucide-react';

export default function Header() {
  return (
    <header className="flex h-16 w-full items-center justify-between px-4 md:px-6 bg-card text-card-foreground border-b">
      <Link href="#" className="flex items-center gap-2">
        <MountainIcon className="h-6 w-6" />
        <span className="font-semibold text-lg">Acme Inc</span>
      </Link>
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
      <Button>Get Started</Button>
    </header>
  );
}
