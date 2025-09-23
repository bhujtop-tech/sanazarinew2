
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Car,
  Bus,
  User,
  TrainIcon,
  PlaneIcon,
  Ticket,
  Users,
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
    icon: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEho7U_JpAOZWBwnxT73v_F9J3x-C-aG3Zb6yHw3aQ1a6-T92-vWbB1_fW1R1k-D1w_x9-y3V4lS5bC-P6G2zB3a2F0mY3a9Z6Z9Z7w5B4c3X2V1Y0_A-b1c2d3/s1600/new-package.png',
    form: <CustomPackageForm />,
    title: 'Create Your Custom Package',
    description: 'Fill in the details below and we\'ll get back to you with a custom quote via WhatsApp.'
  },
  {
    label: 'Cab Book',
    icon: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh8i6v5R8s7t9Y0X_v2M4W5d6H7f8G9j0K_l1M2n3O4p5Q6r7S8t9U-v1W2x3Y4z5_a6B7c8d9e0f/s1600/cab-booking.png',
    form: <CabBookingForm />,
    title: 'Book a Cab',
    description: 'Provide your details and we will confirm your booking via WhatsApp.'
  },
  {
    label: 'Bus Book',
    icon: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg4o3X2p5q7r8s9t0u_v1w2x3y4z5a6b7c8d9e0f1g2h3i4j5k-l1m2n3o4p5q6r7s8t9u0v/s1600/bus-booking.png',
    form: <BusBookingForm />,
    title: 'Book a Bus',
    description: 'Provide your details and we will confirm your booking via WhatsApp.'
  },
  {
    label: 'Train/Flight',
    icon: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi2j4k6l8m0n2p_q4r6s8t0u2v4w6x8y0z-a2b4c6d8e0f1g3h5i7j9k1l3m5n7o9p0/s1600/ticket-booking.png',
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
             <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                 <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                     <span className="text-primary font-bold text-sm">{daysLeft}</span>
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
            {quickActions.map((action) =>
              action.form ? (
                <Dialog key={action.label}>
                  <DialogTrigger asChild>
                    <div className="flex flex-col items-center gap-2 cursor-pointer">
                      <div
                        className={'w-16 h-16 flex items-center justify-center rounded-2xl bg-background shadow-sm'}
                      >
                         <Image src={action.icon} alt={action.label} width={32} height={32} />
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
              ) : (
                <div key={action.label}>
                  <Link href={'#'} className="flex flex-col items-center gap-2">
                    <div
                      className={'w-16 h-16 flex items-center justify-center rounded-2xl bg-background shadow-sm'}
                    >
                      <Image src={action.icon} alt={action.label} width={32} height={32} />
                    </div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {action.label}
                    </p>
                  </Link>
                </div>
              )
            )}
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

    