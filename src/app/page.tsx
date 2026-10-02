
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
import { Product } from '@/lib/firebase/shop';
import { transformGoogleDriveUrl } from '@/lib/utils';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import UpcomingTourCard from '@/components/upcoming-tour-card';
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

function HomeSkeleton() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .skeleton-shimmer {
          background: linear-gradient(90deg, 
            rgba(156, 163, 175, 0.05) 25%, 
            rgba(156, 163, 175, 0.12) 50%, 
            rgba(156, 163, 175, 0.05) 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite linear;
        }
        .dark .skeleton-shimmer {
          background: linear-gradient(90deg, 
            rgba(38, 38, 38, 0.4) 25%, 
            rgba(75, 85, 99, 0.25) 50%, 
            rgba(38, 38, 38, 0.4) 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite linear;
        }
      `}} />
      <Header />
      
      <main className="flex-1 space-y-12 pb-16">
        {/* Hero Section Skeleton */}
        <section className="relative h-[55vh] min-h-[380px] w-full skeleton-shimmer overflow-hidden rounded-b-[2.5rem] border-b border-border/20">
          <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-6 space-y-6">
            <div className="h-4 w-32 bg-muted/50 rounded-full animate-pulse" />
            <div className="h-10 w-2/3 md:w-1/2 bg-muted/70 rounded-2xl animate-pulse" />
            <div className="h-6 w-5/6 md:w-1/3 bg-muted/40 rounded-xl animate-pulse" />
            <div className="h-12 w-48 bg-muted/60 rounded-2xl mt-4 animate-pulse" />
          </div>
        </section>

        {/* CTA Paragraph Skeleton */}
        <section className="container mx-auto px-4 text-center py-6 flex flex-col items-center space-y-4">
          <div className="h-4 w-5/6 max-w-2xl bg-muted rounded-full skeleton-shimmer" />
          <div className="h-4 w-4/6 max-w-lg bg-muted rounded-full skeleton-shimmer" />
          <div className="h-12 w-64 bg-muted rounded-2xl skeleton-shimmer mt-4" />
        </section>

        {/* Upcoming Tours Skeleton */}
        <section className="container mx-auto px-4 py-8">
          <div className="flex flex-col items-center space-y-4 text-center mb-10">
            <div className="h-8 w-64 bg-muted rounded-2xl skeleton-shimmer" />
            <div className="h-4 w-96 max-w-full bg-muted rounded-full skeleton-shimmer" />
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-3xl bg-muted/20 border border-border/40 p-6 flex flex-col justify-end space-y-3 skeleton-shimmer overflow-hidden relative">
                <div className="h-4 w-1/3 bg-muted/40 rounded-full" />
                <div className="h-6 w-3/4 bg-muted/60 rounded-xl" />
                <div className="flex justify-between pt-2 border-t border-border/20">
                  <div className="h-4 w-1/4 bg-muted/30 rounded" />
                  <div className="h-4 w-1/4 bg-muted/30 rounded" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tour Packages Skeleton */}
        <section className="container mx-auto px-4 py-8">
          <div className="flex flex-col items-center space-y-4 text-center mb-12">
            <div className="h-8 w-48 bg-muted rounded-2xl skeleton-shimmer" />
            <div className="h-4 w-80 max-w-full bg-muted rounded-full skeleton-shimmer" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-3xl border border-border/40 overflow-hidden bg-card/50 flex flex-col h-[420px] shadow-sm">
                <div className="w-full h-48 bg-muted/30 skeleton-shimmer" />
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="h-5 w-2/3 bg-muted skeleton-shimmer rounded-xl" />
                    <div className="h-4 w-1/4 bg-muted/50 skeleton-shimmer rounded-lg" />
                  </div>
                  <div className="space-y-2 flex-1 pt-2">
                    <div className="h-3 w-full bg-muted/30 skeleton-shimmer rounded" />
                    <div className="h-3 w-5/6 bg-muted/30 skeleton-shimmer rounded" />
                    <div className="h-3 w-4/5 bg-muted/30 skeleton-shimmer rounded" />
                  </div>
                  <div className="flex justify-between items-center border-t border-border/20 pt-4">
                    <div className="h-5 w-1/3 bg-muted skeleton-shimmer rounded-lg" />
                    <div className="h-9 w-24 bg-muted skeleton-shimmer rounded-xl" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why Choose Us Skeleton */}
        <section className="container mx-auto px-4 py-8">
          <div className="flex flex-col items-center space-y-4 text-center mb-12">
            <div className="h-8 w-60 bg-muted rounded-2xl skeleton-shimmer" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-8 rounded-3xl bg-card border border-border/40 flex flex-col items-center text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-full bg-muted/30 skeleton-shimmer" />
                <div className="h-5 w-1/2 bg-muted skeleton-shimmer rounded-xl" />
                <div className="h-3 w-5/6 bg-muted/30 skeleton-shimmer rounded" />
                <div className="h-3 w-2/3 bg-muted/30 skeleton-shimmer rounded" />
              </div>
            ))}
          </div>
        </section>
      </main>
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
  const [products, setProducts] = useState<Product[]>([]);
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
            new Promise<Product[]>((resolve, reject) => {
                const q = query(collection(db, 'shopProducts'), orderBy('timestamp', 'desc'));
                onSnapshot(q, 
                    (snapshot) => resolve(snapshot.docs.map(doc => {
                      const data = doc.data();
                      return {
                        id: doc.id,
                        ...data,
                        timestamp: data.timestamp?.toDate(),
                      } as Product;
                    })),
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

        if (results[3]?.status === 'fulfilled') {
            setProducts(results[3].value as Product[]);
        } else {
             console.error("Error fetching products:", results[3]?.reason);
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

  const upcomingTours = trips.filter(t => t.status === 'upcoming');
  const featuredProducts = products.filter(p => p.isFeatured);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);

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
                    <InstallButton variant="outline" />
                </div>
              </div>
            </section>
        )}

        {displayProducts.length > 0 && (
          <section className="bg-background py-10 border-t border-slate-100/50">
            <div className="container mx-auto px-4">
              <div className="flex flex-col items-center space-y-4 text-center mb-10">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5 text-emerald-800 dark:text-emerald-300 backdrop-blur-sm shadow-sm text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500 animate-pulse" />
                  <span>Valley Specialties</span>
                </div>
                <h2 className="text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
                  Featured Products
                </h2>
                <p className="max-w-[700px] text-muted-foreground md:text-lg leading-relaxed">
                  Authentic Kashmiri saffron, handpicked dry fruits, hand-woven shawls, and premium local specialties.
                </p>
              </div>

              <Carousel
                className="w-full max-w-5xl mx-auto"
                opts={{
                  align: 'start',
                  loop: displayProducts.length > 3,
                }}
              >
                <CarouselContent className="-ml-3 md:-ml-5">
                  {displayProducts.map((product) => (
                    <CarouselItem key={product.id} className="pl-3 md:pl-5 basis-[78%] xs:basis-[72%] sm:basis-1/2 lg:basis-1/3">
                      <div className="p-1">
                        <Link href="/app/shop/">
                          <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-3 md:p-4 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col h-[330px] md:h-[370px] group cursor-pointer">
                            {/* Image Showcase */}
                            <div className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-50 border border-slate-50 mb-3 md:mb-4">
                              <img
                                src={transformGoogleDriveUrl(product.imageUrl)}
                                alt={product.name}
                                className="object-cover w-full h-full transition-transform duration-700 ease-out group-hover:scale-108"
                                loading="lazy"
                              />
                              <div className="absolute top-2.5 left-2.5 bg-emerald-800/90 backdrop-blur-xs text-white text-[8px] md:text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                                {product.category}
                              </div>
                              {product.tag && (
                                <div className="absolute top-2.5 right-2.5 bg-amber-500 text-white text-[8px] md:text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-0.5">
                                  <Star className="w-2.5 h-2.5 fill-white text-amber-500" />
                                  {product.tag}
                                </div>
                              )}
                            </div>

                            {/* Content Details */}
                            <div className="flex-grow flex flex-col justify-between">
                              <div className="space-y-1 md:space-y-1.5">
                                <h3 className="font-extrabold text-slate-800 text-sm md:text-base line-clamp-1 leading-snug group-hover:text-emerald-700 transition-colors">
                                  {product.name}
                                </h3>
                                <p className="text-[11px] md:text-xs text-slate-400 line-clamp-2 leading-relaxed">
                                  {product.description || "Authentic specialty sourced directly from local Kashmiri growers & craftsmen."}
                                </p>
                              </div>

                              {/* Price Tag and CTA */}
                              <div className="flex items-center justify-between pt-3 border-t border-slate-50 mt-2.5 md:mt-3">
                                <div>
                                  <span className="text-[8px] md:text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Price</span>
                                  <span className="text-base md:text-lg font-black text-slate-900">₹{product.price || 0}</span>
                                </div>
                                <div className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-700 group-hover:text-white transition-all duration-300 shadow-sm shrink-0">
                                  <ShoppingBag className="w-4 h-4 md:w-4.5 md:h-4.5" />
                                </div>
                              </div>
                            </div>
                          </div>
                        </Link>
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="hidden md:inline-flex absolute left-0 top-1/2 -translate-y-1/2 translate-x-[-1rem] bg-background/80 hover:bg-background/100 border border-slate-100" />
                <CarouselNext className="hidden md:inline-flex absolute right-0 top-1/2 -translate-y-1/2 -translate-x-[-1rem] bg-background/80 hover:bg-background/100 border border-slate-100" />
              </Carousel>

              {/* View More button with shiny hover effect */}
              <div className="flex justify-center mt-10">
                <Link href="/app/shop/">
                  <Button
                    size="lg"
                    className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 text-white font-extrabold px-8 py-6 text-base shadow-lg shadow-emerald-900/20 transition-all hover:scale-[1.03] active:scale-95 duration-300 border border-emerald-700/50"
                  >
                    <span className="flex items-center gap-2.5">
                      <ShoppingBag className="w-5 h-5 animate-pulse" />
                      <span>View More Products on Shop</span>
                      <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1.5" />
                    </span>
                  </Button>
                </Link>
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
