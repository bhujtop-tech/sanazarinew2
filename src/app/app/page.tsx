
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Plane, MountainSnow, CloudSun, Calendar } from 'lucide-react';
import BottomNavigation from '@/components/bottom-navigation';
import Header from '@/components/header';


export default function AppHomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20">
      <Header />
      <main className="flex-1 p-4 md:p-6">
        <div className="mb-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-primary">
              <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
              <AvatarFallback>U</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold">Welcome Back, User!</h1>
              <p className="text-muted-foreground">Ready for your next adventure?</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium">Ongoing Tours</CardTitle>
              <Plane className="w-5 h-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Manali Trip</div>
              <p className="text-xs text-muted-foreground">2 of 5 days completed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium">Kashmir Weather</CardTitle>
              <CloudSun className="w-5 h-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">14°C, Sunny</div>
              <p className="text-xs text-muted-foreground">Srinagar, Jammu & Kashmir</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium">Upcoming Adventures</CardTitle>
              <Calendar className="w-5 h-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
               <div className="flex items-center justify-between py-2">
                <div>
                    <p className="font-medium">Goa Beach Tour</p>
                    <p className="text-sm text-muted-foreground">Starts in 12 days</p>
                </div>
                <MountainSnow className="w-6 h-6 text-blue-400"/>
              </div>
               <div className="flex items-center justify-between py-2">
                <div>
                    <p className="font-medium">Himalayan Trek</p>
                    <p className="text-sm text-muted-foreground">Starts in 3 weeks</p>
                </div>
                <MountainSnow className="w-6 h-6 text-green-400"/>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
