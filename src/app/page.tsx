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
        <section className="py-12 md:py-20 text-center px-4">
          <div className="container mx-auto max-w-3xl">
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Experience luxury travel with India&apos;s most trusted tour
              operator. Premium accommodations, expert guides, and memories that
              last a lifetime.
            </p>
            <Button size="lg" className="mt-8 bg-green-500 hover:bg-green-600 text-white rounded-xl py-6 px-8 text-base font-bold">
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
