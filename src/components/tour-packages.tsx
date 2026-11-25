"use client";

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
  DialogClose,
} from '@/components/ui/dialog';
import { MapPin, Heart, MessageCircle, CheckCircle, XCircle, Info, Sparkles, X } from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { logAnalyticsEvent } from '@/lib/analytics';
import PackageBookingForm from './package-booking-form';
import { Skeleton } from './ui/skeleton';
import { Package } from '@/lib/firebase/packages';
import PackageDetail from './package-detail';

// Reusable stateful image components with fade-in animation to solve choppy loading

// Pexels serves 6000px+ originals by default; ask for a web-sized copy instead.
const sizedImageUrl = (url?: string) => {
  if (url && url.includes("images.pexels.com") && !url.includes("?")) {
    return `${url}?auto=compress&cs=tinysrgb&w=1200`;
  }
  return url;
};

// Image that fades in once loaded. Starts visible if the browser already has it, and
// falls back to visible after a short delay so a missed onLoad never leaves it hidden.
const StatefulImage = ({
  src,
  alt,
  fill,
  priority,
  sizes,
  className,
  ...props
}: any) => {
  const [isLoaded, setIsLoaded] = useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Image
      ref={(img: HTMLImageElement | null) => {
        if (img?.complete && img.naturalWidth > 0) setIsLoaded(true);
      }}
      src={sizedImageUrl(src) || "https://images.unsplash.com/photo-1570129476815-ba368ac77013?w=500&auto=format&fit=crop&q=60"}
      alt={alt || "Tour destination"}
      fill={fill}
      priority={priority}
      sizes={sizes}
      onLoad={() => setIsLoaded(true)}
      onError={() => setIsLoaded(true)}
      className={`${className} transition-opacity duration-500 ease-out ${isLoaded ? "opacity-100" : "opacity-0"}`}
      {...props}
    />
  );
};

const PopupImage = ({ src, alt }: { src: string; alt: string }) => {
  return (
    <div className="relative h-[250px] w-full shrink-0 bg-muted/30">
      <StatefulImage
        src={src}
        alt={alt}
        fill
        sizes="(max-w-768px) 100vw, 450px"
        className="object-cover"
      />
    </div>
  );
};

const GalleryImage = ({ src, alt, hint }: { src: string; alt: string; hint: string }) => {
  return (
    <div className="aspect-square relative rounded-xl overflow-hidden cursor-pointer bg-muted/20">
      <StatefulImage
        src={src}
        alt={alt}
        fill
        sizes="(max-w-640px) 80px, 120px"
        className="object-cover hover:scale-105"
        data-ai-hint={hint}
      />
    </div>
  );
};

const FeaturedImage = ({ src, alt, hint, offer }: { src: string; alt: string; hint?: string; offer?: string }) => {
  return (
    <div className="relative h-[400px] bg-muted/30 w-full overflow-hidden">
      {offer && (
        <div className="absolute top-4 right-4 bg-green-500/80 backdrop-blur-sm text-white text-sm font-bold px-3 py-1 rounded-full z-10 shadow-md">
            {offer}
        </div>
      )}
      <StatefulImage
        src={src}
        alt={alt}
        fill
        sizes="(max-w-768px) 100vw, 600px"
        priority
        className="object-cover hover:scale-105"
        data-ai-hint={hint}
      />
    </div>
  );
};

const CardImage = ({ src, alt, hint, offer }: { src: string; alt: string; hint?: string; offer?: string }) => {
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-muted/20">
      {offer && (
        <div className="absolute top-3 right-3 bg-green-500/80 backdrop-blur-sm text-white text-xs font-bold px-2 py-0.5 rounded-full z-10 shadow-sm">
          {offer}
        </div>
      )}
      <StatefulImage
        src={src}
        alt={alt}
        fill
        sizes="(max-w-640px) 100vw, (max-w-1024px) 50vw, 380px"
        className="object-cover hover:scale-105"
        data-ai-hint={hint}
      />
    </div>
  );
};

export const PackagePopup = ({ pkg }: { pkg: Package }) => <PackageDetail pkg={pkg} />;

const PackageCardSkeleton = () => (
    <div className="shadow-lg rounded-2xl bg-card border-none overflow-hidden h-full flex flex-col">
        <Skeleton className="aspect-video w-full" />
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

type TourPackagesProps = {
    packages?: Package[];
}

export default function TourPackages({ packages = [] }: TourPackagesProps) {

  const featuredPackage = packages.find(p => p.isFeatured) || (packages.length > 0 ? packages[0] : null);
  const otherPackages = packages.filter(p => p.id !== featuredPackage?.id);

  return (
    <section id="packages" className="w-full scroll-mt-20 py-12 md:py-16 lg:py-20 bg-background">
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
        
        {featuredPackage ? (
             <Card className="max-w-lg mx-auto shadow-xl rounded-3xl bg-card border-none overflow-hidden">
              <div className="relative">
                <FeaturedImage 
                  src={featuredPackage.image} 
                  alt={featuredPackage.name} 
                  hint={featuredPackage.imageHint} 
                  offer={featuredPackage.offer} 
                />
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
                        <Button
                          onClick={() => logAnalyticsEvent('view_package_details', { package_name: featuredPackage.name, from: 'featured_card' })}
                          className="bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 backdrop-blur-sm font-semibold">
                          View More
                        </Button>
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
        ): (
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
            {otherPackages.length > 0 ? (
                otherPackages.map((pkg, index) => (
                  <div key={index}>
                      <Card className="shadow-lg rounded-2xl bg-card border-none overflow-hidden h-full flex flex-col">
                        <div className="relative">
                          <CardImage 
                            src={pkg.image} 
                            alt={pkg.name} 
                            hint={pkg.imageHint} 
                            offer={pkg.offer} 
                          />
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
                                  <Button size="sm" onClick={() => logAnalyticsEvent('view_package_details', { package_name: pkg.name, from: 'more_packages' })} className="bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 backdrop-blur-sm font-semibold">More</Button>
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
            ) : (
                 <p className="text-muted-foreground text-center py-8 col-span-full">No other packages available right now.</p>
            )}
          </div>
      </div>
    </section>
  );
}

