
'use client';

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
  DialogClose
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Clock, Users, IndianRupee, MapPin, Heart, MessageCircle, CheckCircle, XCircle, Info, Sparkles, X, Loader2 } from 'lucide-react';
import * as React from 'react';
import Link from 'next/link';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import PackageBookingForm from '@/components/package-booking-form';
import { Skeleton } from '@/components/ui/skeleton';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Package } from '@/lib/firebase/packages';

const PackagePopup = ({ pkg }: { pkg: Package }) => (
    <DialogContent className="max-w-md w-[90%] max-h-[85vh] overflow-y-auto rounded-2xl p-0 border-none">
      <DialogTitle className="sr-only">{pkg.name}</DialogTitle>
      <DialogDescription className="sr-only">Detailed information about the {pkg.name} tour package.</DialogDescription>
      
      <DialogClose className="absolute right-4 top-4 z-50 rounded-full p-2 bg-background/60 text-foreground/80 backdrop-blur-sm opacity-80 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
        <X className="h-5 w-5" />
        <span className="sr-only">Close</span>
      </DialogClose>
      
      <div className="bg-background flex-1 flex flex-col rounded-2xl overflow-hidden">
        <div className="relative h-[250px] w-full shrink-0">
           <Image
              src={pkg.image}
              alt={pkg.name}
              fill
              className="object-cover"
            />
        </div>
        
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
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
              
              {pkg.offer && (
                <div className="bg-yellow-100/50 dark:bg-yellow-500/10 border-l-4 border-yellow-500 text-yellow-800 dark:text-yellow-300 p-4 rounded-r-lg" role="alert">
                    <div className="flex items-center">
                    <Sparkles className="h-5 w-5 mr-3" />
                    <p className="text-sm font-semibold">{pkg.offer}</p>
                    </div>
                </div>
              )}
              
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
                      {pkg.specialNote || 'Customisation available. Rates may vary as per season and availability.'}
                    </p>
                  </div>
              </div>
          </div>
        </div>

        <div className="p-4 bg-background/80 backdrop-blur-sm border-t sticky bottom-0 space-y-2">
            <Dialog>
                <DialogTrigger asChild>
                    <Button size="lg" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base rounded-xl h-10">
                        <MessageCircle className="w-5 h-5 mr-2"/> Book Now
                    </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                    <div className="p-6">
                        <DialogHeader>
                            <DialogTitle>Book "{pkg.name}"</DialogTitle>
                            <DialogDescription>
                                Fill in your details below and we'll confirm your booking on WhatsApp.
                            </DialogDescription>
                        </DialogHeader>
                        <PackageBookingForm tourName={pkg.name} />
                    </div>
                </DialogContent>
            </Dialog>

           <DialogClose asChild>
                <Button size="lg" variant="secondary" className="w-full rounded-xl h-10 bg-red-500/10 text-red-500 hover:bg-red-500/20">Close</Button>
            </DialogClose>
        </div>
      </div>
    </DialogContent>
);

const PackageCardSkeleton = () => (
    <div className="shadow-lg rounded-2xl bg-card border-none overflow-hidden h-full flex flex-col">
        <Skeleton className="h-[250px] w-full" />
        <div className="p-4 bg-card rounded-t-xl relative -mt-6">
            <div className="flex justify-between items-center">
                <div>
                    <Skeleton className="h-5 w-32 mb-2" />
                    <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-8 w-16 rounded-md" />
            </div>
            <Separator className="my-3" />
            <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                    <Skeleton className="h-4 w-12 mx-auto mb-1" />
                    <Skeleton className="h-3 w-16 mx-auto" />
                </div>
                <div>
                    <Skeleton className="h-4 w-10 mx-auto mb-1" />
                    <Skeleton className="h-3 w-12 mx-auto" />
                </div>
                <div>
                    <Skeleton className="h-4 w-14 mx-auto mb-1" />
                    <Skeleton className="h-3 w-14 mx-auto" />
                </div>
            </div>
        </div>
    </div>
);


export default function TourPackagesPage({ initialPackages }: { initialPackages: Package[] }) {
  const [packages, setPackages] = React.useState<Package[]>(initialPackages);
  const [isLoading, setIsLoading] = React.useState(initialPackages.length === 0);

  React.useEffect(() => {
    const packagesCollection = collection(db, 'packages');
    const q = query(packagesCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      if (querySnapshot.empty && querySnapshot.metadata.fromCache) return;
      const allPackages = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Package));
      setPackages(allPackages);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching packages: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const featuredPackage = packages.find(p => p.isFeatured) || (packages.length > 0 ? packages[0] : null);
  const otherPackages = packages.filter(p => p.id !== featuredPackage?.id);

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1">
        <section className="w-full py-12 md:py-16 lg:py-20 bg-background">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col items-center space-y-4 text-center mb-12">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  Featured Tour Package
                </h1>
              </div>
            </div>

            {isLoading ? (
                 <div className="max-w-lg mx-auto">
                    <Card className="shadow-xl rounded-3xl bg-card border-none overflow-hidden">
                        <Skeleton className="h-[400px] w-full" />
                        <div className="p-6 bg-card rounded-t-3xl relative -mt-8">
                            <div className="flex justify-between items-center">
                                <div>
                                    <Skeleton className="h-5 w-32 mb-2" />
                                    <Skeleton className="h-3 w-24" />
                                </div>
                                <Skeleton className="h-9 w-24 rounded-md" />
                            </div>
                            <Separator className="my-4" />
                             <div className="grid grid-cols-3 gap-4 text-center">
                                <div>
                                    <Skeleton className="h-5 w-16 mx-auto mb-1" />
                                    <Skeleton className="h-3 w-14 mx-auto" />
                                </div>
                                <div>
                                    <Skeleton className="h-5 w-10 mx-auto mb-1" />
                                    <Skeleton className="h-3 w-16 mx-auto" />
                                </div>
                                <div>
                                    <Skeleton className="h-5 w-20 mx-auto mb-1" />
                                    <Skeleton className="h-3 w-20 mx-auto" />
                                </div>
                            </div>
                        </div>
                    </Card>
                 </div>
            ) : featuredPackage ? (
                <Card className="max-w-lg mx-auto shadow-xl rounded-3xl bg-card border-none overflow-hidden">
                  <div className="relative">
                    <div className="relative h-[400px]">
                      {featuredPackage.offer && (
                        <div className="absolute top-4 right-4 bg-green-500/50 backdrop-blur-sm text-white text-sm font-bold px-3 py-1 rounded-full z-10">
                          {featuredPackage.offer}
                        </div>
                      )}
                      <Image
                        src={featuredPackage.image}
                        alt={featuredPackage.name}
                        fill
                        className="object-cover"
                        data-ai-hint={featuredPackage.imageHint}
                      />
                    </div>
                    <div className="p-6 bg-card rounded-t-3xl relative -mt-8">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-bold text-lg">{featuredPackage.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {featuredPackage.subtitle}
                          </p>
                        </div>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button className="bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 backdrop-blur-sm font-semibold">View More</Button>
                          </DialogTrigger>
                          <PackagePopup pkg={featuredPackage} />
                        </Dialog>
                      </div>

                      <Separator className="my-4" />

                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <p className="text-lg font-bold">{featuredPackage.duration}</p>
                          <p className="text-xs text-muted-foreground">Duration</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold">{featuredPackage.groupSize}</p>
                          <p className="text-xs text-muted-foreground">Min Group</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold">{featuredPackage.price}</p>
                          <p className="text-xs text-muted-foreground">Per Person</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
            ) : (
              <p className="text-muted-foreground text-center py-8">No featured package available right now.</p>
            )}
          </div>

          <div className="container mx-auto px-4 md:px-6 mt-16">
            <div className="flex flex-col items-center space-y-4 text-center mb-12">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">
                  More Packages
                </h2>
            </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                {isLoading ? (
                    Array.from({ length: 6 }).map((_, index) => <PackageCardSkeleton key={index} />)
                ) : (
                    otherPackages.map((pkg, index) => (
                      <div key={index}>
                          <Card className="shadow-lg rounded-2xl bg-card border-none overflow-hidden h-full flex flex-col">
                            <div className="relative">
                              <div className="relative aspect-video w-full">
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
                                      <Button size="sm" className="bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 backdrop-blur-sm font-semibold">More</Button>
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
                    ))
                )}
              </div>
          </div>
        </section>
      </main>
      <AppBottomNavigation />
    </div>
  );
}
