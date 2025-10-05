
'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Award, Heart, Map, Loader2 } from 'lucide-react';
import { getHomePageSettings, HomePageSettings } from '@/lib/firebase/settings';
import { Skeleton } from './ui/skeleton';

const iconMap = {
  Award: <Award className="h-8 w-8 text-primary" />,
  Heart: <Heart className="h-8 w-8 text-primary fill-primary" />,
  Map: <Map className="h-8 w-8 text-primary" />,
};

export default function WhyChooseUs() {
  const [settings, setSettings] = useState<HomePageSettings['whyChooseUs'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    async function fetchSettings() {
      const fetchedSettings = await getHomePageSettings();
      if (fetchedSettings) {
        setSettings(fetchedSettings.whyChooseUs);
      }
      setIsLoading(false);
    }
    fetchSettings();
  }, []);
  
  const features = settings ? [
    {
      icon: iconMap.Award,
      title: settings.feature1Title,
      description: settings.feature1Desc,
    },
    {
      icon: iconMap.Heart,
      title: settings.feature2Title,
      description: settings.feature2Desc,
    },
    {
      icon: iconMap.Map,
      title: settings.feature3Title,
      description: settings.feature3Desc,
    },
  ] : [];

  return (
    <section className="w-full py-12 md:py-16 lg:py-20 bg-muted/20">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center">
            {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-10 w-80 mx-auto" />
                    <Skeleton className="h-6 w-[500px] max-w-full mx-auto" />
                </div>
            ) : settings ? (
                <div className="space-y-2">
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                    {settings.title}
                    </h2>
                    <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                    {settings.subtitle}
                    </p>
                </div>
            ) : null}
        </div>
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-12">
          {isLoading ? (
            Array.from({length: 3}).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-2xl" />
            ))
          ) : features.map((feature, index) => (
            <Card key={index} className="w-full shadow-md transition-transform hover:scale-105 hover:shadow-xl rounded-2xl">
              <CardContent className="flex flex-row items-center gap-4 p-4">
                {feature.icon}
                <div className="text-left">
                  <p className="text-xl font-bold">{feature.title}</p>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
