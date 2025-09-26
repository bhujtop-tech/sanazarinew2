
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
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import CustomPackageForm from '@/components/custom-package-form';
import CabBookingForm from '@/components/cab-booking-form';
import BusBookingForm from '@/components/bus-booking-form';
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

const quickActions = [
  {
    label: 'New Package',
    icon: <Plus className="h-8 w-8 text-foreground" />,
    form: <CustomPackageForm />,
    title: 'Create Your Custom Package',
    description: 'Fill in the details below and we\'ll get back to you with a custom quote via WhatsApp.',
    eventName: 'quick_action_new_package'
  },
  {
    label: 'Cab Book',
    icon: <Car className="h-8 w-8 text-foreground" />,
    form: <CabBookingForm />,
    title: 'Book a Cab',
    description: 'Provide your details and we will confirm your booking via WhatsApp.',
    eventName: 'quick_action_cab_book'
  },
  {
    label: 'Bus Book',
    icon: <Bus className="h-8 w-8 text-foreground" />,
    form: <BusBookingForm />,
    title: 'Book a Bus',
    description: 'Provide your details and we will confirm your booking via WhatsApp.',
    eventName: 'quick_action_bus_book'
  },
  {
    label: 'Train/Flight',
    icon: <TrainFlightIcon />,
    form: <TicketBookingForm />,
    title: 'Book Train/Flight Tickets',
    description: 'Fill in your travel details and we\'ll get back to you with the best options.',
    eventName: 'quick_action_ticket_book'
  },
];

const liveTrips = [
  {
    title: 'Kashmir Explorer Group',
    image: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiPs4afb8fpgP_fiUKrCmD5Rzk1P5ohCne4Z5M2314amQthyLWepuHQgfKg6CQL0IjsBKfowm-crT_jRPgtYd6JtT5CFj7Hop5wfuk1Z1kZGC5e6WSSMpj1I2G1w1tmOwzTA6qB5E49ZkiciOPSbEHt0w0H580ZyZMx8AehbQGvQTPKV1tgKE1fYXeRLy4/s320/10.jpg',
    currentLocation: 'Gulmarg',
    currentDay: 3,
    totalDays: 6,
    progress: 50,
    participants: 15,
    nextLocation: 'Pahalgam',
    instagramReelUrl: 'https://www.instagram.com/reel/C5_8_8_8_8_/',
  },
  {
    title: 'Himalayan Adventure',
    image: 'https://images.pexels.com/photos/7846473/pexels-photo-7846473.jpeg',
    currentLocation: 'Manali',
    currentDay: 2,
    totalDays: 5,
    progress: 40,
    participants: 12,
    nextLocation: 'Solang Valley',
    instagramReelUrl: 'https://www.instagram.com/reel/C5_8_8_8_8_/',
  },
];

const upcomingTours = [
    {
        name: "Monsoon Special: Lonavala",
        subtitle: "Misty Hills Getaway",
        image: "https://images.pexels.com/photos/27877683/pexels-photo-27877683.jpeg",
        startDate: "2024-08-20",
        totalSeats: 20,
        bookedSeats: 8,
        icon: "MountainSnow" as const
    },
    {
        name: "Goa Beach Party",
        subtitle: "Sun, Sand & Fun",
        image: "https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg",
        startDate: "2024-09-15",
        totalSeats: 25,
        bookedSeats: 18,
        icon: "Users" as const
    }
];


const LiveTripCard = ({ trip }: { trip: typeof liveTrips[0] }) => {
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
            <p className="text-sm font-bold">{trip.progress}%</p>
          </div>
          <Progress value={trip.progress} className="h-2" />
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
        <Button variant="outline" className="w-full" asChild onClick={() => logAnalyticsEvent('view_live_updates', { trip_title: trip.title })}>
            <Link href={trip.instagramReelUrl} target="_blank">
                View Live Updates
            </Link>
        </Button>

      </div>
    </Card>
  );
};


export default function AppHomePage() {
  const { playClickSound } = useSound();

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
           <Carousel
              className="w-full"
              opts={{
                align: 'start',
              }}
            >
              <CarouselContent className="-ml-2">
                {liveTrips.map((trip, index) => (
                  <CarouselItem key={index} className="pl-2 basis-11/12">
                     <LiveTripCard trip={trip} />
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 translate-x-4 bg-background/50 hover:bg-background/80" />
              <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-4 bg-background/50 hover:bg-background/80" />
            </Carousel>
        </div>

        <div>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold">Upcoming Tours</h2>
                 <Button variant="ghost" size="sm" asChild>
                    <Link href="/app/packages" onClick={() => logAnalyticsEvent('view_all_packages_upcoming')}>View All</Link>
                </Button>
            </div>
            <div className="space-y-4">
                {upcomingTours.map((tour, index) => (
                    <UpcomingTourCard key={index} tour={tour} />
                ))}
            </div>
        </div>

      </main>

      <AppBottomNavigation />
    </div>
  );
}

    

    