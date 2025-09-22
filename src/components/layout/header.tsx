import { Package } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b sticky top-0 bg-background/95 backdrop-blur z-10">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Package className="h-7 w-7 text-primary" />
            <span className="font-bold text-xl font-headline tracking-tight">Boilerplate Buddy</span>
          </div>
        </div>
      </div>
    </header>
  );
}
