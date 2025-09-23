import { Card, CardContent } from '@/components/ui/card';
import { Award, Heart, Map } from 'lucide-react';

const features = [
  {
    icon: <Award className="h-8 w-8 text-primary" />,
    title: '35+ Years',
    description: 'Of Experience',
  },
  {
    icon: <Heart className="h-8 w-8 text-primary fill-primary" />,
    title: '50K+ Happy',
    description: 'Travelers',
  },
  {
    icon: <Map className="h-8 w-8 text-primary" />,
    title: '500+',
    description: 'Destinations',
  },
];

export default function WhyChooseUs() {
  return (
    <section className="w-full py-12 md:py-16 lg:py-20 bg-muted/20">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              Why Choose Sanzari?
            </h2>
            <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              India&apos;s #1 premium tour operator, trusted by families since 1988.
            </p>
          </div>
        </div>
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-12">
          {features.map((feature, index) => (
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
