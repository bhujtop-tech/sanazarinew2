
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Loader2, Users, MoreVertical, Edit, Trash2, MessageSquare, Phone, Search, Bell, ChevronDown, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Customer, CustomerStatus, InterestLevel, updateCustomer } from '@/lib/firebase/crm';
import { deleteCustomer } from '@/lib/firebase/crm';
import CustomerForm from '@/components/admin/customer-form';
import { formatDistanceToNow } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import FollowUpChat from '@/components/admin/follow-up-chat';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'New': return 'bg-blue-500';
    case 'Contacted': return 'bg-yellow-500';
    case 'Converted': return 'bg-green-500';
    case 'Lost': return 'bg-red-500';
    default: return 'bg-gray-500';
  }
};

const getInterestBadgeColor = (level: string) => {
    switch (level) {
      case 'High': return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
      case 'Mid': return 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200';
      case 'Low': return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
    }
};

const CustomerCard = ({ customer }: { customer: Customer }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isFollowUpOpen, setIsFollowUpOpen] = React.useState(false);
    
    const latestFollowUpNote = React.useMemo(() => {
        if (!customer.followUps || customer.followUps.length === 0) {
            return null;
        }
        return customer.followUps[customer.followUps.length - 1].note;
    }, [customer.followUps]);


    const handleDelete = async () => {
        try {
            await deleteCustomer(customer.id);
            toast({
                title: 'Customer Deleted',
                description: 'The customer has been successfully deleted.',
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete customer.',
                variant: 'destructive',
            });
        }
    };
    
    const handleStatusChange = async (newStatus: CustomerStatus) => {
        try {
            await updateCustomer(customer.id, { status: newStatus });
            toast({
                title: 'Status Updated',
                description: `${customer.name}'s status changed to ${newStatus}.`
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update status.',
                variant: 'destructive'
            });
        }
    };

    const handleInterestLevelChange = async (newLevel: InterestLevel) => {
        try {
            await updateCustomer(customer.id, { interestLevel: newLevel });
            toast({
                title: 'Interest Level Updated',
                description: `${customer.name}'s interest level changed to ${newLevel}.`
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update interest level.',
                variant: 'destructive'
            });
        }
    };

    const handleFollowUpToggle = async () => {
        const newFollowUpNeeded = !customer.followUpNeeded;
        try {
            await updateCustomer(customer.id, { followUpNeeded: newFollowUpNeeded });
            toast({
                title: 'Follow-Up Updated',
                description: `Follow-up for ${customer.name} set to ${newFollowUpNeeded ? 'Yes' : 'No'}.`
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update follow-up status.',
                variant: 'destructive'
            });
        }
    };
    
    return (
        <Card className="w-full">
            <CardContent className="p-3 flex flex-col gap-3">
                 <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-1">
                        <p className="font-bold text-base">{customer.name}</p>
                        <p className="text-xs text-muted-foreground">{customer.location}</p>
                    </div>
                     <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={handleFollowUpToggle}>
                                   <Bell className={cn("mr-2 h-4 w-4", customer.followUpNeeded ? "text-orange-500" : "text-muted-foreground")} />
                                    <span>{customer.followUpNeeded ? 'Mark as Not Needed' : 'Needs Follow-up'}</span>
                                </DropdownMenuItem>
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
                                                This action cannot be undone. This will permanently delete {customer.name}.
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
                                    <DialogTitle>Edit Customer</DialogTitle>
                                    <DialogDescription>Update the details for {customer.name}.</DialogDescription>
                                </DialogHeader>
                                <CustomerForm initialData={customer} onSave={() => setIsEditDialogOpen(false)} />
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
                
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <Badge variant="secondary">{customer.interestedTour}</Badge>
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                               <Badge className={cn("cursor-pointer", getInterestBadgeColor(customer.interestLevel))}>
                                    {customer.interestLevel} Interest <ChevronDown className="ml-1 h-3 w-3" />
                                </Badge>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuLabel>Change Interest Level</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuRadioGroup value={customer.interestLevel} onValueChange={(value) => handleInterestLevelChange(value as InterestLevel)}>
                                    <DropdownMenuRadioItem value="High">High</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="Mid">Mid</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="Low">Low</DropdownMenuRadioItem>
                                </DropdownMenuRadioGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Badge variant="outline">{customer.travelMode}</Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                       <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="flex items-center gap-2 p-1 h-auto -ml-1">
                                    <div className={`w-3 h-3 rounded-full ${getStatusColor(customer.status)}`}></div>
                                    <span className="font-medium">{customer.status}</span>
                                    <ChevronDown className="w-4 h-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuLabel>Change Status</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuRadioGroup value={customer.status} onValueChange={(value) => handleStatusChange(value as CustomerStatus)}>
                                    <DropdownMenuRadioItem value="New">New</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="Contacted">Contacted</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="Converted">Converted</DropdownMenuRadioItem>
                                    <DropdownMenuRadioItem value="Lost">Lost</DropdownMenuRadioItem>
                                </DropdownMenuRadioGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <p className="text-xs text-muted-foreground">
                            Added {customer.timestamp ? formatDistanceToNow(customer.timestamp.toDate(), { addSuffix: true }) : 'just now'}
                        </p>
                    </div>
                </div>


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
                        <FollowUpChat customer={customer} onNewNote={() => {}} />
                    </DialogContent>
                </Dialog>
                
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                   <Button asChild size="sm" className="flex-1 bg-green-500 hover:bg-green-600">
                       <Link href={`https://wa.me/${customer.whatsappNumber}`} target="_blank">
                            <MessageSquare className="mr-2 h-4 w-4"/>
                            WhatsApp
                       </Link>
                   </Button>
                   <Button asChild variant="outline" size="sm" className="flex-1">
                       <Link href={`tel:${customer.whatsappNumber}`}>
                           <Phone className="mr-2 h-4 w-4"/>
                            Call
                       </Link>
                   </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default function AdminCrmPage() {
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('All');

  React.useEffect(() => {
    setIsLoading(true);
    const crmCollection = collection(db, 'crm');
    const q = query(crmCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allCustomers = querySnapshot.docs.map(doc => {
          const data = doc.data();
          
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp, // Keep as Timestamp
            travelDate: data.travelDate, // Keep as Timestamp
          } as Customer;
      });
      setCustomers(allCustomers);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching customers in real-time: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredCustomers = React.useMemo(() => {
    let filtered = customers;

    if (statusFilter !== 'All') {
      filtered = filtered.filter(c => c.status === statusFilter);
    }

    if (searchTerm) {
      const lowercasedTerm = searchTerm.toLowerCase();
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(lowercasedTerm) ||
        c.whatsappNumber.includes(lowercasedTerm) ||
        c.interestedTour.toLowerCase().includes(lowercasedTerm) ||
        c.location.toLowerCase().includes(lowercasedTerm)
      );
    }

    return filtered;
  }, [customers, searchTerm, statusFilter]);

  const renderCustomerList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (filteredCustomers.length > 0) {
      return filteredCustomers.map(c => <CustomerCard key={c.id} customer={c} />);
    }
    return (
        <div className="text-center py-16">
            <Users className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No Customers Found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
                Your search or filter returned no results, or there are no customers yet.
            </p>
        </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="mb-4 space-y-4">
            <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold flex-shrink-0">Customers</h1>
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="icon" className="md:hidden">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                     <DialogTrigger asChild>
                      <Button className="hidden md:flex">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Customer
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md w-[90%] rounded-2xl p-0 max-h-[90vh] overflow-y-auto">
                       <div className="p-6">
                          <DialogHeader>
                            <DialogTitle>Add a New Customer</DialogTitle>
                            <DialogDescription>
                              Paste a WhatsApp inquiry to auto-fill or enter the details manually.
                            </DialogDescription>
                          </DialogHeader>
                          <CustomerForm onSave={() => setIsAddDialogOpen(false)} />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
             <Select onValueChange={setStatusFilter} value={statusFilter}>
                <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Contacted">Contacted</SelectItem>
                    <SelectItem value="Converted">Converted</SelectItem>
                    <SelectItem value="Lost">Lost</SelectItem>
                </SelectContent>
            </Select>
        </div>

        <div className="space-y-4">
            {renderCustomerList()}
        </div>

      </main>
      <CrmBottomNavigation />
    </div>
  );
}

    