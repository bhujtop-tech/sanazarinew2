import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const TrailMapIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    width="100"
    height="60"
    viewBox="0 0 100 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M85.208 23.3331C80.833 13.3331 70 12.0831 65.417 13.7498C58.333 16.2498 52.5 24.1665 50.833 29.5831C49.167 35.4165 48.333 41.2498 46.25 46.6665C44.167 52.0831 39.167 55.4165 33.75 54.9998C28.333 54.5831 23.333 50.8331 20.833 46.2498C18.333 41.6665 18.75 35.8331 20.417 30.8331C22.083 25.8331 25.417 22.0831 30.417 20.4165C35.417 18.7498 41.25 19.5831 45.833 22.4998"
      stroke="#E0E0E0"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M47.917 23.75C48.5837 23.75 49.1253 23.2083 49.1253 22.5417C49.1253 21.875 48.5837 21.3333 47.917 21.3333C47.2503 21.3333 46.7087 21.875 46.7087 22.5417C46.7087 23.2083 47.2503 23.75 47.917 23.75Z"
      fill="black"
    />
  </svg>
);


export default function TourPackages() {
  return (
    <section className="w-full py-12 md:py-16 lg:py-20 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center mb-12">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Featured Hike</h2>
            <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Discover one of the most beautiful trails in the world.
            </p>
          </div>
        </div>
        
        <Card className="max-w-lg mx-auto shadow-xl rounded-3xl bg-card border-none overflow-hidden">
          <div className="relative h-[450px]">
            <Image
              src={`https://picsum.photos/seed/hike/800/600`}
              alt="Embercrest Ridge"
              fill
              className="object-cover"
              data-ai-hint="mountain ridge skyscraper"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
            
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start text-white">
              <div>
                <h3 className="text-xl font-bold">Embercrest Ridge</h3>
                <p className="text-sm text-gray-300">Silverpine Mountains</p>
              </div>
              <Button variant="secondary" className="bg-gray-800/80 text-white rounded-xl backdrop-blur-sm border border-gray-600">Directions</Button>
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-6 bg-card rounded-t-3xl">
                <div className="grid grid-cols-3">
                  <div className="col-span-2">
                    <p className="font-bold text-lg">Hard</p>
                    <p className="text-xs text-muted-foreground">1886 by Helen Rowe & Elias Mendez</p>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Card className="flex items-center justify-center p-2 rounded-2xl bg-muted/50 w-28 h-20">
                        <TrailMapIcon />
                    </Card>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-lg font-bold">12.4km</p>
                    <p className="text-xs text-muted-foreground">Distance</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">870m</p>
                    <p className="text-xs text-muted-foreground">Elevation</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">4h 45m</p>
                    <p className="text-xs text-muted-foreground">Duration</p>
                  </div>
                </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
