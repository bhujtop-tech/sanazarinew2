'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { PlusCircle, Loader2, Trash2, Edit, MoreVertical, Star, CheckCircle, Tag, Layers, ShoppingBag } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Product, deleteProduct } from '@/lib/firebase/shop';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import ProductForm from '@/components/admin/product-form';
import Image from 'next/image';
import { transformGoogleDriveUrl } from '@/lib/utils';

const ProductCard = ({ product }: { product: Product }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

    const handleDelete = async () => {
        try {
            await deleteProduct(product.id);
            toast({
                title: 'Product Deleted',
                description: 'The product has been successfully deleted.',
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete product.',
                variant: 'destructive',
            });
        }
    };

    return (
        <Card className="overflow-hidden rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between h-full bg-white relative">
            {/* Top Badge Stickers on Image */}
            <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
              {product.isFeatured && (
                <span className="bg-amber-500 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-md flex items-center gap-1">
                  <Star className="w-3 h-3 fill-white text-amber-500 shrink-0" />
                  Slider Featured
                </span>
              )}
              {product.tag && (
                <span className="bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-md tracking-wide shadow-sm flex items-center gap-1 shrink-0 w-fit">
                  <Tag className="w-2.5 h-2.5 shrink-0" />
                  {product.tag}
                </span>
              )}
            </div>

            <CardHeader className="p-0 relative">
                 <div className="relative aspect-video w-full overflow-hidden bg-slate-50 border-b">
                    <Image
                        src={transformGoogleDriveUrl(product.imageUrl)}
                        alt={product.name}
                        fill
                        className="object-cover"
                    />
                </div>
            </CardHeader>

            <CardContent className="p-4 flex-grow space-y-3">
                 <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                       <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
                          <Layers className="w-2.5 h-2.5" />
                          {product.category || 'General Souvenir'}
                       </span>
                       <CardTitle className="text-base font-black text-slate-800 leading-tight line-clamp-1">{product.name}</CardTitle>
                    </div>
                    
                    <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-slate-50 rounded-full shrink-0">
                                    <MoreVertical className="h-4.5 w-4.5 text-slate-500" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl border shadow-md">
                                <DialogTrigger asChild>
                                    <DropdownMenuItem className="cursor-pointer font-medium py-2">
                                        <Edit className="mr-2 h-4 w-4 text-slate-500" />
                                        <span>Edit Product</span>
                                    </DropdownMenuItem>
                                </DialogTrigger>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-500 cursor-pointer font-medium py-2">
                                        <Trash2 className="mr-2 h-4 w-4 text-red-500" />
                                        <span>Delete Product</span>
                                      </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-2xl max-w-sm w-[90%]">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This action cannot be undone. This will permanently delete "{product.name}".
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel className="rounded-xl font-semibold">Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold">
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-3xl p-0">
                           <div className="p-6">
                              <DialogHeader className="mb-4">
                                <DialogTitle>Edit Souvenir</DialogTitle>
                                <DialogDescription>
                                  Update catalog parameters for "{product.name}".
                                </DialogDescription>
                              </DialogHeader>
                              <ProductForm initialData={product} onSave={() => setIsEditDialogOpen(false)} />
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>

                <CardDescription className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                   {product.description}
                </CardDescription>

                {/* Specs Info Badges */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50">
                   <div className="bg-slate-50 p-2 rounded-xl text-center">
                      <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Price</span>
                      <span className="text-sm font-black text-slate-800">₹{product.price || 0}</span>
                   </div>
                   <div className="bg-slate-50 p-2 rounded-xl text-center">
                      <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Stock Qty</span>
                      <span className="text-sm font-bold text-slate-700 flex items-center justify-center gap-1">
                         <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
                         {product.quantity || 0}
                      </span>
                   </div>
                </div>
            </CardContent>
        </Card>
    );
};


export default function AdminShopPage() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);

  React.useEffect(() => {
    setIsLoading(true);
    const productsCollection = collection(db, 'shopProducts');
    const q = query(productsCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      let allProducts = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp?.toDate(),
          } as Product;
      });
      
      setProducts(allProducts);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching products in real-time: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const renderProductList = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
        </div>
      );
    }
    if (products.length > 0) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )
    }
    return (
      <div className="text-center py-20 bg-white rounded-3xl p-8 shadow-xs border border-slate-100">
        <div className="text-5xl mb-4">🛍️</div>
        <h3 className="font-bold text-slate-700 text-lg">No products in the shop yet</h3>
        <p className="text-slate-400 text-sm mt-1">Click the button above to add the very first product souvenir.</p>
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 pb-24 text-slate-800 font-sans">
      <AdminHeader />
      
      <main className="flex-1 p-4 md:p-6 max-w-6xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Manage Shop</h1>
            <p className="text-xs text-slate-400 mt-0.5">Publish and update authentic valley souvenirs & products</p>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-emerald-600 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 active:scale-95 text-white font-bold h-11 rounded-xl shadow-md flex items-center gap-2 transition-all">
                <PlusCircle className="w-5 h-5" />
                Add New Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md w-[90%] rounded-3xl p-0 max-h-[90vh] overflow-y-auto">
               <div className="p-6">
                  <DialogHeader className="mb-4">
                    <DialogTitle>Add a New Product</DialogTitle>
                    <DialogDescription>
                      This product will be visible inside the customer catalog immediately.
                    </DialogDescription>
                  </DialogHeader>
                  <ProductForm onSave={() => setIsAddDialogOpen(false)} />
                </div>
            </DialogContent>
          </Dialog>
        </div>

        <div>
            {renderProductList()}
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
