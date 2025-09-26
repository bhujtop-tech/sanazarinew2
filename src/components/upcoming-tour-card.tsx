
'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Users, Calendar, MountainSnow } from 'lucide-react';
import { format } from 'date-fns';
import JoinTourForm from './join-tour-form';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';

const iconMap = {
    MountainSnow: MountainSnow,
    Users: Users
};

type UpcomingTour = {
    name: string;
    startDate: string;
    seatsLeft: number;
    icon: keyof typeof iconMap;
};

interface UpcomingTourCardProps {
    tour: UpcomingTour;
}

export default function UpcomingTourCard({ tour }: UpcomingTourCardProps) {
    const { playClickSound } = useSound();
    const IconComponent = iconMap[tour.icon] || MountainSnow;
    const formattedDate = format(new Date(tour.startDate), "do MMM yyyy");

    const handleRequestClick = () => {
        playClickSound();
        logAnalyticsEvent('request_to_join_click', { tour_name: tour.name });
    };

    return (
        <Card className="p-4 shadow-lg rounded-2xl bg-card">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="bg-primary/10 p-3 rounded-xl">
                        <IconComponent className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h3 className="font-bold text-base">{tour.name}</h3>
                        <div className="flex items-center gap-4 text-muted-foreground text-xs mt-1">
                            <div className="flex items-center gap-1.5">
                                <Calendar className="w-3 h-3" />
                                <span>Starts: {formattedDate}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Users className="w-3 h-3" />
                                <span>{tour.seatsLeft} seats left</span>
                            </div>
                        </div>
                    </div>
                </div>

                <Dialog>
                    <DialogTrigger asChild>
                        <Button size="sm" onClick={handleRequestClick}>
                            Join
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                        <div className="p-6">
                            <DialogHeader>
                                <DialogTitle>Join "{tour.name}"</DialogTitle>
                                <DialogDescription>
                                    Fill in your details below to request to join this upcoming tour. We'll contact you on WhatsApp.
                                </DialogDescription>
                            </DialogHeader>
                            <JoinTourForm tourName={tour.name} />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </Card>
    );
}

    