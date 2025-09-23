import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Check, CheckCircle2, X, XCircle, Clock, Users, IndianRupee, Star, Hotel, Car, UtensilsCross, Ticket, Mountain, Ship } from 'lucide-react';


export default function TourPackages() {
  return (
    <section className="w-full py-12 md:py-16 lg:py-20 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center mb-12">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              Featured Tour Package
            </h2>
            <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Discover one of the most beautiful destinations in the world.
            </p>
          </div>
        </div>

        <Card className="max-w-lg mx-auto shadow-xl rounded-3xl bg-card border-none overflow-hidden">
          <div className="relative h-[500px]">
            <div className="absolute top-4 right-4 bg-green-500/50 backdrop-blur-sm text-white text-sm font-bold px-3 py-1 rounded-full z-10">
              33% Off
            </div>
            <Image
              src={`https://preview--sanzariv2-00.lovable.app/lovable-uploads/2c80e0d4-9352-4cd2-9edb-fb3188faa641.png`}
              alt="Kashmir Valley"
              fill
              className="object-cover"
              data-ai-hint="kashmir valley"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

            <div className="absolute inset-0 p-6 flex justify-between items-end text-white">
              <div>
                <h3 className="text-xl font-bold">Kashmir Package</h3>
                <p className="text-sm text-gray-300">Paradise on Earth</p>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-6 bg-card rounded-t-3xl">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-lg">Kashmir Package</p>
                  <p className="text-xs text-muted-foreground">
                    Paradise on Earth
                  </p>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">View More</Button>
                  </DialogTrigger>
                  <DialogContent className="p-0 w-full h-full max-h-full sm:h-auto sm:max-h-[95vh] max-w-full sm:max-w-4xl rounded-t-3xl sm:rounded-2xl flex flex-col">
                    <DialogTitle className="sr-only">Kashmir Tour Package Details</DialogTitle>
                    <DialogDescription className="sr-only">
                      Detailed information about the Kashmir tour package including itinerary, inclusions, and pricing.
                    </DialogDescription>
                    <div className="relative h-64 md:h-80 w-full shrink-0">
                       <Image
                          src={`https://preview--sanzariv2-00.lovable.app/lovable-uploads/2c80e0d4-9352-4cd2-9edb-fb3188faa641.png`}
                          alt="Kashmir Package"
                          fill
                          className="object-cover rounded-t-lg sm:rounded-t-2xl"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent rounded-t-lg sm:rounded-t-2xl"></div>
                        <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                           <h2 className="text-3xl md:text-4xl font-bold">Kashmir Tour</h2>
                           <div className='flex items-center gap-4 mt-2'>
                              <div className="flex items-center gap-1 text-yellow-400">
                                <Star className="w-5 h-5 fill-current" />
                                <span className="font-bold text-base text-white">5.0</span>
                              </div>
                              <span className="text-sm text-gray-200">|</span>
                              <div className='flex items-baseline gap-2'>
                                <span className="text-2xl font-bold">₹13,499</span>
                                <span className="text-gray-200 text-sm">/ person</span>
                              </div>
                           </div>
                           <Button size="lg" className="w-full sm:w-auto bg-green-500 hover:bg-green-600 text-white font-bold text-lg mt-4">
                              📲 Book Now
                           </Button>
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto">
                      <Tabs defaultValue="details" className="w-full">
                        <TabsList className="grid w-full grid-cols-3 sticky top-0 z-10 bg-background/95 backdrop-blur-sm rounded-none">
                          <TabsTrigger value="details">Details</TabsTrigger>
                          <TabsTrigger value="itinerary">Itinerary</TabsTrigger>
                          <TabsTrigger value="inclusions">What's Included?</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="details" className="p-6">
                            <div className='space-y-6'>
                               <div>
                                  <h3 className="font-bold text-xl mb-2">Package Overview</h3>
                                  <p className="text-muted-foreground">Embark on a breathtaking 6-day journey through Kashmir, the "Paradise on Earth". This package is designed for a minimum of 4 people and offers an unforgettable experience of the stunning valleys, serene lakes, and majestic mountains of this incredible region.</p>
                               </div>
                                <div className="grid grid-cols-2 gap-4 text-center">
                                  <div className='bg-muted/50 p-4 rounded-lg'>
                                    <Clock className="w-6 h-6 mx-auto text-primary mb-1"/>
                                    <p className="font-bold">5N / 6D</p>
                                    <p className="text-xs text-muted-foreground">Duration</p>
                                  </div>
                                  <div className='bg-muted/50 p-4 rounded-lg'>
                                    <Users className="w-6 h-6 mx-auto text-primary mb-1"/>
                                    <p className="font-bold">Min. 4 Pax</p>
                                    <p className="text-xs text-muted-foreground">Group Size</p>
                                  </div>
                                </div>
                                <div className="space-y-2 bg-green-500/10 p-4 rounded-lg border border-dashed border-green-500/50">
                                  <h4 className="font-semibold text-green-700 dark:text-green-400">Special Offer: 33% OFF!</h4>
                                  <p className="text-sm text-muted-foreground">
                                   This offer is valid for bookings made until 30th September 2025. Don't miss out on this incredible deal to experience paradise.
                                  </p>
                                </div>
                            </div>
                        </TabsContent>
                        
                        <TabsContent value="itinerary" className="p-6">
                          <div className="relative">
                            <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border -ml-px"></div>
                            <div className="space-y-8">

                              {[
                                { day: 1, title: 'Arrival & Welcome Dinner', description: 'Airport or Railway pickup, Hotel Check in and Welcome Dinner with local cuisine.', icon: <Hotel/> },
                                { day: 2, title: 'City Exploration', description: 'Tour With Our Cab to Dal Lake, Shankaracharya Temple, Mughal Gardens (Chashme Shahi, Shalimar, Nishant), and Hazratbal Shrine.', icon: <Car/> },
                                { day: 3, title: 'Sonmarg Visit', description: 'Travel to the "Jewel of Kashmir", Sonmarg. Enjoy views of the Sindh river and snow-capped mountains on the way to Ladakh.', icon: <Mountain/> },
                                { day: 4, title: 'Gulmarg (Heaven on Earth)', description: 'Visit Asia\'s premier hill station. Enjoy the world-famous Gondola ride up to Apharwat peak, the golf course, and Strawberry Valley.', icon: <Ship/> },
                                { day: 5, title: 'Pahalgam (Beauty Of Kashmir)', description: 'Journey to Pahalgam, visiting Kesar Valley, Apple Valley, and Aishmuqam Dargah en route. (Night Stay in Pahalgam)', icon: <Hotel/> },
                                { day: 6, title: 'Departure', description: 'After breakfast, check out and proceed to the airport or railway station for your journey home.', icon: <Car/> },
                              ].map(item => (
                                <div key={item.day} className="flex items-start gap-4">
                                  <div className="bg-primary text-primary-foreground rounded-full h-10 w-10 flex items-center justify-center font-bold z-10 shrink-0">{item.day}</div>
                                  <div className="flex-1 pt-1.5">
                                    <h4 className="font-semibold">{item.title}</h4>
                                    <div className="flex items-center gap-2 text-muted-foreground mt-1 mb-2">
                                      {item.icon}
                                      <p className="text-sm">{item.day === 1 || item.day === 5 ? "Night Stay" : "Day Trip"}</p>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{item.description}</p>
                                  </div>
                                </div>
                              ))}
                              
                            </div>
                          </div>
                        </TabsContent>
                        
                        <TabsContent value="inclusions" className="p-6">
                            <div className="grid md:grid-cols-2 gap-8">
                              <div>
                                <h4 className="font-bold mb-4 text-xl tracking-tight text-green-600">What's Included</h4>
                                <ul className="space-y-3">
                                  <li className="flex items-start gap-3"><Check className="w-5 h-5 text-green-500 mt-1 shrink-0" /><span>Airport / Railway pick-up & drop</span></li>
                                  <li className="flex items-start gap-3"><Check className="w-5 h-5 text-green-500 mt-1 shrink-0" /><span>Private cab for sightseeing</span></li>
                                  <li className="flex items-start gap-3"><Check className="w-5 h-5 text-green-500 mt-1 shrink-0" /><span>2★ Deluxe Hotel stay (5 Nights)</span></li>
                                  <li className="flex items-start gap-3"><Check className="w-5 h-5 text-green-500 mt-1 shrink-0" /><span>Daily Breakfast & Dinner (MAP Plan)</span></li>
                                  <li className="flex items-start gap-3"><Check className="w-5 h-5 text-green-500 mt-1 shrink-0" /><span>Professional driver + guidance</span></li>
                                  <li className="flex items-start gap-3"><Check className="w-5 h-5 text-green-500 mt-1 shrink-0" /><span>35+ Years of trusted management</span></li>
                                </ul>
                              </div>
                              <div>
                                <h4 className="font-bold mb-4 text-xl tracking-tight text-red-600">What's Not Included</h4>
                                 <ul className="space-y-3">
                                  <li className="flex items-start gap-3"><X className="w-5 h-5 text-red-500 mt-1 shrink-0" /><span>Flight / Train from home town</span></li>
                                  <li className="flex items-start gap-3"><X className="w-5 h-5 text-red-500 mt-1 shrink-0" /><span>Gondola, Shikara, Horse, or Union cab charges</span></li>
                                  <li className="flex items-start gap-3"><X className="w-5 h-5 text-red-500 mt-1 shrink-0" /><span>Entry tickets & personal expenses</span></li>
                                </ul>
                              </div>
                            </div>
                             <div className="space-y-2 bg-muted p-4 rounded-lg mt-8">
                                <h4 className="font-semibold">Special Note</h4>
                                <p className="text-sm text-muted-foreground">
                                 Customisation available: 3★ Hotel, Innova/SUV, Extra Members, Meal Plan Upgrade. Rates may vary as per season and availability.
                                </p>
                              </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <Separator className="my-4" />

              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-lg font-bold">5N / 6D</p>
                  <p className="text-xs text-muted-foreground">Duration</p>
                </div>
                <div>
                  <p className="text-lg font-bold">4 Pax</p>
                  <p className="text-xs text-muted-foreground">Min Group</p>
                </div>
                <div>
                  <p className="text-lg font-bold">₹13,499</p>
                  <p className="text-xs text-muted-foreground">Per Person</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
