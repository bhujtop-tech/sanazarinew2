
'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/header';
import HeroSection from '@/components/hero-section';
import WhyChooseUs from '@/components/why-choose-us';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import TourPackages from '@/components/tour-packages';
import Link from 'next/link';
import { logAnalyticsEvent } from '@/lib/analytics';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import CustomPackageForm from '@/components/custom-package-form';
import InstallButton from '@/components/install-button';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Trip } from '@/lib/firebase/trips';
import { Package } from '@/lib/firebase/packages';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import UpcomingTourCard from '@/components/upcoming-tour-card';
import KashmirWinterTour from '@/components/kashmir-winter-tour';
import HomeHero, { HomeNav } from '@/components/home/home-hero';
import PackagesShowcase from '@/components/home/packages-showcase';
import TaglineReveal from '@/components/home/tagline-reveal';
import Snowfall from '@/components/home/snowfall';
import JourneyMap from '@/components/kashmir-group-tour/journey-map';
import { Feedback } from '@/components/kashmir-group-tour/landing';
import { Reveal } from '@/components/home/reveal';
import { UpcomingTours, AboutSection, HomeFooter, MobileTabBar } from '@/components/home/home-sections';
import { Loader2, RefreshCw, WifiOff, AlertTriangle, Star, Sparkles, ChevronRight, ShoppingBag, ArrowRight } from 'lucide-react';
import { getHomePageSettings, HomePageSettings } from '@/lib/firebase/settings';
import { Skeleton } from '@/components/ui/skeleton';

// WhatsApp Icon SVG
const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 448 512"
    fill="currentColor"
  >
    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 .4c101.2 0 183.3 82.1 183.3 183.3 0 33.2-8.9 65.7-25.3 95.2L416 431.2l-96.8-25.4c-28.9 15.6-61.9 24.8-95.8 24.8-101.2 0-183.3-82.1-183.3-183.3 0-101.2 82.1-183.3 183.3-183.3zm85.4 113.8c-3.3-1.6-19.8-9.8-22.8-10.9-3.1-1.1-5.4-1.6-7.7 1.6-2.3 3.3-8.6 10.9-10.6 13.1-1.9 2.2-3.9 2.5-7.2 1.1-3.3-1.3-13.9-5.1-26.5-16.3-9.8-8.7-16.4-19.4-18.4-22.8-1.9-3.3-.2-5.1 1.1-6.7 1.1-1.4 2.5-3.6 3.7-5.4 1.3-1.8 1.7-3.1 2.5-5.1s.4-3.6-.2-5.1c-.6-1.6-7.7-18.5-10.6-25.4-2.8-6.8-5.6-5.9-7.7-5.9-2.1 0-4.5-.3-6.8-.3-2.3 0-6.1.9-9.2 4.4-3.1 3.6-11.8 11.5-11.8 28.1 0 16.6 12.1 32.6 13.8 34.8 1.7 2.2 23.5 35.8 57.4 50.4 8.4 3.6 15 5.6 19.9 7.2 11.6 3.6 22.3 3.1 30.6 1.9 9.1-1.3 28.1-11.5 32.1-22.5 3.9-11 3.9-20.4 2.7-22.5-1.1-2.1-4.5-3.3-7.7-4.9z" />
  </svg>
);

// Loading state shaped like the real page: photo hero, next group card, a row of trip cards.
function HomeSkeleton() {
  const block = 'animate-pulse bg-black/[0.06] dark:bg-white/10';
  return (
    <div className="home-ui flex min-h-screen flex-col bg-[hsl(var(--home-bg))] font-manrope md:px-4 md:pt-4" aria-busy="true" aria-label="Loading">
      <div className={`h-[600px] rounded-b-3xl md:h-[clamp(460px,66svh,620px)] md:rounded-3xl ${block}`} />
      <div className="relative -mt-16 px-4 md:hidden">
        <div className="h-28 rounded-3xl bg-card p-3 ring-1 ring-black/[0.05]">
          <div className="flex h-full gap-4">
            <div className={`h-full w-20 rounded-xl ${block}`} />
            <div className="flex flex-1 flex-col justify-center gap-2">
              <div className={`h-3 w-1/3 rounded-full ${block}`} />
              <div className={`h-4 w-3/4 rounded-full ${block}`} />
              <div className={`h-3 w-1/2 rounded-full ${block}`} />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-12 w-full max-w-6xl px-4 md:px-8">
        <div className={`h-6 w-48 rounded-full ${block}`} />
        <div className={`mt-4 h-[430px] rounded-3xl md:h-[400px] ${block}`} />
      </div>
    </div>
  );
}

function ErrorScreen({ errorMsg, onRetry }: { errorMsg: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md p-8 rounded-3xl border border-red-500/10 bg-card/60 backdrop-blur-xl shadow-2xl shadow-red-950/5 text-center flex flex-col items-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 animate-pulse border border-red-500/20">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold tracking-tight">Database Connection Issue</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {errorMsg}
            </p>
          </div>
          <div className="w-full pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={onRetry}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground px-6 py-2.5 font-semibold shadow-md hover:shadow-lg transition-all"
            >
              <RefreshCw className="w-4 h-4 animate-spin" style={{ animationDuration: '3s' }} />
              <span>Try Again</span>
            </Button>
            <Link 
              href="https://wa.me/919904446445" 
              target="_blank" 
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-input bg-background hover:bg-accent hover:text-accent-foreground px-6 py-2.5 text-sm font-semibold shadow-sm transition-all"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [settings, setSettings] = useState<HomePageSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllData = async () => {
    setIsLoading(true);
    setError(null);
    try {
        // Using Promise.allSettled to ensure all fetches complete even if one fails
        const results = await Promise.allSettled([
            getHomePageSettings(),
            new Promise<Trip[]>((resolve, reject) => {
                const q = query(collection(db, 'trips'), orderBy('startDate', 'desc'));
                onSnapshot(q, 
                    (snapshot) => resolve(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip))),
                    (err) => reject(err)
                );
            }),
             new Promise<Package[]>((resolve, reject) => {
                const q = query(collection(db, 'packages'), orderBy('timestamp', 'desc'));
                onSnapshot(q, 
                    (snapshot) => resolve(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Package))),
                    (err) => reject(err)
                );
            }),
        ]);

        let hasSettings = false;
        let hasPackages = false;

        if (results[0].status === 'fulfilled') {
            setSettings(results[0].value as HomePageSettings);
            hasSettings = true;
        } else {
            console.error("Error fetching settings:", results[0].reason);
        }
        
        if (results[1].status === 'fulfilled') {
            setTrips(results[1].value as Trip[]);
        } else {
             console.error("Error fetching trips:", results[1].reason);
        }

        if (results[2].status === 'fulfilled') {
            const fetchedPackages = results[2].value as Package[];
            setPackages(fetchedPackages);
            if (fetchedPackages.length > 0) {
              hasPackages = true;
            }
        } else {
             console.error("Error fetching packages:", results[2].reason);
        }

        if (!hasSettings && !hasPackages) {
          setError("We are having trouble connecting to the database server. Please check your network connection and try again.");
        }
    } catch (err: any) {
        console.error("Uncaught error during data fetch:", err);
        setError("An unexpected network error occurred. Please try again.");
    } finally {
        setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  if (isLoading) {
    return <HomeSkeleton />;
  }

  if (error) {
    return <ErrorScreen errorMsg={error} onRetry={fetchAllData} />;
  }

  // Hide tours whose start date has already passed (dates are YYYY-MM-DD; free text is kept).
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingTours = trips.filter(
    (t) => t.status === 'upcoming' && !(/^\d{4}-\d{2}-\d{2}$/.test(t.startDate || '') && t.startDate < todayIso)
  );

  return (
    <div id="top" className="home-ui flex min-h-screen flex-col bg-[hsl(var(--home-bg))] pb-[calc(6rem+env(safe-area-inset-bottom,0px))] font-manrope md:pb-0">
      <a href="#main" className="skip-link rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        Skip to content
      </a>
      <HomeNav />
      <main id="main" className="flex-1">
        {settings && <HomeHero settings={settings.hero} />}
        <KashmirWinterTour />
        <JourneyMap lang="en" />
        <TaglineReveal />
        <Reveal>
          <PackagesShowcase packages={packages} />
        </Reveal>
        <Feedback page="home" />
        <Reveal>
          <UpcomingTours tours={upcomingTours} />
        </Reveal>
        <Reveal>
          <AboutSection />
        </Reveal>
      </main>
      <HomeFooter settings={settings?.footer} />
      <MobileTabBar />
      <Snowfall />
    </div>
  );
}
