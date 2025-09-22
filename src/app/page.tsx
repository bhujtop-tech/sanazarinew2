import BottomNavigation from '@/components/bottom-navigation';
import Header from '@/components/header';
import HeroSection from '@/components/hero-section';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 pb-20">
        <HeroSection />
        <div className="h-[100vh] p-24">
          <h1 className="text-4xl font-bold">More content here</h1>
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
