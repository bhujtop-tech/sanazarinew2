import BottomNavigation from '@/components/bottom-navigation';
import Header from '@/components/header';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 pb-20">
        <div className="h-[200vh] p-24">
          <h1 className="text-4xl font-bold">Welcome to your new app!</h1>
          <p className="text-muted-foreground mt-4">
            Scroll down to see the sticky header and fixed bottom navigation in
            action.
          </p>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
