
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar, Clock, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Badge } from '@/components/ui/badge';

const tourPackages = [
  {
    title: 'Kashmir Special Trip',
    image:
      'https://images.pexels.com/photos/1631677/pexels-photo-1631677.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    date: 'October 15, 2024',
    duration: '5 Days / 6 Nights',
    seats: '12 Seats Available',
    price: '₹13,499',
    badge: 'Filling Fast',
    badgeColor: 'bg-red-500 text-white',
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
    badgeColor: 'bg-blue-500 text-white',
  },
  {
    name: 'Himachal Tour',
    subtitle: 'Shimla, Kullu & Manali',
    duration: '5N / 6D',
    price: '₹14,399',
    image: 'https://images.pexels.com/photos/7846473/pexels-photo-7846473.jpeg',
    badge: '25% OFF',
    badgeColor: 'bg-green-500 text-white',
  },
  {
    name: 'Goa Tour',
    subtitle: 'Queen of Beaches',
    duration: '3N / 4D',
    price: '₹6,999',
    image: 'https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg',
    badge: '30% OFF',
    badgeColor: 'bg-green-500 text-white',
  },
];


export default function PackagesPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1 p-4 md:p-6">
        <h1 className="text-2xl font-bold mb-6">Our Packages</h1>
        <div className="space-y-4">
          {tourPackages.map((trip) => (
            <Card
              key={trip.title || trip.name}
              className="overflow-hidden shadow-sm rounded-2xl"
            >
              <div className="flex">
                <div className="relative w-1/3">
                  <Image
                    src={trip.image}
                    alt={trip.title || trip.name}
                    fill
                    className="object-cover"
                    data-ai-hint="tourist destination"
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
                  <h3 className="font-bold text-md mb-2">
                    {trip.title || trip.name}
                  </h3>
                   <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        <span>{trip.duration}</span>
                      </div>
                      {trip.date && (
                         <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-2" />
                            <span>{trip.date}</span>
                         </div>
                      )}
                      {trip.seats && (
                        <div className="flex items-center">
                            <Users className="w-4 h-4 mr-2" />
                            <span>{trip.seats}</span>
                        </div>
                      )}
                  </div>
                  <div className="flex justify-between items-center mt-3">
                    <p className="text-lg font-bold text-primary">
                      {trip.price}
                    </p>
                    <Button size="sm">Details</Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </main>
      <AppBottomNavigation />
    </div>
  );
}
