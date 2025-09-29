
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Loader2, Users, MoreVertical, Edit, Trash2, MessageSquare, Phone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Customer, deleteCustomer } from '@/lib/firebase/crm';
import CustomerForm from '@/components/admin/customer-form';
import { formatDistanceToNow } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Link from 'next/link';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'New': return 'bg-blue-500';
    case 'Contacted': return 'bg-yellow-500';
    case 'Converted': return 'bg-green-500';
    case 'Lost': return 'bg-red-500';
    default: return 'bg-gray-500';
  }
};

const CustomerCard = ({ customer }: { customer: Customer }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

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
    
    return (
        <Card className="w-full">
            <CardContent className="p-4 flex items-start justify-between gap-4">
                 <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="font-bold text-lg">{customer.name}</p>
                        <Badge variant="secondary">{customer.inquiryFor}</Badge>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${getStatusColor(customer.status)}`}></div>
                        <span className="text-sm font-medium">{customer.status}</span>
                    </div>

                    <div className="text-sm text-muted-foreground">
                        <p className="font-medium">Notes:</p>
                        <p className="whitespace-pre-wrap">{customer.notes || 'No notes added.'}</p>
                    </div>

                    <p className="text-xs text-muted-foreground pt-2">
                        Added {customer.timestamp ? formatDistanceToNow(customer.timestamp, { addSuffix: true }) : 'just now'}
                    </p>
                    
                    <div className="flex items-center gap-2 pt-2">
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
                </div>

                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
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
            </CardContent>
        </Card>
    );
};

export default function AdminCrmPage() {
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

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
            timestamp: data.timestamp?.toDate(),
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

  const renderCustomerList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (customers.length > 0) {
      return customers.map(c => <CustomerCard key={c.id} customer={c} />);
    }
    return (
        <div className="text-center py-16">
            <Users className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No Customers Yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
                Click "Add New Customer" to add your first inquiry.
            </p>
        </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Customer Management</h1>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Customer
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

        <div className="space-y-4">
            {renderCustomerList()}
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
