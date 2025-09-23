import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function TourPackages() {
  return (
    <section className="w-full py-12 md:py-16 lg:py-20 bg-background">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center space-y-4 text-center mb-12">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
              Featured Hike
            </h2>
            <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Discover one of the most beautiful trails in the world.
            </p>
          </div>
        </div>

        <Card className="max-w-lg mx-auto shadow-xl rounded-3xl bg-card border-none overflow-hidden">
          <div className="relative h-[500px]">
            <Image
              src={`https://preview--sanzariv2-00.lovable.app/lovable-uploads/2c80e0d4-9352-4cd2-9edb-fb3188faa641.png`}
              alt="Embercrest Ridge"
              fill
              className="object-cover"
              data-ai-hint="kashmir valley"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

            <div className="absolute inset-0 p-6 flex justify-between items-end text-white">
              <div>
                <h3 className="text-xl font-bold">Embercrest Ridge</h3>
                <p className="text-sm text-gray-300">Silverpine Mountains</p>
              </div>
              <Button
                variant="secondary"
                className="bg-gray-800/80 text-white rounded-xl backdrop-blur-sm border border-gray-600"
              >
                Directions
              </Button>
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-6 bg-card rounded-t-3xl">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-lg">Kasmir Package</p>
                  <p className="text-xs text-muted-foreground">
                    1886 by Helen Rowe & Elias Mendez
                  </p>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">View More</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Embercrest Ridge Details</DialogTitle>
                      <DialogDescription>
                        Full details about the beautiful Embercrest Ridge hike.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="space-y-2">
                        <h4 className="font-semibold">About the hike</h4>
                        <p className="text-sm text-muted-foreground">
                          The Embercrest Ridge is a challenging but rewarding
                          hike that offers stunning panoramic views of the
                          Silverpine Mountains. The trail is well-maintained
                          and takes you through a variety of terrains,
                          including lush forests and rocky ridges.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-semibold">What to bring</h4>
                        <ul className="list-disc list-inside text-sm text-muted-foreground">
                          <li>Sturdy hiking boots</li>
                          <li>At least 2 liters of water</li>
                          <li>Snacks and a packed lunch</li>
                          <li>Sunscreen and a hat</li>
                          <li>A camera to capture the views!</li>
                        </ul>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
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
