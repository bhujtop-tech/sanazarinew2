import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { CheckCircle2, XCircle, Clock, Users, IndianRupee } from 'lucide-react';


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
            <Image
              src={`https://preview--sanzariv2-00.lovable.app/lovable-uploads/2c80e0d4-9352-4cd2-9edb-fb3188faa641.png`}
              alt="Kashmir Valley"
              fill
              className="object-cover"
              data-ai-hint="kashmir valley"
            />
            <div className="absolute top-4 right-4 bg-green-500/50 backdrop-blur-sm text-white text-sm font-bold px-3 py-1 rounded-full overflow-hidden relative">
              33% Off
              <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/50 to-transparent"></div>
            </div>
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
                  <DialogContent className="sm:max-w-xl max-h-[80vh] overflow-y-auto p-0">
                    <div className="relative h-56 w-full">
                       <Image
                          src={`https://preview--sanzariv2-00.lovable.app/lovable-uploads/2c80e0d4-9352-4cd2-9edb-fb3188faa641.png`}
                          alt="Kashmir Package"
                          fill
                          className="object-cover rounded-t-lg"
                        />
                        <div className="absolute top-4 right-4 bg-green-500/50 backdrop-blur-sm text-white text-sm font-bold px-3 py-1 rounded-full overflow-hidden relative">
                            33% Off
                            <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/50 to-transparent"></div>
                        </div>
                    </div>
                    <div className="p-6 grid gap-4">
                      <DialogHeader className="text-left">
                        <DialogTitle className="text-2xl font-bold tracking-tight">Kashmir Package (Paradise on Earth)</DialogTitle>
                        <div className="flex items-center gap-4 pt-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            <span>5 Nights / 6 Days</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Users className="w-4 h-4" />
                            <span>Min. 4 Pax</span>
                          </div>
                        </div>
                      </DialogHeader>
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-baseline gap-2">
                          <IndianRupee className="w-6 h-6" />
                          <span className="text-3xl font-bold">13,499</span>
                          <span className="text-sm text-muted-foreground">/ per person</span>
                        </div>
                      </div>

                      <Accordion type="single" collapsible defaultValue="offer" className="w-full">
                         <AccordionItem value="offer">
                            <AccordionTrigger className='text-base font-semibold text-green-600'>Offer Details</AccordionTrigger>
                            <AccordionContent>
                                33% Off on package price. This offer is valid for bookings made until 30th September 2025.
                            </AccordionContent>
                         </AccordionItem>
                      </Accordion>

                      <Separator />

                      <div className="grid md:grid-cols-2 gap-8">
                        <div>
                          <h4 className="font-semibold mb-2 text-lg">Inclusions</h4>
                          <ul className="space-y-2">
                            <li className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /><span>Airport / Railway pick-up & drop</span></li>
                            <li className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /><span>Private cab for sightseeing</span></li>
                            <li className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /><span>2★ Deluxe Hotel stay (5 Nights)</span></li>
                            <li className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /><span>Daily Breakfast & Dinner (MAP Plan)</span></li>
                            <li className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /><span>Professional driver + guidance</span></li>
                            <li className="flex items-start gap-2"><CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" /><span>35+ Years of trusted management</span></li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2 text-lg">Exclusions</h4>
                           <ul className="space-y-2">
                            <li className="flex items-start gap-2"><XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" /><span>Flight / Train from home town</span></li>
                            <li className="flex items-start gap-2"><XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" /><span>Gondola, Shikara, Horse, Union cab charges</span></li>
                            <li className="flex items-start gap-2"><XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" /><span>Entry tickets & personal expenses</span></li>
                          </ul>
                        </div>
                      </div>

                       <div>
                          <h4 className="font-semibold mb-2 text-lg">Itinerary</h4>
                          <Accordion type="single" collapsible className="w-full">
                            <AccordionItem value="day-1">
                              <AccordionTrigger>Day 1: Arrival & Welcome Dinner</AccordionTrigger>
                              <AccordionContent>
                                Airport or Railway pickup, Hotel Check in and Welcome Dinner with local cuision. (Night Stay Srinagar)
                              </AccordionContent>
                            </AccordionItem>
                            <AccordionItem value="day-2">
                              <AccordionTrigger>Day 2: City Exploration</AccordionTrigger>
                              <AccordionContent>
                                Tour With Our Cab & Driver to Dal Lake Shikara, Shankaracharya Temple, Chashme Shahi, Botniqal Garden, Shalimar Mughal Garden Nishant, Hazratbal & Return to Hotel. (Night Stay Srinagar)
                              </AccordionContent>
                            </AccordionItem>
                             <AccordionItem value="day-3">
                              <AccordionTrigger>Day 3: Sonmarg Visit</AccordionTrigger>
                              <AccordionContent>
                                After Breakfast Traveling to Beutifull destination Sonmarg wich is Jewel of Kashmir, 9,000 feet height with sindh river, ladakh, amarnath, kargil highway and enjoy snow capped mountains with photography and lifetime memorable moments. (Night Srinagar)
                              </AccordionContent>
                            </AccordionItem>
                             <AccordionItem value="day-4">
                              <AccordionTrigger>Day 4: Gulmarg (Heaven On Earth)</AccordionTrigger>
                              <AccordionContent>
                                After Breakfast Traveling to Asia'a 1st Hill Station who is 8500 feet height with his world famous gondola who is 14500 feet apharwat, golf ground, Gulmarg bollywood, shiv temple, strowberry valley, bota pathri and dhrung. (Night Stay Srinagar)
                              </AccordionContent>
                            </AccordionItem>
                            <AccordionItem value="day-5">
                              <AccordionTrigger>Day 5: Pahalgam (Beaty Of Kashmir)</AccordionTrigger>
                              <AccordionContent>
                                After Breakfast Check out and Journey to Pahalgam with On Road Kesar Valley, Apple Valley, Aishmuqam Dargah, River Rafting & Pahalgam. (Night Stay Pahalgam)
                              </AccordionContent>
                            </AccordionItem>
                             <AccordionItem value="day-6">
                              <AccordionTrigger>Day 6: Departure</AccordionTrigger>
                              <AccordionContent>
                               After Breakfast Check out and pick up your flight or train with beautifull journey of kashmir valley.
                              </AccordionContent>
                            </AccordionItem>
                          </Accordion>
                        </div>
                        
                        <div className="space-y-2 bg-muted p-4 rounded-lg">
                          <h4 className="font-semibold">Special Note</h4>
                          <p className="text-sm text-muted-foreground">
                           Customisation available: 3★ Hotel, Innova/SUV, Extra Members, Meal Plan Upgrade. Rates may vary as per season and availability.
                          </p>
                        </div>
                      
                      <Button size="lg" className="w-full mt-4 bg-green-500 hover:bg-green-600 text-white font-bold text-lg">
                        📲 Book Now on WhatsApp
                      </Button>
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
