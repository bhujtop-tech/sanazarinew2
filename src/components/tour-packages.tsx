"use client";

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
import { Badge } from '@/components/ui/badge';
import { Clock, Users, IndianRupee, MapPin, Heart, MessageCircle, CheckCircle, XCircle, Info, Sparkles } from 'lucide-react';
import * as React from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';

const kashmirItinerary = [
    { day: 1, title: 'Arrival & welcome', details: 'Airport or Railway pickup, Hotel Check in and Welcome Dinner with local cuision\n\n(Night Stay Srinagar)' },
    { day: 2, title: 'City Exploration (08:00 am - 06:00 pm)', details: 'Tour With Our Cab & Driver to Dal Lake Shikara, Shankaracharya Temple, Chashme Shahi, Botniqal Garden, Shalimar Mughal Garden Nishant, Hazratbal & Return to Hotel\n\n(Night Stay Srinagar)' },
    { day: 3, title: 'Sonmarg Visit', details: "After Breakfast Traveling to Beutifull destination Sonmarg wich is Jewel of Kashmir, 9,000 feet height with sindh river, ladakh, amarnath, kargil highway and enjoy snow capped mountains with photography and lifetime memorable moments\n\n(Night Srinagar)" },
    { day: 4, title: 'Gulmarg (Heaven On Earth)', details: "After Breakfast Traveling to Asia'a 1st Hill Station who is 8500 feet height with his world famous gondola who is 14500 feet apharwat, golf ground, Gulmarg bollywood, shiv temple, strowberry valley, bota pathri and dhrung\n\n(Night Stay Srinagar)" },
    { day: 5, title: 'Pahalgam (Beaty Of Kashmir)', details: 'After Breakfast Check out and Journey to Pahalgam with On Road Kesar Valley, Apple Valley, Aishmuqam Dargah, River Rafting & Pahalgam.\n\n(Night Stay Pahalgam)' },
    { day: 6, title: 'Airport or Railway', details: 'After Breakfast Check out and pick up your flight or train with beautifull journey of kashmir valley' },
];

const kashmirGallery = [
  'https://sanzariv2-05.lovable.app/lovable-uploads/4067a464-f781-4ee0-a40c-cb2b76ce67c1.png',
  'https://sanzariv2-05.lovable.app/lovable-uploads/39f1a0f3-b87a-4564-9685-8b74a5e2902c.png',
  'https://sanzariv2-05.lovable.app/lovable-uploads/3583b50c-a974-40de-92fc-4c398d777f94.png',
  'https://sanzariv2-05.lovable.app/lovable-uploads/2c80e0d4-9352-4cd2-9edb-fb3188faa641.png',
];

const otherPackages = [
  {
    name: 'Himachal Tour',
    subtitle: 'Shimla, Kullu & Manali',
    duration: '5N / 6D',
    groupSize: 'Min. 4',
    price: '₹14,399',
    image: 'https://images.pexels.com/photos/7846473/pexels-photo-7846473.jpeg',
    imageHint: 'himachal mountains',
    offer: '25% OFF',
    about: 'Adventure in the Himalayas ✨\n\nHighlights of This Tour:\n✔️ Snow adventures in Solang Valley\n✔️ Mall Road shopping in Shimla & Manali\n✔️ Scenic drives through pine forests & rivers\n✔️ Traditional Himachali hospitality',
    itinerary: [
      { day: 1, title: 'Chandigarh – Shimla (Arrival & Transfer)', details: 'Pickup from Chandigarh Airport / Railway Station\nScenic drive via Kalka–Parwanoo highway, beautiful pine forests & mountain views\nEvening free to explore:\nMall Road\nRidge & Christ Church\nLakkar Bazaar\n\nDinner & overnight stay in Shimla' },
      { day: 2, title: 'Shimla – Kufri Excursion', details: 'Breakfast at hotel\nExcursion to Kufri (famous for snow & adventure)\nHorse / Yak rides\nAmusement park & adventure activities\n\nReturn to Shimla for local sightseeing:\nJakhoo Temple (highest point of Shimla)\nScandal Point\nKali Bari Temple\n\nDinner & overnight stay in Shimla' },
      { day: 3, title: 'Shimla – Kullu – Manali', details: 'Breakfast & drive to Manali (approx. 8–9 hrs)\nEn route sightseeing:\nPandoh Dam\nSundernagar Lake\nHanogi Mata Temple\nVaishno Devi Temple (Kullu)\nRiver Rafting (optional, Kullu)\nKullu Shawl Factory\n\nEvening arrival in Manali, hotel check-in\nDinner & overnight stay in Manali' },
      { day: 4, title: 'Manali Local Sightseeing', details: 'After breakfast, explore:\nHadimba Devi Temple\nManu Temple\nTibetan Monastery\nVashisht Hot Springs & Temple\nVan Vihar Park\n\nEvening free for shopping & leisure at Mall Road, Manali\nDinner & overnight stay in Manali' },
      { day: 5, title: 'Solang Valley / Atal Tunnel Excursion', details: 'Breakfast & full-day trip to Solang Valley (famous for snow & adventure sports):\nParagliding, Zipline, Skiing (seasonal), Yak Ride, Ropeway\n\nVisit Atal Tunnel (subject to weather & permit availability)\nOptional: Excursion to Rohtang Pass (extra cost & permit basis)\nDinner & overnight stay in Manali' },
      { day: 6, title: 'Manali – Chandigarh (Departure)', details: 'Breakfast & checkout\nDrive back to Chandigarh with beautiful Himalayan memories\nDrop at Chandigarh Airport / Railway Station' },
    ],
    gallery: [
      'https://images.pexels.com/photos/7584596/pexels-photo-7584596.jpeg',
      'https://images.pexels.com/photos/5238342/pexels-photo-5238342.jpeg',
      'https://images.pexels.com/photos/30550231/pexels-photo-30550231.jpeg',
      'https://images.pexels.com/photos/33948414/pexels-photo-33948414.jpeg',
    ],
    inclusions: ['Pickup & Drop from Chandigarh Airport / Railway Station', 'Private Sedan Cab for entire trip', 'Comfortable 3-Star Hotel Accommodation', '5 Nights Stay (2 Deluxe Rooms)', 'Daily Breakfast & Dinner (MAP Plan)', 'Professional Driver + Local Guidance', 'Complete Sightseeing as per itinerary', 'Our 35+ Years of Trusted Experience & Service'],
    exclusions: ['Flights, train tickets', 'Lunch, unless specified', 'Entry fees to monuments & attractions', 'Personal expenses, tips, and optional activities'],
  },
  {
    name: 'Goa Tour',
    subtitle: 'Queen of Beaches',
    duration: '3N / 4D',
    groupSize: 'Min. 4',
    price: '₹6,999',
    image: 'https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg',
    imageHint: 'goa beach',
    offer: '30% OFF',
    about: 'The Ultimate Beach Lovers Paradise ✨\n\nHighlights of This Tour:\n✔️ North & South Goa in one trip\n✔️ Famous Beaches, Churches & Forts\n✔️ Mandovi River Cruise experience\n✔️ Perfect mix of leisure & sightseeing',
    itinerary: [
        { day: 1, title: 'Arrival in Goa', details: 'Pickup from Airport / Railway Station\n\nHotel check-in near Calangute Beach\n\nEvening free for leisure / beach walk\n\nDinner & overnight stay in Goa' },
        { day: 2, title: 'North Goa Tour', details: 'Breakfast at hotel\n\nExplore North Goa highlights:\n\nBaga Beach (water sports & nightlife hub)\n\nCalangute Beach (Queen of beaches)\n\nCandolim Beach\n\nFort Aguada (Portuguese history & Arabian Sea view)\n\nAnjuna Beach & Flea Market\n\nVagator Beach & Chapora Fort (Dil Chahta Hai Point)\n\n\nDinner & overnight stay in Goa' },
        { day: 3, title: 'South Goa Tour + Cruise', details: 'Breakfast at hotel\n\nFull-day South Goa sightseeing:\n\nBasilica of Bom Jesus & Se Cathedral (UNESCO sites)\n\nShri Mangueshi Temple\n\nDona Paula Viewpoint\n\nMiramar Beach\n\nColva Beach\n\n\nEvening: Enjoy Mandovi River Cruise (subject to availability / extra ticket)\n\nDinner & overnight stay in Goa' },
        { day: 4, title: 'Departure', details: 'Breakfast at hotel & checkout\n\nDrop to Airport / Railway Station with beautiful memories of Goa' },
    ],
    gallery: [
      'https://images.pexels.com/photos/28654127/pexels-photo-28654127.jpeg',
      'https://images.pexels.com/photos/4430322/pexels-photo-4430322.jpeg',
      'https://images.pexels.com/photos/1124404/pexels-photo-1124404.jpeg',
      'https://images.pexels.com/photos/863985/pexels-photo-863985.jpeg',
    ],
    inclusions: ['Pickup & Drop from Airport / Railway Station', 'Private AC Sedan Cab for Sightseeing', 'Comfortable 3-Star Hotel Stay', '3 Nights Stay (2 Deluxe Rooms)', 'Daily Breakfast & Dinner (MAP Plan)', 'Professional Driver with Local Guidance', 'All Sightseeing as per itinerary', 'Our 35+ Years Trusted Experience & Service'],
    exclusions: ['Flights, train tickets', 'Lunch, unless specified', 'Entry fees to monuments & attractions', 'Personal expenses, tips, and optional activities'],
  },
  {
    name: 'Lonavala + Matheran Package',
    subtitle: 'Misty Hills & Green Valleys of Maharashtra',
    duration: '3N / 4D',
    groupSize: 'Min. 4',
    price: '₹10,999',
    image: 'https://images.pexels.com/photos/1603657/pexels-photo-1603657.jpeg?auto=compress&cs=tinysrgb&w=600',
    imageHint: 'lonavala hills',
    offer: '25% Off',
    about: 'This package can be customized to add Mumbai City Tour or Mahabaleshwar Extension.\n\nPerfect for families, friends, or weekend getaways.',
    itinerary: [
        { day: 1, title: 'Arrival & Transfer to Lonavala', details: 'Pickup from Mumbai Airport / Railway, drive to Lonavala. En-route enjoy beautiful ghats & waterfalls. Hotel check-in and evening leisure at Lonavala Lake & local market.\n(Dinner & Night Stay Lonavala)' },
        { day: 2, title: 'Lonavala & Khandala Sightseeing', details: 'After breakfast, explore the highlights: Tiger’s Point, Bhushi Dam, Karla & Bhaja Caves, Duke’s Nose, Wax Museum, Rajmachi Fort view. Evening visit Khandala Sunset Point.\n(Dinner & Night Stay Lonavala)' },
        { day: 3, title: 'Matheran Excursion', details: 'Post breakfast, proceed to Matheran (Asia’s only vehicle-free hill station). Experience Toy Train (if operational), Charlotte Lake, Louisa Point, Panorama Point, Echo Point. Enjoy horse rides / trekking trails. Return to hotel.\n(Dinner & Night Stay Lonavala)' },
        { day: 4, title: 'Return to Mumbai', details: 'After breakfast, checkout and drive back to Mumbai with sweet memories of the Sahyadri hills.\n(Tour Ends)' },
    ],
    gallery: [
        'https://images.pexels.com/photos/1231365/pexels-photo-1231365.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/2325301/pexels-photo-2325301.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/789379/pexels-photo-789379.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/1007427/pexels-photo-1007427.jpeg?auto=compress&cs=tinysrgb&w=600',
    ],
    inclusions: ['Pickup & Drop from Mumbai Airport / Railway', 'Private AC Sedan Cab for Sightseeing', 'Accommodation in 3★ Hotel', '3 Nights Stay with 2 Deluxe Rooms', 'Daily Breakfast & Dinner (MAP Plan)', 'All Sightseeing as per Itinerary', '35+ Years Experience & Trusted Services'],
    exclusions: ['Imagica Theme Park entry tickets & adventure activities are extra.', 'Local activities like horse rides, trekking, or boating are not included.'],
  },
  {
    name: 'Dubai Adventure',
    subtitle: 'City of Gold',
    duration: '4N / 5D',
    groupSize: 'Min. 2',
    price: '₹45,999',
    image: 'https://images.pexels.com/photos/3762286/pexels-photo-3762286.jpeg?auto=compress&cs=tinysrgb&w=600',
    imageHint: 'dubai skyline',
    offer: '15% Off',
    about: 'Experience the glitz and glamour of Dubai, from the towering Burj Khalifa to the vast desert dunes.',
    itinerary: [
        { day: 1, title: 'Arrival in Dubai', details: 'Check-in to your hotel and enjoy an evening Dhow Cruise with dinner.' },
        { day: 2, title: 'City Tour & Burj Khalifa', details: 'Explore Dubai\'s famous landmarks and visit the top of Burj Khalifa.' },
        { day: 3, title: 'Desert Safari', details: 'Experience a thrilling desert safari with dune bashing, camel rides, and a BBQ dinner.' },
        { day: 4, title: 'Free Day', details: 'Explore the city on your own or go shopping in the famous malls.' },
        { day: 5, title: 'Departure', details: 'Transfer to the airport for your flight home.' },
    ],
    gallery: [
        'https://images.pexels.com/photos/2044434/pexels-photo-2044434.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/30732/pexels-photo-30732.jpg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/4068322/pexels-photo-4068322.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/3762286/pexels-photo-3762286.jpeg?auto=compress&cs=tinysrgb&w=600',
    ],
    inclusions: ['Hotel stay with breakfast', 'Airport transfers', 'City tour and Desert Safari', 'Burj Khalifa tickets'],
    exclusions: ['Flights', 'Visa fees', 'Personal expenses'],
  },
  {
    name: 'Singapore Fun',
    subtitle: 'The Lion City',
    duration: '3N / 4D',
    groupSize: 'Min. 2',
    price: '₹35,500',
    image: 'https://images.pexels.com/photos/777059/pexels-photo-777059.jpeg?auto=compress&cs=tinysrgb&w=600',
    imageHint: 'singapore city',
    offer: '10% Off',
    about: 'Discover the vibrant city-state of Singapore, a melting pot of cultures and a hub of innovation.',
    itinerary: [
        { day: 1, title: 'Arrival & Night Safari', details: 'Arrive in Singapore and experience the world-famous Night Safari.' },
        { day: 2, title: 'City Tour & Sentosa', details: 'Explore the city and then head to Sentosa Island for fun and entertainment.' },
        { day: 3, title: 'Gardens by the Bay', details: 'Visit the stunning Gardens by the Bay and its iconic Supertree Grove.' },
        { day: 4, title: 'Departure', details: 'Enjoy some last-minute shopping before your flight.' },
    ],
    gallery: [
        'https://images.pexels.com/photos/2363/singapore-landmark-skyscrapers-merlion.jpg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/1020054/pexels-photo-1020054.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/1583028/pexels-photo-1583028.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/777059/pexels-photo-777059.jpeg?auto=compress&cs=tinysrgb&w=600',
    ],
    inclusions: ['Accommodation', 'Daily breakfast', 'Airport transfers', 'Sightseeing as per itinerary'],
    exclusions: ['Flights', 'Visa on arrival', 'Lunch and Dinner'],
  },
  {
    name: 'Thailand Beaches',
    subtitle: 'Land of Smiles',
    duration: '6N / 7D',
    groupSize: 'Min. 4',
    price: '₹28,999',
    image: 'https://images.pexels.com/photos/1654203/pexels-photo-1654203.jpeg?auto=compress&cs=tinysrgb&w=600',
    imageHint: 'thailand beach',
    offer: '20% Off',
    about: 'Relax on the stunning beaches of Thailand, enjoy the vibrant nightlife, and savor the delicious local cuisine.',
    itinerary: [
        { day: 1, title: 'Arrival in Phuket', details: 'Arrive in Phuket and check-in to your beachside resort.' },
        { day: 2, title: 'Phi Phi Island Tour', details: 'Take a speedboat tour to the famous Phi Phi Islands.' },
        { day: 3, title: 'Phuket City Tour', details: 'Explore the cultural sights of Phuket town.' },
        { day: 4, title: 'Travel to Krabi', details: 'Transfer to Krabi and check into your hotel.' },
        { day: 5, title: 'Four Islands Tour', details: 'Discover the beautiful four islands of Krabi by boat.' },
        { day: 6, title: 'Relax in Krabi', details: 'Enjoy a free day to relax on the beach or explore on your own.' },
        { day: 7, title: 'Departure', details: 'Depart from Krabi airport.' },
    ],
    gallery: [
        'https://images.pexels.com/photos/237272/pexels-photo-237272.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/1483053/pexels-photo-1483053.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/3642533/pexels-photo-3642533.jpeg?auto=compress&cs=tinysrgb&w=600',
        'https://images.pexels.com/photos/1654203/pexels-photo-1654203.jpeg?auto=compress&cs=tinysrgb&w=600',
    ],
    inclusions: ['Hotels with breakfast', 'All transfers', 'Island tours as mentioned', 'English speaking guide'],
    exclusions: ['International flights', 'Visa', 'National Park fees'],
  },
];


const PackagePopup = ({
  pkg
}: {
  pkg: {
    name: string;
    subtitle: string;
    duration: string;
    groupSize: string;
    price: string;
    image: string;
    offer: string;
    about: string;
    itinerary: { day: number, title: string, details: string}[];
    gallery: string[];
    inclusions: string[];
    exclusions: string[];
  }
}) => (
    <DialogContent className="p-0 w-full h-full max-h-full sm:h-auto sm:max-h-[95vh] max-w-full sm:max-w-md flex flex-col bg-transparent border-none shadow-none">
      <DialogTitle className="sr-only">{pkg.name}</DialogTitle>
      <DialogDescription className="sr-only">Detailed information about the {pkg.name} tour package.</DialogDescription>
      
      <div className="bg-background flex-1 flex flex-col rounded-t-3xl overflow-hidden">
        <div className="relative h-[300px] w-full shrink-0">
           <Image
              src={pkg.image}
              alt={pkg.name}
              fill
              className="object-cover"
            />
        </div>
        
        <div className="flex-1 overflow-y-auto -mt-20">
          <div className="bg-background/80 backdrop-blur-sm p-6 rounded-3xl shadow-lg space-y-6">
              <div className="flex justify-between items-start">
                  <div>
                      <h2 className="text-2xl font-bold">{pkg.name}</h2>
                      <div className="flex items-center text-muted-foreground mt-1">
                          <MapPin className="w-4 h-4 mr-1.5"/>
                          <p>{pkg.subtitle}</p>
                      </div>
                  </div>
                  <Button variant="ghost" size="icon" className="rounded-full bg-black/10">
                      <Heart className="w-5 h-5 text-red-500 fill-current"/>
                  </Button>
              </div>

              <div className="bg-blue-100/50 dark:bg-blue-900/20 grid grid-cols-3 gap-4 text-center p-4 rounded-2xl">
                  <div>
                      <p className="text-xs text-muted-foreground">Duration</p>
                      <p className="font-bold text-lg">{pkg.duration}</p>
                  </div>
                  <div>
                      <p className="text-xs text-muted-foreground">Group Size</p>
                      <p className="font-bold text-lg">{pkg.groupSize}</p>
                  </div>
                  <div>
                      <p className="text-xs text-muted-foreground">Price</p>
                      <p className="font-bold text-lg">{pkg.price}</p>
                  </div>
              </div>
              
              <div className="bg-yellow-100/50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 text-yellow-800 dark:text-yellow-300 p-4 rounded-r-lg" role="alert">
                <div className="flex items-center">
                  <Sparkles className="h-5 w-5 mr-3" />
                  <p className="text-sm font-semibold">{pkg.offer}: Valid for limited time!</p>
                </div>
              </div>
              
              <div>
                  <h3 className="font-bold mb-2">About the tour</h3>
                  <p className="text-muted-foreground text-sm whitespace-pre-line">
                    {pkg.about}
                  </p>
              </div>

              <div>
                  <div className="flex justify-between items-center mb-2">
                      <h3 className="font-bold">Gallery</h3>
                      <Link href="#" className="text-sm font-medium text-primary">See all &gt;</Link>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {pkg.gallery.map((src, i) => (
                      <Dialog key={i}>
                        <DialogTrigger asChild>
                          <div className="aspect-square relative rounded-xl overflow-hidden cursor-pointer">
                            <Image
                              src={src}
                              alt={`Gallery image ${i + 1}`}
                              fill
                              className="object-cover"
                              data-ai-hint={pkg.name}
                            />
                          </div>
                        </DialogTrigger>
                        <DialogContent className="p-0 max-w-3xl w-full bg-transparent border-none">
                            <DialogTitle className="sr-only">{`Gallery image ${i + 1}`}</DialogTitle>
                            <DialogDescription className="sr-only">{`Full size view of gallery image ${i + 1}`}</DialogDescription>
                            <Image
                                src={src}
                                alt={`Gallery image ${i + 1}`}
                                width={1200}
                                height={800}
                                className="object-contain rounded-lg"
                            />
                        </DialogContent>
                      </Dialog>
                    ))}
                  </div>
              </div>
              
              <div>
                  <h3 className="font-bold mb-4">Itinerary</h3>
                  <div className="relative flex flex-col gap-y-4">
                    <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-border"></div>
                    {pkg.itinerary.map((item) => (
                      <div key={item.day} className="relative pl-8">
                        <div className="absolute left-3 top-1 w-2.5 h-2.5 bg-primary rounded-full -translate-x-1/2"></div>
                        <p className="font-bold whitespace-pre-line">Day {item.day}: {item.title}</p>
                        <p className="text-sm text-muted-foreground whitespace-pre-line">{item.details}</p>
                      </div>
                    ))}
                  </div>
              </div>
              
               <div>
                  <h3 className="font-bold mb-4">What's Included & Excluded</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <h4 className="font-semibold flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-500" /> Inclusions</h4>
                          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 pl-2">
                              {pkg.inclusions.map((item, i) => <li key={i}>{item}</li>)}
                          </ul>
                      </div>
                      <div className="space-y-2">
                           <h4 className="font-semibold flex items-center gap-2"><XCircle className="w-5 h-5 text-red-500" /> Exclusions</h4>
                          <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 pl-2">
                            {pkg.exclusions.map((item, i) => <li key={i}>{item}</li>)}
                          </ul>
                      </div>
                  </div>
                  <div className="mt-6 bg-blue-100/50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <h4 className="font-bold flex items-center gap-2 mb-2">
                      <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Special Note:
                    </h4>
                    <p className="text-sm text-muted-foreground pl-1">
                      Customisation available. Rates may vary as per season and availability.
                    </p>
                  </div>
              </div>
          </div>
        </div>

        <div className="p-4 bg-background/80 backdrop-blur-sm border-t">
           <Button asChild size="lg" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base rounded-xl h-12">
              <Link href={`https://wa.me/7874635992?text=Hi,%20I'm%20interested%20in%20the%20${pkg.name}%20Package%20and%20would%20like%20to%20get%20more%20details.`} target="_blank">
                <MessageCircle className="w-5 h-5 mr-2"/> Book Now
              </Link>
           </Button>
        </div>
      </div>
    </DialogContent>
);


export default function TourPackages() {
  const [emblaRef] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
  });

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
          <div className="relative">
            <div className="relative h-[400px]">
              <div className="absolute top-4 right-4 bg-green-500/50 backdrop-blur-sm text-white text-sm font-bold px-3 py-1 rounded-full z-10">
                33% Off
              </div>
              <Image
                src="https://images.pexels.com/photos/6262924/pexels-photo-6262924.jpeg?auto=compress&cs=tinysrgb&w=800&fit=crop&h=500"
                alt="Kashmir Valley"
                fill
                className="object-cover"
                data-ai-hint="kashmir valley"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
            </div>
            <div className="p-6 bg-card rounded-t-3xl relative -mt-8">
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
                  <PackagePopup pkg={{
                    name: 'Kashmir Package',
                    subtitle: 'Paradise on Earth',
                    duration: '5N / 6D',
                    groupSize: 'Min. 4',
                    price: '₹13,499',
                    image: 'https://images.pexels.com/photos/6262924/pexels-photo-6262924.jpeg?auto=compress&cs=tinysrgb&w=800',
                    offer: 'Special Offer',
                    about: 'Embark on a breathtaking 6-day journey through Kashmir. This package is designed for an unforgettable experience of the stunning valleys, serene lakes, and majestic mountains.',
                    itinerary: kashmirItinerary,
                    gallery: kashmirGallery,
                    inclusions: ['Airport / Railway pick-up & drop', 'Private cab for sightseeing', 'Sedan for 4 Pax / SUV for 5–6 Pax', '2★ Deluxe Hotel stay (5 Nights, 2/3 rooms as per group)', 'Daily Breakfast & Dinner (MAP Plan)', 'Professional driver + guidance', 'Complete sightseeing as per itinerary', '35+ Years of trusted management & services'],
                    exclusions: ['Flight / Train from home town', 'Gondola, Shikara, Horse, Union cab charges, adventure activities', 'Entry tickets, personal expenses, anything not mentioned in inclusions'],
                  }} />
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

      <div className="container mx-auto px-4 md:px-6 mt-16">
        <div className="flex flex-col items-center space-y-4 text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">
              More Packages
            </h2>
        </div>
        <div className="embla" ref={emblaRef}>
          <div className="embla__container">
            {otherPackages.map((pkg, index) => (
              <div key={index} className="embla__slide p-2">
                <Card className="shadow-lg rounded-2xl bg-card border-none overflow-hidden h-full flex flex-col">
                  <div className="relative">
                    <div className="relative h-[250px]">
                      {pkg.offer && <div className="absolute top-3 right-3 bg-green-500/50 backdrop-blur-sm text-white text-xs font-bold px-2 py-0.5 rounded-full z-10">
                        {pkg.offer}
                      </div>}
                      <Image
                        src={pkg.image}
                        alt={pkg.name}
                        fill
                        className="object-cover"
                        data-ai-hint={pkg.imageHint}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    </div>
                    <div className="p-4 bg-card rounded-t-xl relative -mt-6">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-bold">{pkg.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {pkg.subtitle}
                          </p>
                        </div>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline">More</Button>
                          </DialogTrigger>
                          <PackagePopup pkg={pkg} />
                        </Dialog>
                      </div>

                      <Separator className="my-3" />

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div>
                          <p className="text-sm font-bold">{pkg.duration}</p>
                          <p className="text-xs text-muted-foreground">Duration</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold">{pkg.groupSize}</p>
                          <p className="text-xs text-muted-foreground">Group</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold">{pkg.price}</p>
                          <p className="text-xs text-muted-foreground">Price</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
