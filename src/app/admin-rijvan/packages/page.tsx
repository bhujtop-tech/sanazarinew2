
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PlusCircle, Loader2, Edit, Trash2, MoreVertical, Copy, Pin, PinOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Package, deletePackage, duplicatePackage, setFeaturedPackage } from '@/lib/firebase/packages';
import PackageForm from '@/components/admin/package-form';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Image from 'next/image';
import { transformGoogleDriveUrl } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const PackageCard = ({ pkg, onActionComplete }: { pkg: Package, onActionComplete: () => void }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

    const handleDelete = async () => {
        try {
            await deletePackage(pkg.id);
            toast({
                title: 'Package Deleted',
                description: 'The package has been successfully deleted.',
            });
            onActionComplete();
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete package.',
                variant: 'destructive',
            });
        }
    };
    
    const handleDuplicate = async () => {
        try {
            await duplicatePackage(pkg.id);
            toast({
                title: 'Package Duplicated',
                description: `A copy of "${pkg.name}" has been created.`,
            });
            onActionComplete();
        } catch (error) {
             toast({
                title: 'Error',
                description: 'Failed to duplicate package.',
                variant: 'destructive',
            });
        }
    };

    const handleFeatureToggle = async () => {
        try {
            const newStatus = !pkg.isFeatured;
            await setFeaturedPackage(pkg.id, newStatus);
            toast({
                title: `Package ${newStatus ? 'Featured' : 'Unfeatured'}`,
                description: `"${pkg.name}" has been ${newStatus ? 'pinned as featured' : 'unpinned'}.`,
            });
            onActionComplete();
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update feature status.',
                variant: 'destructive',
            });
        }
    };
    
    const handleSave = () => {
        setIsEditDialogOpen(false);
        onActionComplete();
    };

    return (
        <Card className={cn("w-full transition-all", pkg.isFeatured && "border-primary border-2 shadow-primary/20")}>
            <CardContent className="p-3 flex gap-3">
                 <div className="relative w-24 h-24 shrink-0">
                    <Image 
                        src={transformGoogleDriveUrl(pkg.image)} 
                        alt={pkg.name} 
                        fill
                        className="rounded-md object-cover"
                    />
                    {pkg.isFeatured && (
                        <div className="absolute top-1 right-1 bg-primary text-primary-foreground p-1 rounded-full">
                            <Pin className="h-3 w-3" />
                        </div>
                    )}
                 </div>
                 <div className="flex-1 flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-start">
                             <div>
                                <p className="font-bold text-base leading-tight">{pkg.name}</p>
                                <p className="text-xs text-muted-foreground">{pkg.subtitle}</p>
                             </div>
                             <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 -mr-2 -mt-1">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={handleFeatureToggle}>
                                            {pkg.isFeatured ? <PinOff className="mr-2 h-4 w-4" /> : <Pin className="mr-2 h-4 w-4" />}
                                            <span>{pkg.isFeatured ? 'Unpin' : 'Pin as Featured'}</span>
                                        </DropdownMenuItem>
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem>
                                                <Edit className="mr-2 h-4 w-4" />
                                                <span>Edit</span>
                                            </DropdownMenuItem>
                                        </DialogTrigger>
                                        <DropdownMenuItem onClick={handleDuplicate}>
                                            <Copy className="mr-2 h-4 w-4" />
                                            <span>Duplicate</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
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
                                                        This action cannot be undone. This will permanently delete the "{pkg.name}" package.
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
                                 <DialogContent className="max-w-xl w-[95%] rounded-2xl p-0 max-h-[90vh] overflow-y-auto">
                                    <div className="p-6">
                                        <DialogHeader>
                                            <DialogTitle>Edit Package</DialogTitle>
                                            <DialogDescription>Update the details for the "{pkg.name}" package.</DialogDescription>
                                        </DialogHeader>
                                        <PackageForm initialData={pkg} onSave={handleSave} />
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary">{pkg.duration}</Badge>
                            <Badge variant="outline">{pkg.price}</Badge>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default function AdminPackagesPage() {
  const [packages, setPackages] = React.useState<Package[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    setIsLoading(true);
    const packagesCollection = collection(db, 'packages');
    const q = query(packagesCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        let allPackages = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Package));

        // Sort on the client-side to put featured items first
        allPackages.sort((a, b) => {
            if (a.isFeatured && !b.isFeatured) return -1;
            if (!a.isFeatured && b.isFeatured) return 1;
            // The rest are already sorted by timestamp from the query
            return 0; 
        });

        setPackages(allPackages);
        setIsLoading(false);
    }, (error) => {
        console.error("Error fetching packages in real-time: ", error);
        toast({
            title: 'Error',
            description: 'Failed to fetch packages. Please try again.',
            variant: 'destructive',
        });
        setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [toast]);
  
  const handleActionComplete = () => {
    // With onSnapshot, we don't need to manually refetch.
    // The dialog closing is handled by the onSave in the form itself.
  };
  
  const handleAddDialogSave = () => {
    setIsAddDialogOpen(false);
    // No refetch needed here either
  };

  const renderPackageList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    if (packages.length > 0) {
      return packages.map(p => <PackageCard key={p.id} pkg={p} onActionComplete={handleActionComplete} />);
    }
    return (
        <div className="text-center py-16">
            <h3 className="mt-4 text-lg font-semibold">No Packages Found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
                Click "Add New Package" to create your first tour package.
            </p>
        </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Manage Packages</h1>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Package
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl w-[95%] rounded-2xl p-0 max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <DialogHeader>
                        <DialogTitle>Add a New Tour Package</DialogTitle>
                        <DialogDescription>
                            Fill in all the details for the new package.
                        </DialogDescription>
                    </DialogHeader>
                    <PackageForm onSave={handleAddDialogSave} />
                </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
            {renderPackageList()}
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}

