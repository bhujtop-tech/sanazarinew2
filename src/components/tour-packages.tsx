import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const tourPackages = [
  {
    id: 1,
    title: 'Mystical Manali Trip',
    price: '₹15,999',
    seed: '11',
    imageHint: 'manali mountains',
    description: 'Explore the serene valleys and snow-capped peaks of Manali.',
  },
  {
    id: 2,
    title: 'Royal Rajasthan Tour',
    price: '₹18,499',
    seed: '12',
    imageHint: 'rajasthan palace',
    description: 'Experience the royal heritage and vibrant culture of Rajasthan.',
  },
  {
    id: 3,
    title: 'Adventurous Ladakh Expedition',
    price: '₹25,000',
    seed: '13',
    imageHint: 'ladakh bike',
    description: 'A thrilling bike expedition through the high passes of Ladakh.',
  },
  {
    id: 4,
    title: 'Goa Beach Paradise',
    price: '₹12,500',
    seed: '14',
    imageHint: 'goa beach',
    description: 'Relax on the sandy beaches and enjoy the vibrant nightlife of Goa.',
  },
];

export default function TourPackages() {
  return (
    <section className="w-full py-12 md:py-16 lg:py-20 bg-muted/40">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Featured Tour Packages</h2>
            <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Explore our handpicked selection of tours that promise an unforgettable experience.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          {tourPackages.map((pkg) => (
            <Card key={pkg.id} className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col rounded-2xl">
              <div className="relative">
                <Image
                  src={`https://picsum.photos/seed/${pkg.seed}/600/400`}
                  alt={pkg.title}
                  width={600}
                  height={400}
                  className="object-cover w-full h-48 rounded-t-2xl"
                  data-ai-hint={pkg.imageHint}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent rounded-t-2xl"></div>
                 <div className="absolute bottom-4 left-4 text-white">
                  <h3 className="font-bold text-lg">{pkg.title}</h3>
                </div>
                <div className="absolute bottom-4 right-4">
                  <Button variant="secondary" className="rounded-lg">Book Now</Button>
                </div>
              </div>
              <div className="p-4 bg-card flex flex-col flex-grow">
                <p className="text-sm text-muted-foreground flex-grow">{pkg.description}</p>
                <div className="mt-4 flex justify-between items-center">
                  <p className="text-xl font-bold text-primary">{pkg.price}</p>
                  <span className="text-sm text-muted-foreground">per person</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
