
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
import { Loader2 } from 'lucide-react';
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


export default function Home() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [settings, setSettings] = useState<HomePageSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAllData = async () => {
        setIsLoading(true);
        // Using Promise.allSettled to ensure all fetches complete even if one fails
        const results = await Promise.allSettled([
            getHomePageSettings(),
            new Promise<Trip[]>((resolve, reject) => {
                const q = query(collection(db, 'trips'), orderBy('startDate', 'desc'));
                const unsubscribe = onSnapshot(q, 
                    (snapshot) => resolve(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip))),
                    reject
                );
            }),
             new Promise<Package[]>((resolve, reject) => {
                const q = query(collection(db, 'packages'), orderBy('timestamp', 'desc'));
                const unsubscribe = onSnapshot(q, 
                    (snapshot) => resolve(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Package))),
                    reject
                );
            }),
        ]);

        if (results[0].status === 'fulfilled') {
            setSettings(results[0].value as HomePageSettings);
        } else {
            console.error("Error fetching settings:", results[0].reason);
        }
        
        if (results[1].status === 'fulfilled') {
            setTrips(results[1].value as Trip[]);
        } else {
             console.error("Error fetching trips:", results[1].reason);
        }

        if (results[2].status === 'fulfilled') {
            setPackages(results[2].value as Package[]);
        } else {
             console.error("Error fetching packages:", results[2].reason);
        }

        setIsLoading(false);
    }

    fetchAllData();
  }, []);

  if (isLoading) {
    return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin" />
        </div>
    );
  }

  const upcomingTours = trips.filter(t => t.status === 'upcoming');

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        {settings && <HeroSection settings={settings.hero} />}

        {settings && (
            <section className="bg-background">
              <div className="container mx-auto px-4 py-8 text-center flex flex-col items-center">
                 <p 
                    className="max-w-3xl text-muted-foreground/90 md:text-lg"
                    dangerouslySetInnerHTML={{ __html: settings.hero.paragraph }}
                  />
                <div className="mt-6 flex flex-col items-center gap-4 w-full max-w-xs">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          size="lg"
                          className="w-full flex items-center gap-3 rounded-xl bg-green-500 px-8 py-3 font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-green-600"
                          onClick={() => logAnalyticsEvent('book_tour_form_open_home')}
                        >
                          <WhatsAppIcon className="h-6 w-6" />
                          <span>{settings.hero.buttonText}</span>
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                        <div className="p-6">
                            <DialogHeader>
                                <DialogTitle>Request a Custom Tour</DialogTitle>
                                <DialogDescription>Fill in your details below and our team will contact you on WhatsApp with a personalized quote.</DialogDescription>
                            </DialogHeader>
                            <CustomPackageForm />
                        </div>
                      </DialogContent>
                    </Dialog>

                    <InstallButton variant="outline" />
                </div>
              </div>
            </section>
        )}
        
        <section className="bg-background">
           <div className="container mx-auto px-4 py-8">
            <div className="flex flex-col items-center space-y-4 text-center mb-8">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  Upcoming Tours
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Join our upcoming group tours and make new memories.
                </p>
            </div>
            {upcomingTours.length > 0 ? (
                <Carousel
                    className="w-full max-w-4xl mx-auto"
                    opts={{
                      align: 'start',
                      loop: true,
                    }}
                  >
                    <CarouselContent className="-ml-2 md:-ml-4">
                      {upcomingTours.map((tour) => (
                        <CarouselItem key={tour.id} className="pl-4 md:pl-6 basis-full sm:basis-1/2 lg:basis-1/3">
                           <div className="p-1">
                            <UpcomingTourCard tour={tour} />
                          </div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>
                    <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 translate-x-[-1rem] bg-background/50 hover:bg-background/80" />
                    <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-[-1rem] bg-background/50 hover:bg-background/80" />
                  </Carousel>
                ) : (
                  <p className="text-muted-foreground text-center py-8">No upcoming tours scheduled.</p>
                )}
          </div>
        </section>

        <TourPackages packages={packages} />
        {settings && <WhyChooseUs settings={settings.whyChooseUs} />}
      </main>
      {settings && <Footer settings={settings.footer} />}
    </div>
  );
}
