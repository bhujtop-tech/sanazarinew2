import * as React from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Mountain, Plus } from 'lucide-react';

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const cardData = [
  {
    id: 1,
    seed: '1',
    title: 'Kashmir Tour',
    imageHint: 'kashmir valley',
  },
  {
    id: 2,
    seed: '2',
    title: 'Ladakh Adventure',
    imageHint: 'ladakh mountains',
  },
  {
    id: 3,
    seed: '3',
    title: 'Goa Beaches',
    imageHint: 'goa beach',
  },
  {
    id: 4,
    seed: '4',
    title: 'Kerala Backwaters',
    imageHint: 'kerala backwaters',
  },
  {
    id: 5,
    seed: '5',
    title: 'Rajasthan Forts',
    imageHint: 'rajasthan fort',
  },
  {
    id: 6,
    seed: '6',
    title: 'Shimla Hills',
    imageHint: 'shimla hills',
  },
  {
    id: 7,
    seed: '7',
    title: 'Mumbai City',
    imageHint: 'mumbai skyline',
  },
  {
    id: 8,
    seed: '8',
    title: 'Agra Taj',
    imageHint: 'taj mahal',
  },
  {
    id: 9,
    seed: '9',
    title: 'Varanasi Ghats',
    imageHint: 'varanasi ganges',
  },
  {
    id: 10,
    seed: '10',
    title: 'Delhi Monuments',
    imageHint: 'delhi monument',
  },
];

export default function HeroSection() {
  return (
    <section className="w-full py-12 md:py-16">
      <div className="container mx-auto px-4 md:px-6">
        <Carousel
          opts={{
            align: 'start',
            loop: true,
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {cardData.map((item, index) => (
              <CarouselItem
                key={item.id}
                className={cn(
                  'basis-1/2 md:basis-1/2 lg:basis-1/3 min-w-0 pl-4 animate-sway',
                  index % 2 === 0 ? 'animation-delay-0' : 'animation-delay-500'
                )}
              >
                <div className="p-1">
                  <Card className="overflow-hidden rounded-2xl border-none">
                    <CardContent className="flex aspect-[3/4] items-center justify-center p-0 relative">
                      <Image
                        src={`https://picsum.photos/seed/${item.seed}/600/800`}
                        alt={item.title}
                        fill
                        className="object-cover"
                        data-ai-hint={item.imageHint}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                      <div className="relative flex flex-col h-full w-full p-4 text-white">
                        <div className="flex-1">
                          <h3 className="text-base font-bold">
                            {item.title.split(' ')[0]}
                          </h3>
                          <h3 className="text-base font-bold">
                            {item.title.split(' ')[1]}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Mountain className="w-3 h-3" />
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                            <span className="text-[10px] font-medium">
                              Connected
                            </span>
                          </div>
                        </div>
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
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex" />
          <CarouselNext className="hidden md:flex" />
        </Carousel>
      </div>
    </section>
  );
}
