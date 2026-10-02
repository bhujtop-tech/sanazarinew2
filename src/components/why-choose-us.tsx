
'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Award, Heart, Map } from 'lucide-react';
import type { HomePageSettings } from '@/lib/firebase/settings';

const iconMap = {
  Award: <Award className="h-6 w-6" />,
  Heart: <Heart className="h-6 w-6 fill-current" />,
  Map: <Map className="h-6 w-6" />,
};

type WhyChooseUsProps = {
  settings?: HomePageSettings['whyChooseUs'] | null | undefined;
};

export default function WhyChooseUs({ settings }: WhyChooseUsProps) {
  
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
    <section className="w-full py-12 md:py-16 lg:py-20 bg-muted/20 dark:bg-muted/5 border-t border-border/20">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center mb-6">
            {settings ? (
                <div className="space-y-2">
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent pb-1">
                    {settings.title}
                    </h2>
                    <p className="max-w-[700px] text-muted-foreground md:text-lg">
                    {settings.subtitle}
                    </p>
                </div>
            ) : null}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto py-12">
          {features.map((feature, index) => (
            <Card key={index} className="w-full bg-card/60 dark:bg-card/35 backdrop-blur-sm border border-border/50 hover:border-emerald-500/20 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 rounded-2xl shadow-sm">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-4">
                <div className="p-4 bg-primary/10 dark:bg-emerald-500/10 text-primary dark:text-emerald-400 rounded-2xl shrink-0 flex items-center justify-center shadow-inner">
                  {feature.icon}
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold tracking-tight text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
