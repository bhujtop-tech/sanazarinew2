"use client";

import React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';

import { Card, CardContent } from '@/components/ui/card';

const cardData = [
  {
    id: 1,
    imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg4NAu7imdhgruZLgJdJ333txU4UBx_sRU1V_N-Y_w9I3S-ul7dmqvPGeRTpk9yx1g5Db3MdAm9Wl99JqPeLbbN5A5Po1bA9R-iCRoEFM9ZeFjc9Q85-HcjU479TLzFVXCATihhEZRiALJ5Cme2SSfET5Rv-VkNUfnbeD2pW7nMdihwFx7yNbHV2FqrEl0/s2352/1.jpg',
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

export default function HeroSection() {
  const [emblaRef] = useEmblaCarousel(
    {
      loop: true,
      align: 'center',
    },
    [Autoplay({ playOnInit: true, delay: 3000 })]
  );

  return (
    <section className="w-full py-12 md:py-16 overflow-hidden">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center mb-8">
          <div className="inline-block rounded-full border px-4 py-2">
            <h2 className="font-bold tracking-tight text-sm sm:text-base">
              🥇 ⭐ INDIA'S #1 PREMIUM TOUR OPERATOR ⭐
            </h2>
          </div>
          <h1 className="text-3xl md:text-6xl font-bold mt-4 drop-shadow-sm">
            Discover Incredible{' '}
            <span className="bg-gradient-to-r from-orange-500 via-white to-green-500 bg-clip-text text-transparent bg-[length:200%_auto] animate-text-gradient">
              India
            </span>
          </h1>
          <p className="text-xl md:text-4xl font-serif text-muted-foreground italic mt-2 drop-shadow-sm">
            with{' '}
            <span className="bg-gradient-to-r from-orange-400 to-orange-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-text-gradient">
              Sanzari
            </span>{' '}
            Tourism
          </p>
        </div>
      </div>
      <div className="relative z-10 -mt-4">
        <div className="embla" ref={emblaRef}>
          <div className="embla__container">
            {cardData.map((item, index) => (
              <div
                key={item.id}
                className="embla__slide-hero h-full animate-sway relative"
                style={{ animationDelay: `${index * 150}ms`, animationDuration: '6s' }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-4 w-0.5 bg-gray-300"></div>
                <Card className="overflow-hidden rounded-2xl border-none h-full mt-4 shadow-lg hover:shadow-2xl transition-shadow duration-300">
                  <CardContent className="flex aspect-[9/16] items-end justify-center p-0 relative h-full">
                    <Image
                      src={item.imageUrl}
                      alt={item.altText}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                    <div className="relative flex flex-col h-full w-full p-4 text-white">
                      <div className="flex-1"></div>
                      <Button
                        variant="ghost"
                        className="bg-white/30 backdrop-blur-sm hover:bg-white/40 text-white rounded-xl w-full text-xs h-8"
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Book Tour
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
