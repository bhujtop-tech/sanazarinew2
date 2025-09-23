import { Card, CardContent } from '@/components/ui/card';
import { Award, Heart, Map } from 'lucide-react';

const features = [
  {
    icon: <Award className="w-10 h-10 text-primary" />,
    title: '35+ Years',
    description: 'Of Experience',
  },
  {
    icon: <Heart className="w-10 h-10 text-primary fill-primary" />,
    title: '50K+ Happy',
    description: 'Travelers',
  },
  {
    icon: <Map className="w-10 h-10 text-primary" />,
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
        <div className="mx-auto grid max-w-5xl grid-cols-3 items-start gap-4 py-12 md:gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="flex flex-col items-center justify-start p-4 text-center shadow-md transition-transform hover:scale-105 hover:shadow-xl rounded-2xl h-full">
              <CardContent className="flex flex-col items-center gap-0 p-0">
                {feature.icon}
                <div className='mt-2'>
                  <p className="text-lg md:text-2xl font-bold leading-tight">{feature.title}</p>
                  <p className="text-xs md:text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
