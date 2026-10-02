'use client';

import * as React from 'react';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Search, 
  ShoppingBag, 
  Plus, 
  Minus, 
  X, 
  Star, 
  Tag, 
  Sparkles, 
  Heart, 
  ArrowLeft, 
  Check, 
  ShoppingCart,
  MapPin,
  Clock,
  ChevronRight,
  Filter
} from 'lucide-react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Product } from '@/lib/firebase/shop';
import Image from 'next/image';
import { transformGoogleDriveUrl } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSound } from '@/context/SoundProvider';

interface CartItem {
  product: Product;
  quantity: number;
}

export default function ShopPage() {
  const { playClickSound } = useSound();
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);
  const [selectedQty, setSelectedQty] = React.useState(1);
  const [customerName, setCustomerName] = React.useState('');
  
  // Load saved name from localStorage on mount
  React.useEffect(() => {
    const savedName = localStorage.getItem('sanzari_customer_name');
    if (savedName) {
      setCustomerName(savedName);
    }
  }, []);

  // Save name change
  const handleNameChange = (name: string) => {
    setCustomerName(name);
    localStorage.setItem('sanzari_customer_name', name);
  };

  // Reset selected qty when changing selected product
  React.useEffect(() => {
    if (selectedProduct) {
      setSelectedQty(1);
    }
  }, [selectedProduct]);
  
  // Cart State
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const [animateCart, setAnimateCart] = React.useState(false);
  
  // Favorite state (local visual only for micro-interactions)
  const [favorites, setFavorites] = React.useState<Set<string>>(new Set());

  // Greeting dynamic text based on time of day
  const [greeting, setGreeting] = React.useState('Good morning');
  
  React.useEffect(() => {
    const hrs = new Date().getHours();
    if (hrs < 12) setGreeting('Good morning');
    else if (hrs < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  // Fetch real-time products
  React.useEffect(() => {
    setIsLoading(true);
    const productsCollection = collection(db, 'shopProducts');
    const q = query(productsCollection, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const allProducts = querySnapshot.docs.map(doc => {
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
      console.error("Error fetching products: ", error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Filter products based on search and category
  const filteredProducts = React.useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            product.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  // Featured Products (marked as isFeatured)
  const featuredProducts = React.useMemo(() => {
    return products.filter(p => p.isFeatured);
  }, [products]);

  // Cart operations
  const addToCart = (product: Product, qty: number = 1) => {
    playClickSound();
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.product.id === product.id);
      if (existingItem) {
        return prevCart.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + qty } 
            : item
        );
      }
      return [...prevCart, { product, quantity: qty }];
    });

    // Trigger cart visual shake animation
    setAnimateCart(true);
    setTimeout(() => setAnimateCart(false), 500);

    logAnalyticsEvent('add_to_cart', { product_id: product.id, product_name: product.name, quantity: qty });
  };

  const updateCartQty = (productId: string, delta: number) => {
    playClickSound();
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean) as CartItem[];
    });
  };

  const removeFromCart = (productId: string) => {
    playClickSound();
    setCart(prevCart => prevCart.filter(item => item.product.id !== productId));
  };

  const toggleFavorite = (productId: string) => {
    playClickSound();
    setFavorites(prev => {
      const newFavs = new Set(prev);
      if (newFavs.has(productId)) {
        newFavs.delete(productId);
      } else {
        newFavs.add(productId);
      }
      return newFavs;
    });
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + ((item.product.price || 0) * item.quantity), 0);

  // WhatsApp checkout message generator
  const handleWhatsAppCheckout = () => {
    if (cart.length === 0) return;
    playClickSound();
    logAnalyticsEvent('checkout_on_whatsapp', { total_items: totalCartItems, subtotal: cartSubtotal });

    const dateStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    let message = `🌟 *NEW ORDER - SANZARI SHOP* 🌟\n`;
    message += `📅 *Date:* ${dateStr}\n`;
    if (customerName.trim()) {
      message += `👤 *Customer Name:* ${customerName.trim()}\n`;
    } else {
      message += `👤 *Customer Status:* Valued App User\n`;
    }
    message += `-------------------------------------------\n\n`;
    message += `🛍️ *Order Breakdown:*\n`;

    cart.forEach((item, index) => {
      const price = item.product.price || 0;
      const sub = price * item.quantity;
      const categoryBadge = item.product.category ? ` [${item.product.category}]` : '';
      message += `${index + 1}. *${item.product.name}*${categoryBadge}\n`;
      message += `   Qty: ${item.quantity} x ₹${price} = *₹${sub}*\n\n`;
    });

    message += `-------------------------------------------\n`;
    message += `📦 *Total Items:* ${totalCartItems}\n`;
    message += `💰 *Grand Total:* *₹${cartSubtotal}*\n\n`;
    message += `Please confirm my order and let me know about shipping and delivery timelines. Thank you! 🙏`;

    const whatsappNumber = '916358258890'; // Updated to new official WhatsApp number with international country code
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message.trim())}`;
    window.open(whatsappUrl, '_blank');
  };

  // Categories list options
  const categories = ['All', 'Spices & Herbs', 'Dry Fruits', 'Apparel & Shawls', 'Handicrafts', 'Souvenirs & Decor', 'Travel Essentials'];

  return (
    <div className="flex flex-col min-h-screen bg-[#f1f7f4] pb-24 text-slate-800 font-sans relative overflow-x-hidden">
      
      <main className="flex-1 p-4 md:p-6 max-w-6xl mx-auto w-full">
        {/* Welcome Greeting Section matching Jenny Wilson UI Ref */}
        <div className="flex items-center justify-between mt-2 mb-6">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-emerald-600/70 tracking-widest uppercase block">{greeting}</span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-1">
              Kashmir Souvenirs <Sparkles className="w-5 h-5 text-amber-500 fill-amber-400 animate-pulse" />
            </h1>
          </div>
          <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-md bg-emerald-100 flex items-center justify-center font-bold text-emerald-700 text-lg">
            🏔️
          </div>
        </div>


        {/* Search Bar matching Jenny Wilson UI Ref */}
        <div className="relative mb-6">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search spices, dry fruits, shawls..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-11 pr-4 py-3.5 bg-white border-0 rounded-2xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-base transition-all"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Categories Pills scrollable horizontally */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Categories</h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scroll-hide select-none">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    playClickSound();
                    setSelectedCategory(cat);
                  }}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-300 shadow-sm border ${
                    isActive 
                      ? 'bg-gradient-to-r from-emerald-700 to-emerald-800 text-white border-emerald-800 scale-[1.03]'
                      : 'bg-white text-slate-600 border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Slider - Only visible when not filtering drastically */}
        {!searchQuery && selectedCategory === 'All' && featuredProducts.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
                Popular Specialities <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500" />
              </h2>
              <span className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer flex items-center">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            
            <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 scroll-hide">
              {featuredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => {
                    playClickSound();
                    setSelectedProduct(product);
                  }}
                  className="w-[260px] flex-shrink-0 bg-white rounded-3xl p-4 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer border border-slate-100/50 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-3.5 bg-slate-50">
                      <Image
                        src={transformGoogleDriveUrl(product.imageUrl)}
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-500 hover:scale-105"
                      />
                      {product.tag && (
                        <div className="absolute top-2.5 left-2.5 bg-amber-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-white text-amber-500" />
                          {product.tag}
                        </div>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(product.id);
                        }}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-rose-500 shadow-sm border border-slate-100 active:scale-90 transition-transform"
                      >
                        <Heart className={`w-4 h-4 ${favorites.has(product.id) ? 'fill-rose-500' : ''}`} />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-emerald-600/80 uppercase tracking-widest block">{product.category}</span>
                      <h3 className="font-bold text-slate-800 text-base line-clamp-1 leading-tight">{product.name}</h3>
                      <div className="flex items-center gap-1">
                        <div className="flex text-amber-400">
                          <Star className="w-3 h-3 fill-current" />
                        </div>
                        <span className="text-xs font-semibold text-slate-500">4.9 · 100% Genuine</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50">
                    <span className="text-lg font-extrabold text-slate-900">₹{product.price || 0}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      className="w-10 h-10 rounded-full bg-emerald-50 hover:bg-emerald-100 active:scale-95 transition-all flex items-center justify-center text-emerald-700 shadow-sm"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Regular Catalog Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {selectedCategory === 'All' ? 'All Souvenirs' : selectedCategory}
              <span className="ml-2 text-xs font-normal text-slate-400">({filteredProducts.length} items)</span>
            </h2>
          </div>

          {isLoading ? (
            /* Premium Skeleton Shimmer Loader */
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="bg-white rounded-3xl p-3 border border-slate-100 animate-pulse space-y-3">
                  <div className="bg-slate-200 aspect-square w-full rounded-2xl relative overflow-hidden">
                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-1/3" />
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="h-5 bg-slate-200 rounded w-1/4" />
                    <div className="h-8 w-8 rounded-full bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => {
                    playClickSound();
                    setSelectedProduct(product);
                  }}
                  className="bg-white rounded-3xl p-3.5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer border border-slate-100 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-3 bg-slate-50">
                      <Image
                        src={transformGoogleDriveUrl(product.imageUrl)}
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-500 hover:scale-105"
                      />
                      {product.tag && (
                        <div className="absolute top-2 left-2 bg-emerald-700/90 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                          {product.tag}
                        </div>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(product.id);
                        }}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center text-rose-500 shadow-sm border border-slate-100 hover:scale-105 active:scale-95 transition-transform"
                      >
                        <Heart className={`w-3.5 h-3.5 ${favorites.has(product.id) ? 'fill-rose-500' : ''}`} />
                      </button>
                    </div>

                    <div className="space-y-0.5">
                      <span className="text-[9px] font-semibold text-emerald-600/80 uppercase block">{product.category}</span>
                      <h3 className="font-bold text-slate-800 text-sm line-clamp-1 leading-snug">{product.name}</h3>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-400">₹{product.price || 0} · 4.8★</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-50">
                    <span className="text-base font-extrabold text-slate-900">₹{product.price || 0}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      className="w-8 h-8 rounded-full bg-emerald-700 hover:bg-emerald-800 active:scale-90 transition-all flex items-center justify-center text-white shadow-sm"
                    >
                      <Plus className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-3xl p-8 shadow-xs border border-slate-100">
              <div className="text-4xl mb-3">🛍️</div>
              <h3 className="font-bold text-slate-700 text-lg">No souvenirs match your query</h3>
              <p className="text-slate-400 text-sm mt-1 max-w-xs mx-auto">Try clearing search text or changing the category filter.</p>
              <button 
                onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                className="mt-4 px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full text-xs font-semibold shadow-sm transition-all"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Floating Shopping Cart Button - Ref Jenny Wilson Bottom Action Bar style */}
      {totalCartItems > 0 && (
        <button
          onClick={() => {
            playClickSound();
            setIsCartOpen(true);
          }}
          className={`fixed bottom-24 right-4 z-40 bg-gradient-to-r from-emerald-600 to-emerald-800 text-white font-bold px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-2 hover:scale-[1.05] active:scale-95 transition-all duration-300 border border-emerald-700 ${
            animateCart ? 'animate-bounce' : ''
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-2.5 -right-2.5 bg-amber-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-md animate-pulse border border-white">
              {totalCartItems}
            </span>
          </div>
          <span className="text-sm font-semibold tracking-wider uppercase">Cart (₹{cartSubtotal})</span>
        </button>
      )}

      {/* 
        PRODUCT DETAILS OVERLAY DRAWER 
        Matches the beautiful slide-up bottom card style of Jenny Wilson reference
      */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center">
          {/* Backdrop blur overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setSelectedProduct(null)}
          />

          {/* Slide up Drawer content */}
          <div className="relative w-full max-w-md bg-white rounded-t-[36px] shadow-2xl transition-all duration-500 transform translate-y-0 z-10 max-h-[85vh] flex flex-col border-t border-slate-100 overflow-hidden">
            
            {/* Header Handle Bar */}
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto my-3 shrink-0" onClick={() => setSelectedProduct(null)} />
            
            {/* Action Bar (Back / Favorite) - Sticky at top */}
            <div className="flex items-center justify-between px-6 pb-3 border-b border-slate-50 shrink-0">
              <button 
                onClick={() => setSelectedProduct(null)}
                className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-100 active:scale-90 transition-transform"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="font-bold text-slate-400 text-sm tracking-widest uppercase">Souvenir Detail</span>
              <button 
                onClick={() => toggleFavorite(selectedProduct.id)}
                className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-rose-500 border border-slate-100 active:scale-90 transition-transform"
              >
                <Heart className={`w-5 h-5 ${favorites.has(selectedProduct.id) ? 'fill-rose-500' : ''}`} />
              </button>
            </div>

            {/* Scrollable Body Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Premium Spotlights Showcase - Aspect-[4/3] Widescreen Card */}
              <div className="relative w-full aspect-[4/3] max-h-60 mx-auto rounded-3xl bg-[#f8fbf9] flex items-center justify-center shadow-sm border border-slate-100/80 overflow-hidden">
                <Image
                  src={transformGoogleDriveUrl(selectedProduct.imageUrl)}
                  alt={selectedProduct.name}
                  fill
                  className="object-contain p-4"
                />
                {selectedProduct.tag && (
                  <div className="absolute bottom-3 right-3 bg-amber-500 text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-md">
                    ⭐ {selectedProduct.tag}
                  </div>
                )}
              </div>

              {/* Info and Specifications block */}
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="max-w-[70%]">
                    <span className="text-xs font-bold text-emerald-700/80 uppercase tracking-widest block mb-1">
                      {selectedProduct.category}
                    </span>
                    <h2 className="text-xl font-black text-slate-800 leading-tight break-words">{selectedProduct.name}</h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Price</span>
                    <span className="text-xl font-black text-slate-900">₹{selectedProduct.price || 0}</span>
                  </div>
                </div>

                {/* Spotlight Tags matching UI Ref */}
                <div className="grid grid-cols-3 gap-2.5 py-3 border-y border-slate-100 text-center">
                  <div className="p-2 bg-slate-50 rounded-2xl">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500 mx-auto mb-1" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Rating</span>
                    <span className="text-xs font-bold text-slate-700">4.9 (48)</span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-2xl">
                    <Clock className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Dispatch</span>
                    <span className="text-xs font-bold text-slate-700">Same Day</span>
                  </div>
                  <div className="p-2 bg-slate-50 rounded-2xl">
                    <MapPin className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Origin</span>
                    <span className="text-xs font-bold text-slate-700">Kashmir</span>
                  </div>
                </div>

                {/* Product description */}
                <div className="space-y-1.5 pt-1">
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Details & Origin</h4>
                  <p className="text-slate-500 text-sm leading-relaxed whitespace-pre-line">
                    {selectedProduct.description || "Indulge in the finest authentic Kashmiri product, sourced directly from the local growers and artisans. Carefully handpicked and packed with extreme hygiene controls to deliver unparalleled quality directly to your doorstep."}
                  </p>
                </div>

                {/* Valley special bullets */}
                <div className="bg-[#f8fbf9] p-3.5 rounded-2xl border border-emerald-50 space-y-2 mt-2">
                  <h4 className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" /> Sourced Sustainably
                  </h4>
                  <ul className="text-xs text-slate-500 space-y-1.5">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3px] shrink-0" />
                      <span>100% natural with no artificial preservatives</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3px] shrink-0" />
                      <span>Direct trade benefiting local Himalayan families</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Bottom Actions with quantity adjuster - Sticky at bottom with bottom-navigation clearance */}
            <div className="p-5 bg-white border-t border-slate-100 flex items-center justify-between gap-4 shrink-0 pb-8 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
              {/* Local quantity adjuster before adding */}
              <div className="flex items-center gap-2 bg-slate-50 rounded-full px-2.5 py-1.5 border border-slate-100">
                <button
                  onClick={() => {
                    playClickSound();
                    setSelectedQty(prev => Math.max(1, prev - 1));
                  }}
                  className="w-7 h-7 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 border border-slate-100 active:scale-90 transition-all shrink-0 shadow-xs"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-extrabold text-slate-700 text-sm min-w-[20px] text-center select-none">{selectedQty}x</span>
                <button
                  onClick={() => {
                    playClickSound();
                    setSelectedQty(prev => prev + 1);
                  }}
                  className="w-7 h-7 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 border border-slate-100 active:scale-90 transition-all shrink-0 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={() => {
                  addToCart(selectedProduct, selectedQty);
                  setSelectedProduct(null);
                }}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 active:scale-95 text-white font-bold py-4 px-5 rounded-2xl shadow-lg shadow-emerald-900/10 flex items-center justify-center gap-2 transition-all duration-300 min-w-0"
              >
                <ShoppingCart className="w-5 h-5 shrink-0" />
                <span className="truncate">Add to Cart · ₹{(selectedProduct.price || 0) * selectedQty}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 
        SHOPPING CART SLIDE-OVER DRAWER
        Premium drawer displaying all active products in cart, item quantity updates
      */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          {/* Backdrop blur overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setIsCartOpen(false)}
          />

          {/* Drawer content (Right side) */}
          <div className="relative w-full max-w-md bg-[#f8faf8] shadow-2xl h-full flex flex-col z-10 animate-in slide-in-from-right duration-300 border-l border-emerald-50">
            {/* Header */}
            <div className="p-5 bg-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-700" />
                <h2 className="text-lg font-black text-slate-800">Your Souvenirs Cart</h2>
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-full">
                  {totalCartItems}
                </span>
              </div>
              <button 
                onClick={() => setIsCartOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-700 transition-colors border border-slate-100"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="text-center py-20 px-6 h-full flex flex-col justify-center items-center">
                  <div className="text-5xl mb-4">🎒</div>
                  <h3 className="font-bold text-slate-700 text-lg">Your cart is empty</h3>
                  <p className="text-slate-400 text-sm mt-1 max-w-xs">Explore Kashmir Valley Specialities and add items to your cart to order via WhatsApp.</p>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="mt-6 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-800 text-white rounded-full text-sm font-semibold shadow-sm transition-all"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div 
                    key={item.product.id}
                    className="bg-white rounded-2xl p-3.5 shadow-xs border border-slate-100/50 flex items-center gap-3.5 hover:shadow-sm transition-all duration-300"
                  >
                    {/* Item Image */}
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-50 shrink-0 border border-slate-50">
                      <Image 
                        src={transformGoogleDriveUrl(item.product.imageUrl)}
                        alt={item.product.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    {/* Item details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-bold text-slate-800 text-sm line-clamp-1 leading-snug">{item.product.name}</h4>
                        <button 
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-slate-300 hover:text-slate-500 transition-colors shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider block mt-0.5">{item.product.category}</span>
                      
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="font-extrabold text-slate-900 text-sm">₹{(item.product.price || 0) * item.quantity}</span>
                        
                        {/* Custom visual quantity pills */}
                        <div className="flex items-center gap-2 bg-slate-50 rounded-full border border-slate-100 p-0.5">
                          <button
                            onClick={() => updateCartQty(item.product.id, -1)}
                            className="w-6 h-6 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors active:scale-90"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold text-slate-700 min-w-4 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQty(item.product.id, 1)}
                            className="w-6 h-6 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors active:scale-90"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart Summary & Checkout Footer */}
            {cart.length > 0 && (
              <div className="bg-white border-t border-slate-100 p-5 space-y-4 shadow-2xl">
                {/* Customer Details Form */}
                <div className="space-y-1.5 bg-[#f8faf8] p-3 rounded-2xl border border-emerald-50/50">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    👤 Your Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your name..."
                    value={customerName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="block w-full px-3.5 py-2.5 bg-white border border-slate-100 rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition-all shadow-xs"
                  />
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal ({totalCartItems} items)</span>
                    <span className="font-semibold text-slate-800">₹{cartSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Taxes & Packing</span>
                    <span className="font-semibold text-emerald-700">FREE</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Local Farmer Fair Trade Dev Fee</span>
                    <span className="font-semibold text-emerald-700">FREE</span>
                  </div>
                  <div className="border-t border-slate-100 pt-3 flex justify-between text-slate-800">
                    <span className="font-bold text-base">Grand Total</span>
                    <span className="font-black text-xl text-emerald-800">₹{cartSubtotal}</span>
                  </div>
                </div>

                <button
                  onClick={handleWhatsAppCheckout}
                  className="w-full bg-[#128C7E] hover:bg-[#075E54] active:scale-98 text-white font-bold py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center gap-2.5 transition-all duration-300"
                >
                  <ShoppingCart className="w-5 h-5 fill-current" />
                  <span className="tracking-wide">Checkout on WhatsApp</span>
                </button>
                <p className="text-[10px] text-center text-slate-400">Your order invoice details will be copied automatically, opening WhatsApp dialog with our Sanzari representative.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <AppBottomNavigation />
    </div>
  );
}
