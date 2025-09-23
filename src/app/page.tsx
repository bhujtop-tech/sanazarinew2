import Header from '@/components/header';
import HeroSection from '@/components/hero-section';
import TourPackages from '@/components/tour-packages';
import Footer from '@/components/footer';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <TourPackages />
        <div className="h-[50vh] p-24">
          <h1 className="text-4xl font-bold">More content here</h1>
          <p className="text-muted-foreground mt-4">
            Scroll down to see more content.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
