import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Bell,
  Building,
  Calendar,
  Camera,
  Clock,
  Cloud,
  Home,
  MapPin,
  Package,
  PhoneCall,
  Settings,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

const ongoingTrips = [
  {
    title: 'Kashmir Explorer Group',
    location: 'Gulmarg',
    day: 'Day 3 of 6',
    progress: 50,
    people: 15,
    photos: 48,
    nextStop: 'Pahalgam',
    image:
      'https://images.pexels.com/photos/1631677/pexels-photo-1631677.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
  },
  {
    title: 'Family Holiday Batch',
    location: 'Srinagar',
    day: 'Day 1 of 5',
    progress: 20,
    people: 8,
    photos: 12,
    nextStop: 'Sonamarg',
    image:
      'https://images.pexels.com/photos/1583207/pexels-photo-1583207.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
  },
];

export default function AppHomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />

      <main className="flex-1 p-4 md:p-6 space-y-8">
        {/* Ongoing Trips */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Ongoing Trips</h2>
            <Badge variant="outline" className="text-green-600 border-green-600">
              Live
            </Badge>
          </div>
          <div className="space-y-4">
            {ongoingTrips.map((trip) => (
              <Card
                key={trip.title}
                className="overflow-hidden shadow-sm rounded-2xl"
              >
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-center gap-4">
                    <Image
                      src={trip.image}
                      alt={trip.title}
                      width={80}
                      height={80}
                      className="rounded-xl object-cover aspect-square"
                      data-ai-hint="people enjoying trip"
                    />
                    <div className="w-full">
                      <h3 className="font-bold text-md">{trip.title}</h3>
                      <div className="flex items-center text-sm text-muted-foreground mt-1">
                        <MapPin className="w-4 h-4 mr-1" />
                        <span>{trip.location}</span>
                        <Badge variant="secondary" className="ml-2">
                          {trip.day}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <p className="text-sm font-medium">Trip Progress</p>
                      <p className="text-sm font-bold">{trip.progress}%</p>
                    </div>
                    <Progress value={trip.progress} className="h-2" />
                  </div>
                  <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        <span>{trip.people}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Camera className="w-4 h-4" />
                        <span>{trip.photos}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      <span>Next: {trip.nextStop}</span>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full">
                    View Live Updates
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Kashmir Weather */}
        <div>
          <h2 className="text-xl font-bold mb-4">Kashmir Weather</h2>
          <Card className="shadow-sm rounded-2xl">
            <CardContent className="p-6 flex justify-between items-center">
              <div>
                <p className="font-semibold">Srinagar, Kashmir</p>
                <p className="text-4xl font-bold mt-1">18°C</p>
                <p className="text-muted-foreground">Partly Cloudy</p>
              </div>
              <Cloud className="w-16 h-16 text-blue-400" />
            </CardContent>
          </Card>
        </div>
      </main>

      <AppBottomNavigation />
    </div>
  );
}
