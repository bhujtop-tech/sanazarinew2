import Header from '@/components/header';
import HeroSection from '@/components/hero-section';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <section className="py-16 md:py-24 bg-background">
          <div className="container mx-auto px-4 text-center flex flex-col items-center">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">
              Discover Your Dream Destination
            </h2>
            <p className="mt-2 text-lg md:text-xl text-muted-foreground font-serif italic">
              with India&apos;s Most Trusted Tour Operator
            </p>
            <p className="mt-4 max-w-3xl text-muted-foreground/90 md:text-lg">
              Experience luxury travel with India&apos;s most trusted tour operator. Premium accommodations, expert guides, and memories that last a lifetime.
            </p>
            <Button
              size="lg"
              className="mt-8 bg-green-500 hover:bg-green-600 text-white rounded-xl py-6 px-8 text-base font-bold shadow-lg transition-transform hover:scale-105"
            >
              <MessageCircle className="mr-2 h-5 w-5" />
              Contact us on WhatsApp
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
