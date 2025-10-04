
'use client';

import * as React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Users, Calendar, MountainSnow, MapPin } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import JoinTourForm from './join-tour-form';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';
import Image from 'next/image';
import { Progress } from './ui/progress';
import { Trip } from '@/lib/firebase/trips';
import { transformGoogleDriveUrl } from '@/lib/utils';
import { cn } from '@/lib/utils';


const iconMap = {
    MountainSnow: MountainSnow,
    Users: Users
};

interface UpcomingTourCardProps {
    tour: Trip;
}

export default function UpcomingTourCard({ tour }: UpcomingTourCardProps) {
    const { playClickSound } = useSound();
    const IconComponent = iconMap[tour.icon as keyof typeof iconMap || 'MountainSnow'];
    
    const [daysRemaining, setDaysRemaining] = React.useState<number | null>(null);

    React.useEffect(() => {
      if (tour.startDate && /^\d{4}-\d{2}-\d{2}$/.test(tour.startDate)) {
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Set to start of day for accurate diff
        // By appending T00:00:00, we specify UTC time and avoid timezone issues
        const startDate = new Date(`${tour.startDate}T00:00:00`); 
        const diff = differenceInDays(startDate, today);
        setDaysRemaining(diff);
      } else {
        // If it's not a machine-readable date, just show the string and don't calculate days
        setDaysRemaining(null);
      }
    }, [tour.startDate]);
    
    const seatProgress = tour.totalSeats > 0 ? (tour.bookedSeats / tour.totalSeats) * 100 : 0;
    const seatsLeft = tour.totalSeats - tour.bookedSeats;
    const isSoldOut = seatsLeft <= 0;

    const handleRequestClick = () => {
        playClickSound();
        logAnalyticsEvent('request_to_join_click', { tour_name: tour.title });
    };
    
    const displayDate = () => {
        if (daysRemaining !== null && daysRemaining >= 0) {
            if (daysRemaining > 0) return `${daysRemaining} days to go`;
            if (daysRemaining === 0) return 'Starting today';
        }
        // Fallback to showing the raw string if it's not a parsable date or if it's in the past
        return tour.startDate || 'Date not set';
    };

    return (
        <Card className="overflow-hidden shadow-lg rounded-2xl w-full bg-card p-4">
            <div className="flex flex-col space-y-4">
                {/* Header */}
                <div className="flex items-center gap-3">
                     <div className="relative w-14 h-14">
                        <Image
                            src={transformGoogleDriveUrl(tour.image)}
                            alt={tour.title}
                            width={56}
                            height={56}
                            className="rounded-lg object-cover w-14 h-14"
                        />
                        <div className="absolute -bottom-2 -right-2 bg-primary/80 backdrop-blur-sm p-1.5 rounded-full border-2 border-background">
                           <IconComponent className="w-4 h-4 text-primary-foreground" />
                        </div>
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-base">{tour.title}</h3>
                         <div className="flex items-center text-muted-foreground text-xs mt-1">
                            <MapPin className="w-3 h-3 mr-1" />
                            <span>{tour.subtitle}</span>
                        </div>
                    </div>
                </div>

                 {/* Progress Bar for seats */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <p className="text-sm font-medium text-muted-foreground">Seats Filled</p>
                    <p className="text-sm font-bold">{Math.round(seatProgress)}%</p>
                  </div>
                  <Progress 
                    value={seatProgress} 
                    className="h-2"
                    indicatorClassName={isSoldOut ? 'bg-red-500' : ''}
                  />
                   <div className="flex justify-between items-center mt-1 text-xs text-muted-foreground">
                        <span>{tour.bookedSeats} booked</span>
                        <span>{tour.totalSeats} total</span>
                    </div>
                </div>

                {/* Stats */}
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        <span className="font-medium">
                            {displayDate()}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        <span className="font-medium">{seatsLeft > 0 ? `${seatsLeft} seats left` : 'All seats full'}</span>
                    </div>
                </div>


                {/* Action Button */}
                <Dialog>
                    <DialogTrigger asChild>
                        <Button 
                            variant="default" 
                            className={cn(
                                "w-full",
                                isSoldOut && "bg-red-500/80 hover:bg-red-500/90 text-white"
                            )} 
                            onClick={handleRequestClick} 
                            disabled={isSoldOut}
                        >
                            {isSoldOut ? 'Seats Filled' : 'Request to Join'}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                        <div className="p-6">
                            <DialogHeader>
                                <DialogTitle>Join "{tour.title}"</DialogTitle>
                                <DialogDescription>
                                    Fill in your details below to request to join this upcoming tour. We'll contact you on WhatsApp.
                                </DialogDescription>
                            </DialogHeader>
                            <JoinTourForm 
                                tourName={tour.title} 
                                totalSeats={tour.totalSeats} 
                                bookedSeats={tour.bookedSeats} 
                            />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </Card>
    );
}
