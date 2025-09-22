import * as React from 'react';
import Image from 'next/image';

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card, CardContent } from '@/components/ui/card';

const cardData = [
  {
    id: 1,
    seed: '1',
    title: 'Discover the Alps',
    description: 'Breathtaking views and serene landscapes.',
    imageHint: 'mountain landscape',
  },
  {
    id: 2,
    seed: '2',
    title: 'Urban Exploration',
    description: 'Navigate the bustling city streets.',
    imageHint: 'city street',
  },
  {
    id: 3,
    seed: '3',
    title: 'Oceanic Wonders',
    description: 'Dive deep into the blue abyss.',
    imageHint: 'ocean reef',
  },
  {
    id: 4,
    seed: '4',
    title: 'Forest Trails',
    description: 'Get lost in the dense greenery.',
    imageHint: 'forest path',
  },
  {
    id: 5,
    seed: '5',
    title: 'Desert Dunes',
    description: 'Experience the vastness of the desert.',
    imageHint: 'desert sand',
  },
  {
    id: 6,
    seed: '6',
    title: 'Ancient Ruins',
    description: 'Explore historical civilizations.',
    imageHint: 'ancient ruins',
  },
  {
    id: 7,
    seed: '7',
    title: 'Modern Architecture',
    description: 'Admire contemporary designs.',
    imageHint: 'modern architecture',
  },
  {
    id: 8,
    seed: '8',
    title: 'Tropical Paradise',
    description: 'Relax on pristine beaches.',
    imageHint: 'tropical beach',
  },
  {
    id: 9,
    seed: '9',
    title: 'Winter Wonderland',
    description: 'Enjoy the snowy landscapes.',
    imageHint: 'snowy landscape',
  },
  {
    id: 10,
    seed: '10',
    title: 'Night Sky',
    description: 'Gaze at the stars and galaxies.',
    imageHint: 'night sky',
  },
];

export default function HeroSection() {
  return (
    <section className="w-full py-12 md:py-24 lg:py-32">
      <div className="container mx-auto px-4 md:px-6">
        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl text-center mb-8">
          Explore Our Features
        </h2>
        <Carousel
          opts={{
            align: 'start',
            loop: true,
          }}
          className="w-full"
        >
          <CarouselContent>
            {cardData.map((item) => (
              <CarouselItem key={item.id} className="basis-1/3">
                <div className="p-1">
                  <Card>
                    <CardContent className="flex flex-col aspect-[9/16] items-center justify-center p-0 relative">
                      <Image
                        src={`https://picsum.photos/seed/${item.seed}/400/711`}
                        alt={item.title}
                        fill
                        className="object-cover rounded-lg"
                        data-ai-hint={item.imageHint}
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-4 rounded-b-lg">
                        <h3 className="text-lg font-semibold">{item.title}</h3>
                        <p className="text-sm text-gray-300">
                          {item.description}
                        </p>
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
