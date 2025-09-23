
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Calendar, Clock, Users } from 'lucide-react';
import Image from 'next/image';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';

const upcomingTours = [
  {
    title: 'Kashmir Special Trip',
    image:
      'https://images.pexels.com/photos/1631677/pexels-photo-1631677.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    date: 'October 15, 2024',
    duration: '5 Days / 6 Nights',
    seats: '12 Seats Available',
    price: '₹13,499',
  },
  {
    title: 'Gulmarg Snow Experience',
    image:
      'https://images.pexels.com/photos/1583207/pexels-photo-1583207.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    date: 'October 22, 2024',
    duration: '3 Days / 4 Nights',
    seats: '8 Seats Available',
    price: '₹9,999',
  },
  {
    title: 'Leh-Ladakh Adventure',
    image:
      'https://images.pexels.com/photos/1660995/pexels-photo-1660995.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    date: 'November 5, 2024',
    duration: '7 Days / 8 Nights',
    seats: '10 Seats Available',
    price: '₹19,999',
  },
];

export default function AppHomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div>
          <h2 className="text-xl font-bold mb-4">Upcoming Tours</h2>
          <div className="space-y-4">
            {upcomingTours.map((tour) => (
              <Card
                key={tour.title}
                className="overflow-hidden shadow-sm rounded-2xl"
              >
                <div className="flex">
                  <div className="relative w-1/3">
                    <Image
                      src={tour.image}
                      alt={tour.title}
                      fill
                      className="object-cover"
                      data-ai-hint="tourist destination"
                    />
                  </div>
                  <div className="w-2/3 p-4">
                    <h3 className="font-bold text-md mb-2">{tour.title}</h3>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2" />
                        <span>{tour.date}</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        <span>{tour.duration}</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-2" />
                        <span>{tour.seats}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-3">
                      <p className="text-lg font-bold text-primary">
                        {tour.price}
                      </p>
                      <Button size="sm">Details</Button>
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
