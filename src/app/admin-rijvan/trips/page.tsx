
'use client';

import * as React from 'react';
import Image from 'next/image';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, MoreVertical, Trash2, Edit, Clock, MapPin } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import TripForm from '@/components/admin/trip-form';
import { Progress } from '@/components/ui/progress';

// Dummy data, will be replaced with Firebase data
const allTrips = [
  {
    id: '1',
    title: 'Kashmir Explorer Group',
    image: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiPs4afb8fpgP_fiUKrCmD5Rzk1P5ohCne4Z5M2314amQthyLWepuHQgfKg6CQL0IjsBKfowm-crT_jRPgtYd6JtT5CFj7Hop5wfuk1Z1kZGC5e6WSSMpj1I2G1w1tmOwzTA6qB5E49ZkiciOPSbEHt0w0H580ZyZMx8AehbQGvQTPKV1tgKE1fYXeRLy4/s320/10.jpg',
    currentLocation: 'Gulmarg',
    nextLocation: 'Pahalgam',
    currentDay: 3,
    totalDays: 6,
    participants: 15,
    status: 'live',
    instagramReelUrl: 'https://www.instagram.com/reel/C5_8_8_8_8_/',
  },
  {
    id: '2',
    title: 'Himalayan Adventure',
    image: 'https://images.pexels.com/photos/7846473/pexels-photo-7846473.jpeg',
    currentLocation: 'Manali',
    nextLocation: 'Solang Valley',
    currentDay: 2,
    totalDays: 5,
    participants: 12,
    status: 'live',
    instagramReelUrl: 'https://www.instagram.com/reel/C5_8_8_8_8_/',
  },
  {
    id: '3',
    title: 'Goa Beach Paradise',
    image: 'https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg',
    currentLocation: 'Panjim (Departure)',
    nextLocation: 'N/A',
    currentDay: 4,
    totalDays: 4,
    participants: 20,
    status: 'completed', // For demonstration
    instagramReelUrl: '',
  },
  {
    id: '4',
    title: 'Rajasthan Royal Tour',
    image: 'https://images.pexels.com/photos/356844/pexels-photo-356844.jpeg',
    currentLocation: 'Jaipur',
    nextLocation: 'Jodhpur',
    currentDay: 0,
    totalDays: 7,
    participants: 10,
    status: 'upcoming',
    instagramReelUrl: '',
  },
];

const liveTrips = allTrips.filter(trip => trip.status === 'live');
const upcomingTrips = allTrips.filter(trip => trip.status === 'upcoming');

const TripCard = ({ trip }: { trip: (typeof allTrips)[0] }) => {
  const progress = (trip.currentDay / trip.totalDays) * 100;
  return(
  <Card className="w-full">
    <CardHeader>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Image
            src={trip.image}
            alt={trip.title}
            width={64}
            height={64}
            className="rounded-lg object-cover w-16 h-16"
          />
          <div>
            <CardTitle>{trip.title}</CardTitle>
            <CardDescription>
              {trip.participants} participants
            </CardDescription>
          </div>
        </div>
        <Dialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DialogTrigger asChild>
                <DropdownMenuItem>
                  <Edit className="mr-2 h-4 w-4" />
                  <span>Edit</span>
                </DropdownMenuItem>
              </DialogTrigger>
              <DropdownMenuItem className="text-red-500">
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
             <div className="p-6">
                <DialogHeader>
                  <DialogTitle>Edit Trip</DialogTitle>
                  <DialogDescription>
                    Update the details for the "{trip.title}" trip.
                  </DialogDescription>
                </DialogHeader>
                <TripForm initialData={trip} />
              </div>
          </DialogContent>
        </Dialog>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between items-center mb-1 text-sm text-muted-foreground">
            <p>Trip Progress</p>
            <p className="font-bold">{Math.round(progress)}%</p>
          </div>
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between items-center mt-1 text-xs text-muted-foreground">
            <span>Day {trip.currentDay}</span>
            <span>Day {trip.totalDays}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-foreground">{trip.currentLocation}</p>
                <p>Current Location</p>
              </div>
            </div>
             <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                    <p className="font-medium text-foreground">{trip.nextLocation}</p>
                    <p>Next Location</p>
                </div>
            </div>
        </div>
        
        <div className="flex items-center text-sm text-muted-foreground pt-2">
          Status: <Badge variant={trip.status === 'live' ? 'default' : 'secondary'} className="ml-2">{trip.status}</Badge>
        </div>
    </CardContent>
  </Card>
)};

export default function AdminTripsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Manage Trips</h1>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Trip
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
               <div className="p-6">
                  <DialogHeader>
                    <DialogTitle>Add a New Trip</DialogTitle>
                    <DialogDescription>
                      Fill in the details below to create a new trip.
                    </DialogDescription>
                  </DialogHeader>
                  <TripForm />
                </div>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="live" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="live">Live Trips</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming Trips</TabsTrigger>
          </TabsList>
          <TabsContent value="live">
            <div className="space-y-4 pt-4">
              {liveTrips.length > 0 ? (
                liveTrips.map(trip => <TripCard key={trip.id} trip={trip} />)
              ) : (
                <p className="text-muted-foreground text-center py-8">No live trips currently.</p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="upcoming">
             <div className="space-y-4 pt-4">
              {upcomingTrips.length > 0 ? (
                upcomingTrips.map(trip => <TripCard key={trip.id} trip={trip} />)
              ) : (
                 <p className="text-muted-foreground text-center py-8">No upcoming trips scheduled.</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
