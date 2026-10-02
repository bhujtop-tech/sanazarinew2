
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Loader2, Hotel, MoreVertical, Edit, Trash2, Phone, Search, Star, IndianRupee, MessageSquare, BedDouble, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Hotel as HotelType, deleteHotel } from '@/lib/firebase/hotels';
import HotelForm from '@/components/admin/hotel-form';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import Image from 'next/image';
import { transformGoogleDriveUrl } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import HotelFollowUpChat from '@/components/admin/hotel-follow-up-chat';

const HotelCard = ({ hotel }: { hotel: HotelType }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isFollowUpOpen, setIsFollowUpOpen] = React.useState(false);
    
    const handleDelete = async () => {
        try {
            await deleteHotel(hotel.id);
            toast({
                title: 'Hotel Deleted',
                description: 'The hotel has been successfully deleted.',
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete hotel.',
                variant: 'destructive',
            });
        }
    };
    
    const latestFollowUpNote = React.useMemo(() => {
        if (!hotel.followUps || hotel.followUps.length === 0) {
            return null;
        }
        return hotel.followUps[hotel.followUps.length - 1].note;
    }, [hotel.followUps]);
    
    return (
        <Card className="w-full">
            <CardContent className="p-3 flex flex-col gap-3">
                 <div className="flex gap-3">
                    <div className="relative w-24 h-24 shrink-0">
                        <Image 
                            src={transformGoogleDriveUrl(hotel.imageUrl)} 
                            alt={hotel.name} 
                            fill
                            className="rounded-md object-cover"
                        />
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                        <div className="flex flex-col gap-2">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold text-base leading-tight">{hotel.name}</p>
                                </div>
                                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 -mr-2 -mt-1">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DialogTrigger asChild>
                                                <DropdownMenuItem>
                                                    <Edit className="mr-2 h-4 w-4" />
                                                    <span>Edit</span>
                                                </DropdownMenuItem>
                                            </DialogTrigger>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-500">
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    <span>Delete</span>
                                                </DropdownMenuItem>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This action cannot be undone. This will permanently delete {hotel.name}.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                    <DialogContent className="max-w-md w-[90%] rounded-2xl p-0 max-h-[90vh] overflow-y-auto">
                                        <div className="p-6">
                                            <DialogHeader>
                                                <DialogTitle>Edit Hotel</DialogTitle>
                                                <DialogDescription>Update the details for {hotel.name}.</DialogDescription>
                                            </DialogHeader>
                                            <HotelForm initialData={hotel} onSave={() => setIsEditDialogOpen(false)} />
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </div>
                         <div className="flex items-center gap-4 mt-1">
                            <Badge variant="secondary" className="flex items-center gap-1">
                                {hotel.category} <Star className="h-3 w-3 text-yellow-500 fill-current" />
                            </Badge>
                             <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="h-3 w-3" />
                                <span>{hotel.location}</span>
                            </div>
                        </div>
                    </div>
                 </div>

                 {hotel.roomRates && hotel.roomRates.length > 0 && (
                    <div className="bg-muted/50 p-2 rounded-md space-y-2">
                        {hotel.roomRates.map((rate, index) => (
                           <React.Fragment key={index}>
                                <div className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-2">
                                        <BedDouble className="w-3.5 h-3.5 text-muted-foreground" />
                                        <span className="text-muted-foreground">{rate.roomType}:</span>
                                    </div>
                                    <span className="font-semibold text-foreground">₹{rate.rate}</span>
                                </div>
                                {index < hotel.roomRates.length - 1 && <Separator className="bg-border/50"/>}
                           </React.Fragment>
                        ))}
                    </div>
                )}
                 
                 <Dialog open={isFollowUpOpen} onOpenChange={setIsFollowUpOpen}>
                    <DialogTrigger asChild>
                        {latestFollowUpNote && (
                            <div className="text-sm text-muted-foreground bg-muted p-2 rounded-md cursor-pointer hover:bg-muted/80">
                                <p className="font-medium text-xs">Latest Note:</p>
                                <p className="whitespace-pre-wrap text-xs">{latestFollowUpNote}</p>
                            </div>
                        )}
                    </DialogTrigger>
                    <DialogContent className="max-w-md w-[90%] rounded-2xl p-0 max-h-[90vh]">
                        <HotelFollowUpChat hotel={hotel} onNewNote={() => {}} />
                    </DialogContent>
                </Dialog>

                 <div className="flex items-center gap-2 pt-2 border-t border-border">
                   <Button asChild size="sm" className="flex-1 bg-green-500 hover:bg-green-600">
                       <Link href={`https://wa.me/${hotel.contactNumber}`} target="_blank">
                            <MessageSquare className="mr-2 h-4 w-4"/>
                            WhatsApp
                       </Link>
                   </Button>
                   <Button asChild variant="outline" size="sm" className="flex-1">
                       <Link href={`tel:${hotel.contactNumber}`}>
                           <Phone className="mr-2 h-4 w-4"/>
                            Call
                       </Link>
                   </Button>
                   <Dialog open={isFollowUpOpen} onOpenChange={setIsFollowUpOpen}>
                     <DialogTrigger asChild>
                       <Button variant="outline" size="sm">
                            <MessageSquare className="mr-2 h-4 w-4"/> Notes
                       </Button>
                     </DialogTrigger>
                     <DialogContent className="max-w-md w-[90%] rounded-2xl p-0 max-h-[90vh]">
                        <HotelFollowUpChat hotel={hotel} onNewNote={() => {}} />
                    </DialogContent>
                   </Dialog>
                </div>
            </CardContent>
        </Card>
    );
};

export default function AdminHotelsPage() {
  const [hotels, setHotels] = React.useState<HotelType[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');

  React.useEffect(() => {
    setIsLoading(true);
    const hotelsCollection = collection(db, 'hotels');
    const q = query(hotelsCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allHotels = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
          } as HotelType;
      });
      setHotels(allHotels);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching hotels in real-time: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredHotels = React.useMemo(() => {
    if (!searchTerm) return hotels;
    
    const lowercasedTerm = searchTerm.toLowerCase();
    return hotels.filter(h => 
      h.name.toLowerCase().includes(lowercasedTerm) ||
      h.location.toLowerCase().includes(lowercasedTerm)
    );
  }, [hotels, searchTerm]);

  const renderHotelList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (filteredHotels.length > 0) {
      return filteredHotels.map(h => <HotelCard key={h.id} hotel={h} />);
    }
    return (
        <div className="text-center py-16">
            <Hotel className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No Hotels Found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
                Your search returned no results, or there are no hotels yet.
            </p>
        </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
             <div>
                <h1 className="text-3xl font-black tracking-tight tracking-tight">Hotels</h1>
                <p className="text-muted-foreground font-medium">Manage your hospitality partners.</p>
             </div>
             <div className="flex flex-col md:flex-row gap-3 md:w-auto w-full">
                <div className="relative md:w-80 w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search by name or location..."
                        className="pl-10 h-11 rounded-xl bg-background border-white/10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                 <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="h-11 rounded-xl px-6 font-bold shadow-lg shadow-primary/20">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Hotel
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md w-[90%] rounded-2xl p-0 max-h-[90vh] overflow-y-auto">
                       <div className="p-6">
                          <DialogHeader>
                            <DialogTitle>Add a New Hotel</DialogTitle>
                            <DialogDescription>
                              Enter the hotel details to add it to your CRM.
                            </DialogDescription>
                          </DialogHeader>
                          <HotelForm onSave={() => setIsAddDialogOpen(false)} />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {renderHotelList()}
        </div>

      </main>
      <div className="lg:hidden">
        <CrmBottomNavigation />
      </div>
    </div>
  );
}
