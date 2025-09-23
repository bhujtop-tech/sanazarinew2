
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Car,
  Bus,
  Ticket,
  User,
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

const TrainFlightIcon = ({ className }: { className?: string }) => {
  const [showTrain, setShowTrain] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowTrain((prev) => !prev);
    }, 2000); // Toggles every 2 seconds

    return () => clearInterval(interval);
  }, []);

  return showTrain ? <TrainIcon className={className} /> : <PlaneIcon className={className} />;
};


const quickActions = [
  {
    label: 'New Package',
    icon: MapPin,
    color: 'bg-blue-100 dark:bg-blue-900/30',
    iconColor: 'text-blue-600 dark:text-blue-400',
    form: <CustomPackageForm />,
    title: 'Create Your Custom Package',
    description: 'Fill in the details below and we\'ll get back to you with a custom quote via WhatsApp.'
  },
  {
    label: 'Cab Book',
    icon: Car,
    color: 'bg-green-100 dark:bg-green-900/30',
    iconColor: 'text-green-600 dark:text-green-400',
    form: <CabBookingForm />,
    title: 'Book a Cab',
    description: 'Provide your details and we will confirm your booking via WhatsApp.'
  },
  {
    label: 'Bus Book',
    icon: Bus,
    color: 'bg-yellow-100 dark:bg-yellow-900/30',
    iconColor: 'text-yellow-600 dark:text-yellow-400',
    form: <BusBookingForm />,
    title: 'Book a Bus',
    description: 'Provide your details and we will confirm your booking via WhatsApp.'
  },
  {
    label: 'Train/Flight',
    icon: TrainFlightIcon,
    color: 'bg-purple-100 dark:bg-purple-900/30',
    iconColor: 'text-purple-600 dark:text-purple-400',
    form: <TicketBookingForm />,
    title: 'Book Train/Flight Tickets',
    description: 'Fill in your travel details and we\'ll get back to you with the best options.'
  },
];

const upcomingTours = [
  {
    title: 'Kashmir Special Trip',
    image:
      'https://images.pexels.com/photos/1631677/pexels-photo-1631677.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    date: 'October 15, 2024',
    duration: '5 Days / 6 Nights',
    seats: '12 Seats Available',
    price: '₹13,499',
    badge: 'Filling Fast',
    badgeColor: 'bg-red-500',
  },
  {
    title: 'Gulmarg Snow Experience',
    image:
      'https://images.pexels.com/photos/1583207/pexels-photo-1583207.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    date: 'October 22, 2024',
    duration: '3 Days / 4 Nights',
    seats: '8 Seats Available',
    price: '₹9,999',
    badge: 'New',
    badgeColor: 'bg-blue-500',
  },
];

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
                        className={`w-16 h-16 flex items-center justify-center rounded-2xl ${action.color}`}
                      >
                        <action.icon className={`w-7 h-7 ${action.iconColor}`} />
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
                      className={`w-16 h-16 flex items-center justify-center rounded-2xl ${action.color}`}
                    >
                      <action.icon className={`w-7 h-7 ${action.iconColor}`} />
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
            {upcomingTours.map((tour) => (
              <Card
                key={tour.title}
                className="overflow-hidden shadow-lg rounded-2xl w-full bg-card p-4"
              >
                <div className="flex gap-4">
                  <div className="relative w-24 h-24 shrink-0">
                    <Image
                      src={tour.image}
                      alt={tour.title}
                      fill
                      className="object-cover rounded-xl"
                      data-ai-hint="tourist destination"
                    />
                    {tour.badge && (
                      <div
                        className={`absolute top-1 left-1 text-white text-[10px] font-bold px-2 py-0.5 rounded-full ${tour.badgeColor}`}
                      >
                        {tour.badge}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col">
                    <h3 className="font-bold text-base mb-2">{tour.title}</h3>
                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-2" />
                        <span>{tour.date}</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-2" />
                        <span>{tour.duration}</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="w-3.5 h-3.5 mr-2" />
                        <span>{tour.seats}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-auto pt-2">
                      <p className="text-lg font-bold text-primary">
                        {tour.price}
                      </p>
                      <Button
                        size="sm"
                        className="rounded-lg h-8 px-4 text-xs"
                      >
                        Book Now
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </main>

      <AppBottomNavigation />
    </div>
  );
}
