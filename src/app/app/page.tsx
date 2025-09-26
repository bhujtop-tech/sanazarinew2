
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
  BusFront,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import CustomPackageForm from '@/components/custom-package-form';
import CabBookingForm from '@/components/cab-booking-form';
import BusBookingForm from '@/components/bus-booking-form';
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
    id: 'custom-package',
    label: 'Custom\u00A0Package',
    icon: <Plus className="h-8 w-8 text-foreground" />,
    dialogContent: (
        <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
            <div className="p-6">
                <DialogHeader>
                    <DialogTitle>Create Your Custom Package</DialogTitle>
                    <DialogDescription>Fill in the details below and we'll get back to you with a custom quote via WhatsApp.</DialogDescription>
                </DialogHeader>
                <CustomPackageForm />
            </div>
        </DialogContent>
    ),
    eventName: 'quick_action_new_package'
  },
  {
    id: 'cab-bus',
    label: 'Cab/Bus',
    icon: <CabBusIcon />,
    isNested: true,
    eventName: 'quick_action_cab_bus_open'
  },
  {
    id: 'hotel-book',
    label: 'Hotel Book',
    icon: <BedDouble className="h-8 w-8 text-foreground" />,
    dialogContent: (
        <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
           <div className="p-6">
              <DialogHeader>
                <DialogTitle>Book a Hotel</DialogTitle>
                <DialogDescription>Provide your details and we will find the best hotels for you.</DialogDescription>
              </DialogHeader>
              <HotelBookingForm />
            </div>
        </DialogContent>
    ),
    eventName: 'quick_action_hotel_book'
  },
  {
    id: 'train-flight',
    label: 'Train/Flight',
    icon: <TrainFlightIcon />,
    dialogContent: (
        <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
           <div className="p-6">
              <DialogHeader>
                <DialogTitle>Book Train/Flight Tickets</DialogTitle>
                <DialogDescription>Fill in your travel details and we'll get back to you with the best options.</DialogDescription>
              </DialogHeader>
              <TicketBookingForm />
            </div>
        </DialogContent>
    ),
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
  const [openDialogs, setOpenDialogs] = useState<Record<string, boolean>>({});
  
  // State for the active user counter
  const initialUsers = Math.floor(Math.random() * (262 - 10 + 1)) + 10;
  const [activeUsers, setActiveUsers] = useState<number>(initialUsers);
  const [targetUsers, setTargetUsers] = useState<number>(initialUsers);

  // Effect to set a new target for the counter every 5 seconds
  useEffect(() => {
    const targetInterval = setInterval(() => {
      const probability = Math.random();
      let newTarget;
      if (probability < 0.8) { // 80% chance for 11-137
        newTarget = Math.floor(Math.random() * (137 - 11 + 1)) + 11;
      } else { // 20% chance for 137-262
        newTarget = Math.floor(Math.random() * (262 - 137 + 1)) + 137;
      }
      setTargetUsers(newTarget);
    }, 5000); // Set a new target every 5 seconds

    return () => clearInterval(targetInterval);
  }, []);
  
  // Effect to smoothly animate towards the target number
  useEffect(() => {
    const animationInterval = setInterval(() => {
      setActiveUsers(currentUsers => {
        if (currentUsers < targetUsers) {
          const increment = Math.floor(Math.random() * 5) + 1;
          return Math.min(currentUsers + increment, targetUsers);
        }
        if (currentUsers > targetUsers) {
          const decrement = Math.floor(Math.random() * 5) + 1;
          return Math.max(currentUsers - decrement, targetUsers);
        }
        return currentUsers; // Already at target
      });
    }, 150); // Update display every 150ms

    return () => clearInterval(animationInterval);
  }, [targetUsers]);


  const handleDialogOpenChange = (dialogId: string, open: boolean) => {
    setOpenDialogs(prev => ({ ...prev, [dialogId]: open }));
  };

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
  
  const cabBusOptions = [
    { 
        id: 'book-cab',
        label: 'Book Cab', 
        icon: <Car className="h-8 w-8 text-foreground" />,
        form: <CabBookingForm />,
        title: 'Book a Cab',
        description: 'Provide your trip details to book a cab.',
        eventName: 'quick_action_cab_book_option'
    },
    { 
        id: 'bus-ticket',
        label: 'Bus Ticket', 
        icon: <Ticket className="h-8 w-8 text-foreground" />,
        form: <TicketBookingForm ticketType="bus" />,
        title: 'Book a Bus Ticket',
        description: 'Fill in your journey details to book bus tickets.',
        eventName: 'quick_action_bus_ticket_option'
    },
    { 
        id: 'rent-bus',
        label: 'Rent Full Bus', 
        icon: <BusFront className="h-8 w-8 text-foreground" />,
        form: <BusBookingForm />,
        title: 'Rent a Full Bus',
        description: 'Provide details for renting a complete bus for your group.',
        eventName: 'quick_action_rent_bus_option'
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-bold">Quick Actions</h2>
            {activeUsers !== null && (
              <div className="flex items-center gap-1.5 text-xs bg-green-100/80 text-green-800 dark:bg-green-900/50 dark:text-green-300 font-medium px-2 py-1 rounded-full">
                <Zap className="w-3 h-3 fill-current" />
                Active Now ({activeUsers})
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-3 text-center">
            {quickActions.map((action) => (
              <Dialog key={action.id} open={openDialogs[action.id] || false} onOpenChange={(open) => handleDialogOpenChange(action.id, open)}>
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
                {action.isNested ? (
                    <DialogContent className="max-w-md w-[90%] rounded-2xl p-0">
                        <div className="p-6">
                            <DialogHeader>
                                <DialogTitle>Cab & Bus Booking</DialogTitle>
                                <DialogDescription>Please select a booking option below.</DialogDescription>
                            </DialogHeader>
                            <div className="grid grid-cols-3 gap-4 py-4 text-center">
                                {cabBusOptions.map(option => (
                                    <Dialog key={option.id} open={openDialogs[option.id] || false} onOpenChange={(open) => handleDialogOpenChange(option.id, open)}>
                                        <DialogTrigger asChild>
                                            <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => handleQuickActionClick(option.eventName)}>
                                                <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-muted shadow-sm">
                                                    {option.icon}
                                                </div>
                                                <p className="text-xs font-medium text-muted-foreground">{option.label}</p>
                                            </div>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                                            <div className="p-6">
                                                <DialogHeader>
                                                    <DialogTitle>{option.title}</DialogTitle>
                                                    <DialogDescription>{option.description}</DialogDescription>
                                                </DialogHeader>
                                                {option.form}
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                ))}
                            </div>
                            <DialogClose asChild>
                                <button className="hidden" onClick={() => handleDialogOpenChange(action.id, false)} />
                            </DialogClose>
                        </div>
                    </DialogContent>
                ) : (
                    action.dialogContent
                )}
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
                <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 bg-background/50 hover:bg-background/80" />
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
