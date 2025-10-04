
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
import { PlusCircle, MoreVertical, Trash2, Edit, Clock, MapPin, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import TripForm from '@/components/admin/trip-form';
import { Progress } from '@/components/ui/progress';
import { Trip, deleteTrip } from '@/lib/firebase/trips';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { transformGoogleDriveUrl } from '@/lib/utils';


const TripCard = ({ trip, onTripDeleted }: { trip: Trip, onTripDeleted: () => void }) => {
  const { toast } = useToast();
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  const progress = (trip.currentDay / trip.totalDays) * 100;

  const handleDelete = async () => {
    try {
      await deleteTrip(trip.id);
      toast({
        title: 'Trip Deleted',
        description: `"${trip.title}" has been successfully deleted.`,
      });
      onTripDeleted(); // This might not be needed with onSnapshot but can stay for immediate UI feedback
    } catch (error) {
      toast({
        title: 'Error Deleting Trip',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return(
  <Card className="w-full">
    <CardHeader className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image
            src={transformGoogleDriveUrl(trip.image)}
            alt={trip.title}
            width={56}
            height={56}
            className="rounded-lg object-cover w-14 h-14"
          />
          <div className="space-y-1">
            <CardTitle className="text-base">{trip.title}</CardTitle>
            <CardDescription className="text-xs">
              {trip.status === 'live' ? `${trip.participants} participants` : `Starts: ${trip.startDate}`}
            </CardDescription>
          </div>
        </div>
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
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
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-500">
                    <Trash2 className="mr-2 h-4 w-4" />
                    <span>Delete</span>
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the trip "{trip.title}".
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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
                <TripForm initialData={trip} onTripSaved={() => setIsEditDialogOpen(false)} />
              </div>
          </DialogContent>
        </Dialog>
      </div>
    </CardHeader>
    <CardContent className="p-4 pt-0 space-y-3">
        {trip.status === 'live' && (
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
        )}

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
          Status: <Badge variant={trip.status === 'live' ? 'default' : (trip.status === 'completed' ? 'destructive' : 'secondary')} className="ml-2">{trip.status}</Badge>
        </div>
    </CardContent>
  </Card>
)};

export default function AdminTripsPage() {
  const [trips, setTrips] = React.useState<Trip[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

  React.useEffect(() => {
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

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const handleTripSaved = () => {
    setIsAddDialogOpen(false);
  };
  
  const liveTrips = trips.filter(trip => trip.status === 'live');
  const upcomingTrips = trips.filter(trip => trip.status === 'upcoming');
  const completedTrips = trips.filter(trip => trip.status === 'completed');

  const renderTripList = (trips: Trip[], type: 'live' | 'upcoming' | 'completed') => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (trips.length > 0) {
      return trips.map(trip => <TripCard key={trip.id} trip={trip} onTripDeleted={() => {}}/>)
    }
    return <p className="text-muted-foreground text-center py-8">No {type} trips currently.</p>
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Manage Trips</h1>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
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
                  <TripForm onTripSaved={handleTripSaved} />
                </div>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="live" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="live">Live</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>
          <TabsContent value="live">
            <div className="space-y-4 pt-4">
              {renderTripList(liveTrips, 'live')}
            </div>
          </TabsContent>
          <TabsContent value="upcoming">
             <div className="space-y-4 pt-4">
              {renderTripList(upcomingTrips, 'upcoming')}
            </div>
          </TabsContent>
           <TabsContent value="completed">
             <div className="space-y-4 pt-4">
              {renderTripList(completedTrips, 'completed')}
            </div>
          </TabsContent>
        </Tabs>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
