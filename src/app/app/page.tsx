import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Bell,
  Building,
  Calendar,
  Clock,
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

const stats = [
  { value: '1,247', label: 'Happy Customers' },
  { value: '35+', label: 'Years Experience' },
];

const quickActions = [
  { label: 'New Package', icon: MapPin, color: 'bg-blue-500', href: '#' },
  { label: 'Support', icon: PhoneCall, color: 'bg-green-500', href: '#' },
  { label: 'Reviews', icon: Star, color: 'bg-yellow-500', href: '#' },
  { label: 'Offers', icon: Ticket, color: 'bg-purple-500', href: '#' },
];

const upcomingTrips = [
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
    <div className="flex flex-col min-h-screen bg-muted/20 pb-24">
      <AppHeader />

      <main className="flex-1 p-4 md:p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="shadow-sm">
            <CardContent className="p-4 flex flex-col items-center justify-center">
              <p className="text-3xl font-bold text-primary">1,247</p>
              <p className="text-sm text-muted-foreground mt-1">
                Happy Customers
              </p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4 flex flex-col items-center justify-center">
              <p className="text-3xl font-bold text-green-500">35+</p>
              <p className="text-sm text-muted-foreground mt-1">
                Years Experience
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Quick Actions</h2>
          <div className="grid grid-cols-4 gap-3 text-center">
            {quickActions.map((action) => (
              <Link href={action.href} key={action.label}>
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white ${action.color}`}
                  >
                    <action.icon className="h-6 w-6" />
                  </div>
                  <p className="text-xs mt-2 font-medium">{action.label}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Upcoming Trips */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Upcoming Trips</h2>
            <Button variant="link" asChild>
              <Link href="#">View All</Link>
            </Button>
          </div>
          <div className="space-y-4">
            {upcomingTrips.map((trip) => (
              <Card key={trip.title} className="overflow-hidden shadow-md">
                <div className="flex">
                  <div className="relative w-1/3">
                    <Image
                      src={trip.image}
                      alt={trip.title}
                      fill
                      className="object-cover"
                      data-ai-hint="people enjoying trip"
                    />
                    {trip.badge && (
                      <div
                        className={`absolute top-2 left-2 text-white text-xs font-bold px-2 py-1 rounded-full ${trip.badgeColor}`}
                      >
                        {trip.badge}
                      </div>
                    )}
                  </div>
                  <div className="w-2/3 p-4">
                    <h3 className="font-bold text-md mb-2">{trip.title}</h3>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2" />
                        <span>{trip.date}</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        <span>{trip.duration}</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-2" />
                        <span>{trip.seats}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-3">
                      <p className="text-lg font-bold text-primary">
                        {trip.price}
                      </p>
                      <Button size="sm">Book Now</Button>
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
