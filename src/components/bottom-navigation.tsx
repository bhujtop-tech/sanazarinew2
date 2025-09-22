import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { HomeIcon, SearchIcon, UserIcon, SettingsIcon } from 'lucide-react';

export default function BottomNavigation() {
  return (
    <footer className="fixed bottom-0 z-50 flex h-16 w-full items-center justify-around rounded-t-lg border-t border-border/40 bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <Button asChild variant="ghost" size="icon">
        <Link href="#">
          <HomeIcon />
          <span className="sr-only">Home</span>
        </Link>
      </Button>
      <Button asChild variant="ghost" size="icon">
        <Link href="#">
          <SearchIcon />
          <span className="sr-only">Search</span>
        </Link>
      </Button>
      <Button asChild variant="ghost" size="icon">
        <Link href="#">
          <UserIcon />
          <span className="sr-only">Profile</span>
        </Link>
      </Button>
      <Button asChild variant="ghost" size="icon">
        <Link href="#">
          <SettingsIcon />
          <span className="sr-only">Settings</span>
        </Link>
      </Button>
    </footer>
  );
}
