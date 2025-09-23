
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Car,
  Bus,
  Ticket,
  TrainIcon,
  PlaneIcon,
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
import { differenceInDays, parse, format } from 'date-fns';
import { Progress } from '@/components/ui/progress';
import JoinTourForm from '@/components/join-tour-form';

const TrainFlightIcon = ({ className }: { className?: string }) => {
  const [showTrain, setShowTrain] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowTrain((prev) => !prev);
    }, 2000); 

    return () => clearInterval(interval);
  }, []);

  return showTrain ? <TrainIcon className={className} /> : <PlaneIcon className={className} />;
};

const quickActions = [
  {
    label: 'New Package',
    icon: <Ticket className="h-8 w-8 text-foreground" />,
    form: <CustomPackageForm />,
    title: 'Create Your Custom Package',
    description: 'Fill in the details below and we\'ll get back to you with a custom quote via WhatsApp.'
  },
  {
    label: 'Cab Book',
    icon: <Car className="h-8 w-8 text-foreground" />,
    form: <CabBookingForm />,
    title: 'Book a Cab',
    description: 'Provide your details and we will confirm your booking via WhatsApp.'
  },
  {
    label: 'Bus Book',
    icon: <Bus className="h-8 w-8 text-foreground" />,
    form: <BusBookingForm />,
    title: 'Book a Bus',
    description: 'Provide your details and we will confirm your booking via WhatsApp.'
  },
  {
    label: 'Train/Flight',
    icon: <TrainFlightIcon className="h-8 w-8 text-foreground" />,
    form: <TicketBookingForm />,
    title: 'Book Train/Flight Tickets',
    description: 'Fill in your travel details and we\'ll get back to you with the best options.'
  },
];


const upcomingTours = [
  {
    title: 'Kashmir Special Trip',
    date: 'October 15, 2024',
    totalDays: 30, 
  },
  {
    title: 'Gulmarg Snow Experience',
    date: 'November 22, 2024',
    totalDays: 45, 
  },
];


const UpcomingTourCard = ({ tour }: { tour: typeof upcomingTours[0] }) => {
  const [daysLeft, setDaysLeft] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const today = new Date();
    const tourDate = parse(tour.date, 'MMMM dd, yyyy', new Date());
    const remainingDays = differenceInDays(tourDate, today);
    
    if (remainingDays >= 0) {
      setDaysLeft(remainingDays);
      const initialDays = tour.totalDays;
      const calculatedProgress = ((initialDays - remainingDays) / initialDays) * 100;
      setProgress(calculatedProgress > 100 ? 100 : calculatedProgress);
    } else {
      setDaysLeft(0);
      setProgress(100);
    }
  }, [tour.date, tour.totalDays]);

  return (
    <Card className="overflow-hidden shadow-lg rounded-2xl w-full bg-card p-4">
      <div className="flex flex-col">
        <div>
          <h3 className="font-bold text-base">{tour.title}</h3>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
            <Calendar className="w-3 h-3" />
            Going Date: {tour.date}
          </p>
        </div>

        <div className="flex items-center gap-3 my-4">
          <Progress value={progress} className="h-2 flex-1" />
          <div className="relative flex-shrink-0">
             <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                 <div className="w-10 h-10 rounded-full bg-background/70 flex items-center justify-center">
                     <span className="text-foreground font-bold text-sm">{daysLeft}</span>
                 </div>
             </div>
             <p className="text-[10px] text-muted-foreground absolute -bottom-3 left-1/2 -translate-x-1/2 w-full text-center">Days Left</p>
          </div>
        </div>
        
        <Dialog>
            <DialogTrigger asChild>
                <Button className="w-full mt-2">
                    Join Tour
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                <div className="p-6">
                    <DialogHeader>
                        <DialogTitle>Join: {tour.title}</DialogTitle>
                        <DialogDescription>
                            Please fill in your details to join this tour. We'll contact you on WhatsApp.
                        </DialogDescription>
                    </DialogHeader>
                    <JoinTourForm tourName={tour.title} />
                </div>
            </DialogContent>
        </Dialog>

      </div>
    </Card>
  );
};


export default function AppHomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        
        <div>
          <h2 className="text-lg font-bold mb-3">Quick Actions</h2>
          <div className="grid grid-cols-4 gap-3 text-center">
            {quickActions.map((action) => (
              <Dialog key={action.label}>
                <DialogTrigger asChild>
                  <div className="flex flex-col items-center gap-2 cursor-pointer">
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
            <h2 className="text-lg font-bold">Upcoming Trips</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/app/packages">View All</Link>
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
