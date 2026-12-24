'use client';

import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Trip } from '@/lib/firebase/trips';
import { Package } from '@/lib/firebase/packages';
import { getHomePageSettings, HomePageSettings } from '@/lib/firebase/settings';
import { openTours } from '@/lib/tour-dates';
import KashmirWinterTour from '@/components/kashmir-winter-tour';
import HomeHero, { HomeNav } from '@/components/home/home-hero';
import PackagesShowcase from '@/components/home/packages-showcase';
import InstagramReels from '@/components/home/instagram-reels';
import TaglineReveal from '@/components/home/tagline-reveal';
import Snowfall from '@/components/home/snowfall';
import JourneyMap from '@/components/kashmir-group-tour/journey-map';
import { Feedback } from '@/components/kashmir-group-tour/landing';
import { Reveal } from '@/components/home/reveal';
import { UpcomingTours, AboutSection, AppSection, HomeFooter, MobileTabBar } from '@/components/home/home-sections';

// The page is complete in the static HTML; live tours, packages and settings from Firestore
// replace the built-in ones when they arrive. If Firestore is down the page still works.
export default function Home({ initialPackages }: { initialPackages: Package[] }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [packages, setPackages] = useState<Package[]>(initialPackages);
  const [settings, setSettings] = useState<HomePageSettings | null>(null);

  useEffect(() => {
    getHomePageSettings().then(setSettings).catch(() => {});
    const stopTrips = onSnapshot(
      query(collection(db, 'trips'), orderBy('startDate', 'desc')),
      (snap) => setTrips(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Trip)),
      (err) => console.error('Error fetching trips:', err)
    );
    const stopPackages = onSnapshot(
      query(collection(db, 'packages'), orderBy('timestamp', 'desc')),
      (snap) => {
        // An empty answer from the offline cache must not clear the packages already shown.
        if (!snap.empty || !snap.metadata.fromCache) setPackages(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Package));
      },
      (err) => console.error('Error fetching packages:', err)
    );
    return () => {
      stopTrips();
      stopPackages();
    };
  }, []);

  const upcomingTours = openTours(trips);

  return (
    <div id="top" className="home-ui flex min-h-screen flex-col bg-[hsl(var(--home-bg))] pb-[calc(6rem+env(safe-area-inset-bottom,0px))] font-manrope md:pb-0">
      <a href="#main" className="skip-link rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        Skip to content
      </a>
      <HomeNav />
      <main id="main" className="flex-1">
        <HomeHero settings={settings?.hero} />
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
          <InstagramReels />
        </Reveal>
        <Reveal>
          <AppSection />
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
