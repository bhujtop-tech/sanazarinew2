
"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Heart, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { getHomePageSettings, HomePageSettings } from '@/lib/firebase/settings';
import { Skeleton } from './ui/skeleton';

const cardData = [
  {
    id: 1,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiPs4afb8fpgP_fiUKrCmD5Rzk1P5ohCne4Z5M2314amQthyLWepuHQgfKg6CQL0IjsBKfowm-crT_jRPgtYd6JtT5CFj7Hop5wfuk1Z1kZGC5e6WSSMpj1I2G1w1tmOwzTA6qB5E49ZkiciOPSbEHt0w0H580ZyZMx8AehbQGvQTPKV1tgKE1fYXeRLy4/s320/10.jpg',
    altText: 'Beautiful destination 1',
  },
  {
    id: 2,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhXzOrPZHY7rVhBOcg5lZO_SpLC2LpViZPDUgnA7Pu4lNH22DP6YxOLbKWlNVqIf5M8SuCtCrDisMKrndTsO657ho81J0SrQd0SDxYtS1dAnd4M70uKi16-pEBmJPGWnNjOn4oZIaj12SXpIY1gZWrCMXmgjsxdJn_XBpQwbFy1A86ZT__Wz3H5rHf7zqE/s1350/2.jpg',
    altText: 'Beautiful destination 2',
  },
  {
    id: 3,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEibn4JVCQYngES8WuOorpTqhk4s6ZgkBov-Cz5MFA9u7QjkA14BsQDVmUvtOWUAVW9cZGOA3mBPA0Luw_FN1PNxpCV42pDzMv1Vfz3Ks4ACMjqs_XH4b9Ztr_REtxvuBkcHLzz5K-GTBa7j9yugMTbozsVShmHkfRLCl8fMzKp-LmKJ4VyZv9ItdXg0EDg/s1345/3.jpg',
    altText: 'Beautiful destination 3',
  },
  {
    id: 4,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgk4hIl7LCLc8gM1rW0URiega0u2DFGXZlpw2IyTo6ZjZyXwKdntpXuphvfiZL-oFLHJx0DvALhUVAoBWOAypVvGV3eDTABhPEqP0dv1JHqDuKhLQNZRFFvj7-7Cq22-CKc1gepBre6DMJ4oerxONqY-2r3t3wAIwkzk_agh4vdNHSbKFlrxAdHLY62k5I/s1410/4.jpg',
    altText: 'Beautiful destination 4',
  },
  {
    id: 5,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgnBBwNyrTwjVK198bfCX9wrLxXjgTYEOMCfumbCyKZJGb9UzbpdDHKwXn9s4G4aFzcO7RpW7kYaP_OrZ3NNFnlbC7RZPOxgOCR3-dH0WmG89JTHtAvfurBJjqXY48UochQsml37eCgH20raFlnLsMRUdtIJlyi_8dNkMNAL8HIyzr-_wo7UpvXt5rrceo/s320/5.jpg',
    altText: 'Beautiful destination 5',
  },
  {
    id: 6,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgeZ4DdBI1tBZwzHZd83pX9ZlMKXV3Ivrv7rZPdWz0IZ4VDSnu9HtBtBi7_wdiA4OLuo6gEbu11Uh0qfNiJJ-767tutZmDaESENkuAlbnUK2Hj-SjdDGUylzFTgC5gK0c_fyW6RjPU3QpbFRif3oVuS4LnWn0RSje2XGaLdH19cSrtJ_IjHQbgcNSTZWEQ/s1920/6.jpg',
    altText: 'Beautiful destination 6',
  },
];

const extendedCardData = cardData.concat(cardData);

export default function HeroSection() {
  const autoplay = React.useRef(Autoplay({ delay: 5000, stopOnInteraction: false }));
  const [settings, setSettings] = React.useState<HomePageSettings['hero'] | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  
  const [emblaRef] = useEmblaCarousel({ loop: true, align: 'start' }, [
    autoplay.current,
  ]);
  
  React.useEffect(() => {
    async function fetchSettings() {
      const fetchedSettings = await getHomePageSettings();
      if (fetchedSettings) {
        setSettings(fetchedSettings.hero);
      }
      setIsLoading(false);
    }
    fetchSettings();
  }, []);

  return (
    <section className="w-full overflow-hidden">
      <div className="container mx-auto px-4 md:px-6 pt-12 md:pt-16">
        <div className="text-center mb-8">
            {isLoading ? (
                <>
                    <Skeleton className="h-10 w-96 max-w-full mx-auto" />
                    <Skeleton className="h-16 w-[600px] max-w-full mx-auto mt-4" />
                    <Skeleton className="h-12 w-[450px] max-w-full mx-auto mt-2" />
                </>
            ) : settings ? (
                <>
                    <div className="inline-block rounded-full border px-4 py-2">
                        <h2 className="font-bold tracking-tight text-xs sm:text-base">
                        {settings.badgeText}
                        </h2>
                    </div>
                    <h1 className="text-2xl md:text-6xl font-bold mt-4 drop-shadow-sm">
                        {settings.title} <span>{settings.titleGradient}</span>
                    </h1>
                    <p className="text-xl md:text-4xl font-serif text-muted-foreground italic mt-2 drop-shadow-sm">
                        {settings.subtitle} <span>{settings.subtitleColor}</span>
                    </p>
                </>
            ) : null}
        </div>
      </div>
      <div className="relative z-10 -mt-4">
        <div className="embla-hero" ref={emblaRef}>
          <div className="embla-hero__container">
            {extendedCardData.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="embla__slide-hero"
              >
                <Card className="relative overflow-hidden rounded-2xl border-none mt-4 shadow-lg hover:shadow-2xl transition-shadow duration-300 bg-card">
                  <div className="aspect-square">
                     <Image
                        src={item.imageUrl}
                        alt={item.altText}
                        fill
                        className="object-cover"
                      />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4 flex justify-center items-center">
                    <Button
                      variant="ghost"
                      className="bg-white/30 backdrop-blur-sm hover:bg-white/40 text-white rounded-xl text-xs h-8"
                    >
                      <Heart className="w-3 h-3 mr-1" />
                      Memories
                    </Button>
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
