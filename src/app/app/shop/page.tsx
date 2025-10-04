
'use client';

import * as React from 'react';
import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, MessageCircle, Plus, Minus } from 'lucide-react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Product } from '@/lib/firebase/shop';
import Image from 'next/image';
import Link from 'next/link';
import { transformGoogleDriveUrl } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';

const ProductCard = ({ product }: { product: Product }) => {
    const { playClickSound } = useSound();
    const [quantity, setQuantity] = React.useState(1);

    const handleQuantityChange = (amount: number) => {
        setQuantity(prev => Math.max(1, prev + amount));
    };

    const handleOrderClick = () => {
        playClickSound();
        logAnalyticsEvent('order_on_whatsapp', { product_name: product.name, quantity: quantity });
        const message = `Hello! I'm interested in ordering the product: *${product.name}* (Quantity: ${quantity}). Could you please provide more details?`;
        const whatsappUrl = `https://wa.me/6355135992?text=${encodeURIComponent(message.trim())}`;
        window.open(whatsappUrl, '_blank');
    };

    return (
        <Card className="flex flex-col overflow-hidden rounded-2xl shadow-lg h-full bg-card">
             <CardHeader className="p-0">
                 <div className="relative aspect-video w-full overflow-hidden">
                    <Image
                        src={transformGoogleDriveUrl(product.imageUrl)}
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-300 hover:scale-105"
                    />
                </div>
            </CardHeader>
            <CardContent className="p-4 flex-grow">
                <CardTitle className="text-lg">{product.name}</CardTitle>
                <CardDescription className="text-sm mt-2 line-clamp-3">{product.description}</CardDescription>
            </CardContent>
            <CardFooter className="p-4 pt-0 flex flex-row items-center gap-3">
                 <div className="flex items-center justify-between gap-2 rounded-lg bg-muted p-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1}>
                        <Minus className="h-4 w-4" />
                    </Button>
                    <span className="font-bold text-base tabular-nums w-4 text-center">{quantity}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleQuantityChange(1)}>
                        <Plus className="h-4 w-4" />
                    </Button>
                </div>
                <Button className="flex-1" onClick={handleOrderClick}>
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Order on WhatsApp
                </Button>
            </CardFooter>
        </Card>
    );
};

export default function ShopPage() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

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
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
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
    return <p className="text-muted-foreground text-center py-8">No products available in the shop right now. Please check back later!</p>
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="mb-6 text-center">
            <h1 className="text-3xl font-bold tracking-tight">Our Shop</h1>
            <p className="text-muted-foreground mt-1">Authentic products from the valleys.</p>
        </div>

        <div>
            {renderProductList()}
        </div>

      </main>
      <AppBottomNavigation />
    </div>
  );
}
