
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
                className="overflow-hidden shadow-lg rounded-2xl w-full"
              >
                <div className="relative">
                  <Image
                    src={tour.image}
                    alt={tour.title}
                    width={600}
                    height={400}
                    className="object-cover w-full h-48"
                    data-ai-hint="tourist destination"
                  />
                </div>
                <div className="p-4 bg-card">
                  <h3 className="font-bold text-lg mb-2">{tour.title}</h3>
                  <div className="space-y-2 text-sm text-muted-foreground">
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
                  <div className="flex justify-between items-center mt-4">
                    <p className="text-xl font-bold text-primary">
                      {tour.price}
                    </p>
                    <Button size="default" className="rounded-lg">Details</Button>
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
