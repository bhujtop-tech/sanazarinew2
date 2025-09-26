
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Car,
  Bus,
  Plus,
  TrainIcon,
  PlaneIcon,
  MapPin,
  Users,
  Camera,
  Clock,
  Ticket,
  Loader2,
  BedDouble,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import CustomPackageForm from '@/components/custom-package-form';
import CabBusBookingForm from '@/components/cab-bus-booking-form';
import HotelBookingForm from '@/components/hotel-booking-form';
import TicketBookingForm from '@/components/ticket-booking-form';
import React, { useState, useEffect } from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';
import UpcomingTourCard from '@/components/upcoming-tour-card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Trip } from '@/lib/firebase/trips';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';


const TrainFlightIcon = () => {
  const [icon, setIcon] = useState<'train' | 'flight'>('train');

  useEffect(() => {
    // This effect runs only on the client side, after hydration
    const interval = setInterval(() => {
      setIcon(prevIcon => (prevIcon === 'train' ? 'flight' : 'train'));
    }, 2000);
    return () => clearInterval(interval);
  }, []); // Empty dependency array ensures this runs once on mount

  // Render a placeholder or null on the server and initial client render
  if (typeof window === 'undefined') {
    return <TrainIcon className="h-8 w-8 text-foreground" />;
  }

  return icon === 'train' ? <TrainIcon className="h-8 w-8 text-foreground" /> : <PlaneIcon className="h-8 w-8 text-foreground" />;
};

const CabBusIcon = () => {
  const [icon, setIcon] = useState<'car' | 'bus'>('car');

  useEffect(() => {
    const interval = setInterval(() => {
      setIcon(prevIcon => (prevIcon === 'car' ? 'bus' : 'car'));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  if (typeof window === 'undefined') {
    return <Car className="h-8 w-8 text-foreground" />;
  }

  return icon === 'car' ? <Car className="h-8 w-8 text-foreground" /> : <Bus className="h-8 w-8 text-foreground" />;
};

const quickActions = [
  {
    label: 'Custom Package',
    icon: <Plus className="h-8 w-8 text-foreground" />,
    form: <CustomPackageForm />,
    title: 'Create Your Custom Package',
    description: 'Fill in the details below and we\'ll get back to you with a custom quote via WhatsApp.',
    eventName: 'quick_action_new_package'
  },
  {
    label: 'Cab/Bus Book',
    icon: <CabBusIcon />,
    form: <CabBusBookingForm />,
    title: 'Book a Cab or Bus',
    description: 'Provide your details and we will confirm your booking via WhatsApp.',
    eventName: 'quick_action_cab_bus_book'
  },
  {
    label: 'Hotel Book',
    icon: <BedDouble className="h-8 w-8 text-foreground" />,
    form: <HotelBookingForm />,
    title: 'Book a Hotel',
    description: 'Provide your details and we will find the best hotels for you.',
    eventName: 'quick_action_hotel_book'
  },
  {
    label: 'Train/Flight',
    icon: <Ticket className="h-8 w-8 text-foreground" />,
    form: <TicketBookingForm />,
    title: 'Book Train/Flight Tickets',
    description: 'Fill in your travel details and we\'ll get back to you with the best options.',
    eventName: 'quick_action_ticket_book'
  },
];


const LiveTripCard = ({ trip }: { trip: Trip }) => {
  const progress = trip.totalDays > 0 ? (trip.currentDay / trip.totalDays) * 100 : 0;
  return (
    <Card className="overflow-hidden shadow-lg rounded-2xl w-full bg-card p-4">
      <div className="flex flex-col space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Image
            src={trip.image}
            alt={trip.title}
            width={56}
            height={56}
            className="rounded-lg object-cover w-14 h-14"
          />
          <div className="flex-1">
            <h3 className="font-bold text-base">{trip.title}</h3>
            <div className="flex items-center gap-2 text-muted-foreground text-xs mt-1">
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>{trip.currentLocation}</span>
              </div>
              <Badge variant="outline" className="font-medium">
                Day {trip.currentDay} of {trip.totalDays}
              </Badge>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <p className="text-sm font-medium text-muted-foreground">Trip Progress</p>
            <p className="text-sm font-bold">{Math.round(progress)}%</p>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Stats */}
        <div className="flex justify-between items-center text-sm text-muted-foreground">
           <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span className="font-medium">{trip.participants}</span>
              </div>
           </div>
           <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span className="font-medium">Next: {trip.nextLocation}</span>
           </div>
        </div>

        {/* Action Button */}
        {trip.instagramReelUrl && (
          <Button variant="outline" className="w-full" asChild onClick={() => logAnalyticsEvent('view_live_updates', { trip_title: trip.title })}>
              <Link href={trip.instagramReelUrl} target="_blank">
                  View Live Updates
              </Link>
          </Button>
        )}

      </div>
    </Card>
  );
};


export default function AppHomePage() {
  const { playClickSound } = useSound();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const tripsCollection = collection(db, 'trips');
    const q = query(tripsCollection, orderBy('startDate', 'desc'));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allTrips = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Trip));
      setTrips(allTrips);
      setIsLoading(false);
    }, (error) => {
        console.error("Error fetching trips in real-time: ", error);
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const liveTrips = trips.filter(t => t.status === 'live');
  const upcomingTours = trips.filter(t => t.status === 'upcoming');

  const handleQuickActionClick = (eventName: string) => {
    playClickSound();
    logAnalyticsEvent(eventName);
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        
        <div>
          <h2 className="text-lg font-bold mb-3">Quick Actions</h2>
          <div className="grid grid-cols-4 gap-3 text-center">
            {quickActions.map((action, index) => (
              <Dialog key={index}>
                <DialogTrigger asChild>
                  <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => handleQuickActionClick(action.eventName)}>
                    <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-background shadow-sm">
                      {action.icon}
                    </div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {action.label}
                    </p>
                  </div>
                </DialogTrigger>
                <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                   <div className="p-6">
                      <DialogHeader>
                        <DialogTitle>{action.title}</DialogTitle>
                        <DialogDescription>
                          {action.description}
                        </DialogDescription>
                      </DialogHeader>
                      {action.form}
                    </div>
                </DialogContent>
              </Dialog>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold">Live Trip Status</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/app/packages" onClick={() => logAnalyticsEvent('view_all_packages_app_home')}>View All</Link>
            </Button>
          </div>
          {isLoading ? (
            <div className="flex justify-center items-center h-48">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : liveTrips.length > 0 ? (
            <Carousel
                className="w-full"
                opts={{
                  align: 'start',
                }}
              >
                <CarouselContent className="-ml-2">
                  {liveTrips.map((trip) => (
                    <CarouselItem key={trip.id} className="pl-2 basis-11/12">
                      <LiveTripCard trip={trip} />
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 translate-x-4 bg-background/50 hover:bg-background/80" />
                <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-4 bg-background/50 hover:bg-background/80" />
              </Carousel>
            ) : (
              <p className="text-muted-foreground text-center py-8">No live trips right now.</p>
            )}
        </div>

        <div>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold">Upcoming Tours</h2>
                 <Button variant="ghost" size="sm" asChild>
                    <Link href="/app/packages" onClick={() => logAnalyticsEvent('view_all_packages_upcoming')}>View All</Link>
                </Button>
            </div>
             {isLoading ? (
              <div className="flex justify-center items-center h-48">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : upcomingTours.length > 0 ? (
              <div className="space-y-4">
                  {upcomingTours.map((tour) => (
                      <UpcomingTourCard key={tour.id} tour={tour} />
                  ))}
              </div>
            ) : (
               <p className="text-muted-foreground text-center py-8">No upcoming tours scheduled.</p>
            )}
        </div>

      </main>

      <AppBottomNavigation />
    </div>
  );
}
