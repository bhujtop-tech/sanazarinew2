import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './theme-toggle';
import Image from 'next/image';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between rounded-b-2xl border-b border-border/40 bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <Link href="#" className="flex items-center gap-2">
        <Image
          src="https://preview--sanzariv2-56.lovable.app/sanzari-logo.png"
          alt="Sanzari Logo"
          width={140}
          height={32}
        />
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
        <Button className="shadow-md hover:shadow-lg transition-shadow">Get Started</Button>
      </div>
    </header>
  );
}
