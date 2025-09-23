"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Mountain, Plus } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';

import { Card, CardContent } from '@/components/ui/card';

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

const TWEEN_FACTOR = 4.2;

const numberWithinRange = (number: number, min: number, max: number): number =>
  Math.min(Math.max(number, min), max);

export default function HeroSection() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
  });
  const [tweenValues, setTweenValues] = useState<number[]>([]);

  const onScroll = useCallback(() => {
    if (!emblaApi) return;

    const engine = emblaApi.internalEngine();
    const scrollProgress = emblaApi.scrollProgress();

    const styles = emblaApi.scrollSnapList().map((scrollSnap, index) => {
      let diffToTarget = scrollSnap - scrollProgress;

      if (engine.options.loop) {
        engine.slideLooper.loopPoints.forEach((loopItem) => {
          const target = loopItem.target();
          if (index === loopItem.index && target !== 0) {
            const sign = Math.sign(target);
            if (sign === -1) diffToTarget = scrollSnap - (1 + scrollProgress);
            if (sign === 1) diffToTarget = scrollSnap + (1 - scrollProgress);
          }
        });
      }
      const tweenValue = 1 - Math.abs(diffToTarget * TWEEN_FACTOR);
      return numberWithinRange(tweenValue, 0, 1);
    });
    setTweenValues(styles);
  }, [emblaApi, setTweenValues]);

  useEffect(() => {
    if (!emblaApi) return;
    onScroll();
    emblaApi.on('scroll', onScroll);
    emblaApi.on('reInit', onScroll);
  }, [emblaApi, onScroll]);

  return (
    <section className="w-full py-12 md:py-16 overflow-hidden">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center mb-8">
          <div className="inline-block rounded-full border px-4 py-2">
            <h2 className="font-bold tracking-tight text-sm sm:text-base">
              🥇 ⭐ INDIA&apos;S #1 PREMIUM TOUR OPERATOR ⭐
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
            <span className="bg-gradient-to-r from-orange-400 to-orange-600 bg-clip-text text-transparent">
              Sanzari
            </span>{' '}
            Tourism
          </p>
        </div>
        <div className="embla" ref={emblaRef}>
          <div className="embla__container" style={{ perspective: '1000px' }}>
            {cardData.map((item, index) => (
              <div
                key={item.id}
                className="embla__slide"
              >
                <div 
                  className="p-4 h-full"
                  style={{
                    ...(tweenValues.length && {
                      transform: `rotateY(${(1 - tweenValues[index]) * -45}deg)`,
                      opacity: tweenValues[index] * 0.5 + 0.5,
                    }),
                  }}
                  >
                  <Card className="overflow-hidden rounded-2xl border-none h-full">
                    <CardContent className="flex aspect-[3/4] items-center justify-center p-0 relative h-full">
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
                          <h3 className="text-sm font-bold">
                            {item.title.split(' ')[0]}
                          </h3>
                          <h3 className="text-sm font-bold">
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
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
