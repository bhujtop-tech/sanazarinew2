'use client';

import * as React from 'react';
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  LayoutGrid, 
  TrendingUp, 
  IndianRupee, 
  PlusCircle, 
  MinusCircle, 
  Loader2, 
  Filter, 
  Calendar, 
  Tag, 
  User, 
  Users,
  Home,
  FileText,
  CheckCircle2,
  Clock,
  ChevronDown,
  Percent,
  Smartphone,
  Info,
  MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  updateDoc, 
  addDoc, 
  deleteDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  Product, 
  deleteProduct, 
  Category, 
  DEFAULT_CATEGORIES,
  ShopTransaction,
  addShopTransaction,
  deleteShopTransaction
} from '@/lib/firebase/shop';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import ProductForm from '@/components/admin/product-form';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { transformGoogleDriveUrl } from '@/lib/utils';

export default function ShopAdminDashboard() {
  const { toast } = useToast();
  
  // Realtime Data States
  const [products, setProducts] = React.useState<Product[]>([]);
  const [inventoryProducts, setInventoryProducts] = React.useState<Product[]>([]);
  const [dbCategories, setDbCategories] = React.useState<Category[]>([]);
  const [transactions, setTransactions] = React.useState<ShopTransaction[]>([]);
  const [stockLogs, setStockLogs] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  
  // Top Header Mode: 'app' (App Catalog) vs 'ledger' (Operations & Sales)
  const [activeMode, setActiveMode] = React.useState<'app' | 'ledger'>('ledger');
  
  // Operations Bottom Navigation Tab: 'home' | 'inventory' | 'customers' | 'accounts'
  const [activeTab, setActiveTab] = React.useState<'home' | 'inventory' | 'customers' | 'accounts'>('home');

  // Search and Filter states
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = React.useState('all');
  const [homeSalesFilter, setHomeSalesFilter] = React.useState<'today' | 'week' | 'month'>('today');
  
  // Modals & Submitting States
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(null);
  const [isBillingOpen, setIsBillingOpen] = React.useState(false);
  const [isAddStockOpen, setIsAddStockOpen] = React.useState(false);
  const [isCreateItemOpen, setIsCreateItemOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Billing Flow States
  const [billingCustomer, setBillingCustomer] = React.useState('');
  const [billingPhone, setBillingPhone] = React.useState('');
  const [billingSearch, setBillingSearch] = React.useState('');
  const [billingCart, setBillingCart] = React.useState<{ product: Product; qty: number }[]>([]);
  const [billingDiscount, setBillingDiscount] = React.useState('');
  const [billingMode, setBillingMode] = React.useState<'online' | 'cash'>('online');

  // Inventory Stock Add States
  const [stockProductSelect, setStockProductSelect] = React.useState('');
  const [stockAddQty, setStockAddQty] = React.useState('');

  // Item Creation (Fast Unified Form)
  const [fastName, setFastName] = React.useState('');
  const [fastCode, setFastCode] = React.useState('');
  const [fastPurchasePrice, setFastPurchasePrice] = React.useState('');
  const [fastSellingPrice, setFastSellingPrice] = React.useState('');
  const [fastUnit, setFastUnit] = React.useState('Kilo');
  const [fastCategory, setFastCategory] = React.useState('Spices & Herbs');

  // Selected customer history popup state
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = React.useState<{ name: string; phone: string } | null>(null);

  // Expense States
  const [isAddExpenseOpen, setIsAddExpenseOpen] = React.useState(false);
  const [expenseTitle, setExpenseTitle] = React.useState('');
  const [expenseAmount, setExpenseAmount] = React.useState('');
  const [expenseRemarks, setExpenseRemarks] = React.useState('');

  // Transaction Editing States
  const [editingTransaction, setEditingTransaction] = React.useState<ShopTransaction | null>(null);
  const [editTxCustomer, setEditTxCustomer] = React.useState('');
  const [editTxAmount, setEditTxAmount] = React.useState('');
  const [editTxRemarks, setEditTxRemarks] = React.useState('');
  const [editTxMode, setEditTxMode] = React.useState<'online' | 'cash'>('online');

  // WhatsApp Template States
  const [isTemplateModalOpen, setIsTemplateModalOpen] = React.useState(false);
  const [selectedCustomerForWhatsApp, setSelectedCustomerForWhatsApp] = React.useState<{ name: string; phone: string } | null>(null);
  const [whatsappTemplates, setWhatsappTemplates] = React.useState<{ id: string; text: string }[]>([]);
  const [newTemplateText, setNewTemplateText] = React.useState('');

  // Firestore listeners
  React.useEffect(() => {
    setIsLoading(true);
    
    // 1. Showcase products (App Catalog)
    const prodCollection = collection(db, 'shopProducts');
    const qProd = query(prodCollection, orderBy('timestamp', 'desc'));
    const unsubscribeProds = onSnapshot(qProd, (snapshot) => {
      const allProds = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate(),
        } as Product;
      });
      setProducts(allProds);
      setIsLoading(false);
    }, (err) => {
      console.error(err);
      setIsLoading(false);
    });

    // 2. Physical Inventory products (Billing & Ops)
    const invCollection = collection(db, 'shopInventoryProducts');
    const qInv = query(invCollection, orderBy('timestamp', 'desc'));
    const unsubscribeInv = onSnapshot(qInv, (snapshot) => {
      const allProds = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate(),
        } as Product;
      });
      setInventoryProducts(allProds);
    }, (err) => console.error(err));

    // 3. Transactions (Billing & Ops)
    const txCollection = collection(db, 'shopInventoryTransactions');
    const qTx = query(txCollection, orderBy('date', 'desc'));
    const unsubscribeTx = onSnapshot(qTx, (snapshot) => {
      const allTx = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as ShopTransaction));
      setTransactions(allTx);
    }, (err) => console.error(err));

    // 4. Stock logs (Billing & Ops)
    const logsCollection = collection(db, 'shopInventoryStockLogs');
    const qLogs = query(logsCollection, orderBy('timestamp', 'desc'));
    const unsubscribeLogs = onSnapshot(qLogs, (snapshot) => {
      const allLogs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setStockLogs(allLogs);
    }, (err) => console.error(err));

    // 5. WhatsApp templates (Billing & Ops)
    const templatesCollection = collection(db, 'shopWhatsappTemplates');
    const qTemplates = query(templatesCollection, orderBy('timestamp', 'asc'));
    const unsubscribeTemplates = onSnapshot(qTemplates, async (snapshot) => {
      if (snapshot.empty) {
        // If empty, write default templates
        const defaultTemplates = [
          "Hello {name}, your requested stock has arrived! Visit us today to grab yours.",
          "Hi {name}, new fresh items have been stocked in Avesh's Shop. Come check them out!",
          "Hello {name}, thank you for shopping with us. Hope to see you again soon!"
        ];
        for (const t of defaultTemplates) {
          try {
            await addDoc(collection(db, 'shopWhatsappTemplates'), {
              text: t,
              timestamp: serverTimestamp()
            });
          } catch (e) {
            console.error("Init template failed:", e);
          }
        }
      } else {
        const allTemplates = snapshot.docs.map(doc => ({
          id: doc.id,
          text: doc.data().text || '',
        }));
        setWhatsappTemplates(allTemplates);
      }
    }, (err) => console.error(err));

    return () => {
      unsubscribeProds();
      unsubscribeInv();
      unsubscribeTx();
      unsubscribeLogs();
      unsubscribeTemplates();
    };
  }, []);

  const allCategoryNames = React.useMemo(() => {
    return DEFAULT_CATEGORIES;
  }, []);

  // Logout / Lock Portal
  const handleLogout = () => {
    localStorage.removeItem('shop_admin_authenticated');
    window.location.reload();
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    try {
      await deleteProduct(id);
      toast({
        title: 'Product Deleted',
        description: `"${name}" was successfully removed.`,
      });
    } catch (e) {
      toast({
        title: 'Error',
        description: 'Failed to delete product.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'shopInventoryTransactions', id));
      toast({
        title: 'Transaction Removed',
        description: 'The ledger record was deleted successfully.',
      });
    } catch (err) {
      toast({
        title: 'Delete Failed',
        description: 'Could not remove transaction record.',
        variant: 'destructive',
      });
    }
  };

  // Stat computations (Sales Analytics)
  const salesStats = React.useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const thisMonthPrefix = format(new Date(), 'yyyy-MM');

    let todaySales = 0;
    let weekSales = 0;
    let monthSales = 0;

    transactions.filter(t => t.type === 'sell').forEach(t => {
      if (t.date === todayStr) {
        todaySales += t.amount;
      }
      const tDate = new Date(t.date);
      if (tDate >= oneWeekAgo) {
        weekSales += t.amount;
      }
      if (t.date.startsWith(thisMonthPrefix)) {
        monthSales += t.amount;
      }
    });

    const totalStockValue = inventoryProducts.reduce((sum, p) => sum + ((p.quantity || 0) * (p.price || 0)), 0);
    const lowStockCount = inventoryProducts.filter(p => (p.quantity || 0) <= 5).length;

    return {
      todaySales,
      weekSales,
      monthSales,
      totalStockValue,
      lowStockCount
    };
  }, [transactions, inventoryProducts]);

  const fastSellingItem = React.useMemo(() => {
    const counts: Record<string, number> = {};
    transactions.filter(t => t.type === 'sell').forEach(t => {
      if (t.remarks && t.remarks.startsWith('Sold: ')) {
        const parts = t.remarks.replace('Sold: ', '').split('.')[0].split(',');
        parts.forEach(part => {
          const match = part.trim().match(/^(\d+)x\s+(.+)$/);
          if (match) {
            const qty = parseInt(match[1], 10);
            const name = match[2].trim();
            counts[name] = (counts[name] || 0) + qty;
          }
        });
      }
    });
    
    let topName = '';
    let topQty = 0;
    Object.entries(counts).forEach(([name, qty]) => {
      if (qty > topQty) {
        topQty = qty;
        topName = name;
      }
    });
    
    return topQty > 0 ? `${topName} (${topQty} sold)` : 'No sales yet';
  }, [transactions]);

  const homeFilteredSales = React.useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const thisMonthPrefix = format(new Date(), 'yyyy-MM');

    return transactions
      .filter(t => t.type === 'sell')
      .filter(t => {
        if (homeSalesFilter === 'today') {
          return t.date === todayStr;
        } else if (homeSalesFilter === 'week') {
          return new Date(t.date) >= oneWeekAgo;
        } else {
          return t.date.startsWith(thisMonthPrefix);
        }
      });
  }, [transactions, homeSalesFilter]);

  const homeExtendedStats = React.useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const thisMonthPrefix = format(new Date(), 'yyyy-MM');

    let todayUPI = 0;
    let todayCash = 0;
    let monthUPI = 0;
    let monthCash = 0;
    let todaySalesCount = 0;
    let monthSalesCount = 0;
    
    // Profit calculations
    let todayProfit = 0;
    let monthProfit = 0;

    // Create a product map for quick price/purchase price lookups
    const prodMap = new Map<string, { price: number; purchasePrice: number }>();
    inventoryProducts.forEach(p => {
      prodMap.set(p.name.toLowerCase().trim(), {
        price: p.price || 0,
        purchasePrice: p.purchasePrice || 0
      });
    });

    transactions.filter(t => t.type === 'sell').forEach(t => {
      const isToday = t.date === todayStr;
      const isThisMonth = t.date.startsWith(thisMonthPrefix);
      const isUPI = t.tags && (t.tags.includes('UPI') || t.tags.includes('Online'));

      if (isToday) {
        todaySalesCount++;
        if (isUPI) todayUPI += t.amount;
        else todayCash += t.amount;
      }
      if (isThisMonth) {
        monthSalesCount++;
        if (isUPI) monthUPI += t.amount;
        else monthCash += t.amount;
      }

      // Calculate profit if remarks have items
      if (t.remarks && t.remarks.startsWith('Sold: ')) {
        const parts = t.remarks.replace('Sold: ', '').split('.')[0].split(',');
        let txProfit = 0;
        parts.forEach(part => {
          const match = part.trim().match(/^(\d+)x\s+(.+)$/);
          if (match) {
            const qty = parseInt(match[1], 10);
            const name = match[2].trim().toLowerCase();
            const prod = prodMap.get(name);
            if (prod) {
              const unitProfit = prod.price - prod.purchasePrice;
              txProfit += unitProfit * qty;
            }
          }
        });
        if (isToday) todayProfit += txProfit;
        if (isThisMonth) monthProfit += txProfit;
      }
    });

    return {
      todayUPI,
      todayCash,
      monthUPI,
      monthCash,
      todayAOV: todaySalesCount > 0 ? Math.round((todayUPI + todayCash) / todaySalesCount) : 0,
      monthAOV: monthSalesCount > 0 ? Math.round((monthUPI + monthCash) / monthSalesCount) : 0,
      todayProfit,
      monthProfit
    };
  }, [transactions, inventoryProducts]);

  const accountingStats = React.useMemo(() => {
    let totalRevenue = 0;
    let totalExpenses = 0;
    let totalPurchases = 0;
    let totalCOGS = 0;

    const prodMap = new Map<string, { price: number; purchasePrice: number }>();
    inventoryProducts.forEach(p => {
      prodMap.set(p.name.toLowerCase().trim(), {
        price: p.price || 0,
        purchasePrice: p.purchasePrice || 0
      });
    });

    transactions.forEach(t => {
      if (t.type === 'sell') {
        totalRevenue += t.amount;
        if (t.remarks && t.remarks.startsWith('Sold: ')) {
          const parts = t.remarks.replace('Sold: ', '').split('.')[0].split(',');
          parts.forEach(part => {
            const match = part.trim().match(/^(\d+)x\s+(.+)$/);
            if (match) {
              const qty = parseInt(match[1], 10);
              const name = match[2].trim().toLowerCase();
              const prod = prodMap.get(name);
              if (prod) {
                totalCOGS += prod.purchasePrice * qty;
              }
            }
          });
        }
      } else if (t.type === 'expense') {
        totalExpenses += t.amount;
      } else if (t.type === 'purchase') {
        totalPurchases += t.amount;
      }
    });

    const netProfit = totalRevenue - totalCOGS - totalExpenses;

    return {
      totalRevenue,
      totalExpenses,
      totalPurchases,
      totalCOGS,
      netProfit
    };
  }, [transactions, inventoryProducts]);

  const topSellingProductsChart = React.useMemo(() => {
    const counts: Record<string, number> = {};
    transactions.filter(t => t.type === 'sell').forEach(t => {
      if (t.remarks && t.remarks.startsWith('Sold: ')) {
        const parts = t.remarks.replace('Sold: ', '').split('.')[0].split(',');
        parts.forEach(part => {
          const match = part.trim().match(/^(\d+)x\s+(.+)$/);
          if (match) {
            const qty = parseInt(match[1], 10);
            const name = match[2].trim();
            counts[name] = (counts[name] || 0) + qty;
          }
        });
      }
    });

    const sorted = Object.entries(counts)
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty);

    const maxQty = sorted[0]?.qty || 1;
    return sorted.slice(0, 5).map(item => ({
      ...item,
      percentage: Math.round((item.qty / maxQty) * 100)
    }));
  }, [transactions]);

  const groupedStockLogs = React.useMemo(() => {
    const groups: Record<string, any[]> = {};
    
    stockLogs.forEach(log => {
      const dateObj = log.timestamp?.toDate ? log.timestamp.toDate() : (log.timestamp ? new Date(log.timestamp) : null);
      if (!dateObj) return;

      const dateStr = format(dateObj, 'dd MMM yyyy');
      const timeStr = format(dateObj, 'hh:mm a');

      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push({
        ...log,
        timeStr
      });
    });

    return Object.entries(groups).map(([date, logs]) => ({
      date,
      logs
    }));
  }, [stockLogs]);

  // Billing Flow functions
  const handleAddToBillingCart = (product: Product) => {
    const existing = billingCart.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.qty >= (product.quantity || 0)) {
        toast({ title: 'Out of Stock', description: `Only ${product.quantity} items available in stock.`, variant: 'destructive' });
        return;
      }
      setBillingCart(billingCart.map(item => item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item));
    } else {
      if ((product.quantity || 0) <= 0) {
        toast({ title: 'Out of Stock', description: 'This item is sold out.', variant: 'destructive' });
        return;
      }
      setBillingCart([...billingCart, { product, qty: 1 }]);
    }
  };

  const handleRemoveFromBillingCart = (productId: string) => {
    setBillingCart(billingCart.filter(item => item.product.id !== productId));
  };

  const handleUpdateCartQty = (productId: string, qty: number, maxQty: number) => {
    if (qty <= 0) {
      handleRemoveFromBillingCart(productId);
      return;
    }
    if (qty > maxQty) {
      toast({ title: 'Stock Limit Reached', description: `Only ${maxQty} available.`, variant: 'destructive' });
      return;
    }
    setBillingCart(billingCart.map(item => item.product.id === productId ? { ...item, qty } : item));
  };

  const cartTotal = React.useMemo(() => {
    const subtotal = billingCart.reduce((sum, item) => sum + ((item.product.price || 0) * item.qty), 0);
    const discountAmt = parseFloat(billingDiscount) || 0;
    return Math.max(0, subtotal - discountAmt);
  }, [billingCart, billingDiscount]);

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (billingCart.length === 0) {
      toast({ title: 'Cart Empty', description: 'Add at least one item to proceed.', variant: 'destructive' });
      return;
    }
    if (!billingCustomer.trim()) {
      toast({ title: 'Required Info', description: 'Please enter customer name.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const itemDetails = billingCart.map(item => `${item.qty}x ${item.product.name}`).join(', ');
      
      // Save Transaction
      await addDoc(collection(db, 'shopInventoryTransactions'), {
        type: 'sell',
        customerName: billingCustomer.trim(),
        amount: cartTotal,
        date: todayStr,
        remarks: `Sold: ${itemDetails}. ${billingPhone ? `Phone: ${billingPhone}` : ''} ${billingDiscount ? `(Discount: ₹${billingDiscount})` : ''}`,
        tags: [billingMode === 'online' ? 'UPI' : 'Cash', 'Store Sale'],
        timestamp: serverTimestamp()
      });

      // Decrement product stock in Firestore
      for (const item of billingCart) {
        const prodRef = doc(db, 'shopInventoryProducts', item.product.id);
        const newQty = Math.max(0, (item.product.quantity || 0) - item.qty);
        await updateDoc(prodRef, { quantity: newQty });
      }

      toast({ title: 'Sale Recorded Successfully', description: `Total: ₹${cartTotal.toLocaleString('en-IN')}. Stock updated.` });
      
      // Reset Billing Page
      setBillingCustomer('');
      setBillingPhone('');
      setBillingCart([]);
      setBillingDiscount('');
      setIsBillingOpen(false);
    } catch (err) {
      console.error(err);
      toast({ title: 'Error Completing Sale', description: 'Could not update data. Try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Create fast product entry (Inventory Tab)
  const handleFastCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fastName.trim() || !fastSellingPrice.trim()) {
      toast({ title: 'Missing parameters', description: 'Name and Selling Price are required.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const sellPrice = parseFloat(fastSellingPrice);
      const buyPrice = parseFloat(fastPurchasePrice) || 0;
      
      await addDoc(collection(db, 'shopInventoryProducts'), {
        name: fastName.trim(),
        itemCode: fastCode.trim() || null,
        price: sellPrice,
        purchasePrice: buyPrice,
        quantity: 0, // initially out of stock, use add stock controller
        unit: fastUnit,
        category: fastCategory,
        description: `Premium valley product - ${fastName.trim()}`,
        imageUrl: '',
        timestamp: serverTimestamp()
      });

      toast({ title: 'Product Created Successfully', description: `"${fastName}" added with zero initial stock.` });
      setFastName('');
      setFastCode('');
      setFastPurchasePrice('');
      setFastSellingPrice('');
    } catch (err) {
      console.error(err);
      toast({ title: 'Failed to create product', description: 'Try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add stock controller with logs
  const handleAddStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(stockAddQty, 10);
    if (!stockProductSelect || isNaN(qty) || qty <= 0) {
      toast({ title: 'Invalid inputs', description: 'Select product and positive stock count.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedProd = inventoryProducts.find(p => p.id === stockProductSelect);
      if (!selectedProd) return;

      const currentQty = selectedProd.quantity || 0;
      const targetQty = currentQty + qty;

      // Update Firebase quantity
      await updateDoc(doc(db, 'shopInventoryProducts', stockProductSelect), {
        quantity: targetQty
      });

      // Write Stock Arrival Log
      await addDoc(collection(db, 'shopInventoryStockLogs'), {
        productId: stockProductSelect,
        productName: selectedProd.name,
        qtyAdded: qty,
        unit: selectedProd.unit || 'pcs',
        timestamp: serverTimestamp()
      });

      toast({ title: 'Stock Replenished!', description: `"${selectedProd.name}" is now updated to ${targetQty} count.` });
      setStockAddQty('');
      setIsAddStockOpen(false);
    } catch (err) {
      console.error(err);
      toast({ title: 'Error adding stock', description: 'Failed to update ledger.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseTitle.trim() || !expenseAmount.trim()) {
      toast({ title: 'Missing parameters', description: 'Title and Amount are required.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const amt = parseFloat(expenseAmount);
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      
      await addDoc(collection(db, 'shopInventoryTransactions'), {
        type: 'expense',
        customerName: expenseTitle.trim(),
        amount: amt,
        date: todayStr,
        remarks: expenseRemarks.trim() || 'Store Expense',
        tags: ['Expense'],
        timestamp: serverTimestamp()
      });

      toast({ title: 'Expense Recorded', description: `₹${amt} recorded under "${expenseTitle}".` });
      setExpenseTitle('');
      setExpenseAmount('');
      setExpenseRemarks('');
      setIsAddExpenseOpen(false);
    } catch (err) {
      console.error(err);
      toast({ title: 'Failed to record expense', description: 'Try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditingTransaction = (tx: ShopTransaction) => {
    setEditingTransaction(tx);
    setEditTxCustomer(tx.customerName);
    setEditTxAmount(tx.amount.toString());
    setEditTxRemarks(tx.remarks || '');
    const isUPI = tx.tags && (tx.tags.includes('UPI') || tx.tags.includes('Online'));
    setEditTxMode(isUPI ? 'online' : 'cash');
  };

  const handleUpdateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTransaction) return;

    setIsSubmitting(true);
    try {
      const amt = parseFloat(editTxAmount) || 0;
      const txRef = doc(db, 'shopInventoryTransactions', editingTransaction.id);
      
      const updatedTags = editingTransaction.type === 'sell'
        ? [editTxMode === 'online' ? 'UPI' : 'Cash', 'Store Sale']
        : editingTransaction.type === 'expense' ? ['Expense'] : ['Purchase'];

      await updateDoc(txRef, {
        customerName: editTxCustomer.trim(),
        amount: amt,
        remarks: editTxRemarks.trim(),
        tags: updatedTags
      });

      toast({ title: 'Transaction Updated', description: 'Changes saved successfully.' });
      setEditingTransaction(null);
    } catch (err) {
      console.error(err);
      toast({ title: 'Update Failed', description: 'Could not modify transaction record.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddTemplate = async () => {
    if (!newTemplateText.trim()) return;
    try {
      await addDoc(collection(db, 'shopWhatsappTemplates'), {
        text: newTemplateText.trim(),
        timestamp: serverTimestamp()
      });
      setNewTemplateText('');
      toast({ title: 'Template Added', description: 'WhatsApp template saved to cloud.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Error', description: 'Failed to add template to cloud.', variant: 'destructive' });
    }
  };

  const handleRemoveTemplate = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'shopWhatsappTemplates', id));
      toast({ title: 'Template Removed', description: 'Template deleted from cloud.' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Error', description: 'Failed to delete template.', variant: 'destructive' });
    }
  };

  const handleSendWhatsApp = (template: string) => {
    if (!selectedCustomerForWhatsApp) return;
    const formattedMessage = template.replace(/{name}/g, selectedCustomerForWhatsApp.name);
    let phoneNum = selectedCustomerForWhatsApp.phone.replace(/[^0-9]/g, '');
    if (phoneNum.length === 10) {
      phoneNum = '91' + phoneNum;
    }
    const url = `https://wa.me/${phoneNum}?text=${encodeURIComponent(formattedMessage)}`;
    window.open(url, '_blank');
    setIsTemplateModalOpen(false);
  };

  // Customers drilldown data compile
  const customerList = React.useMemo(() => {
    const listMap: Map<string, { name: string; phone: string; visits: number; spend: number; txs: ShopTransaction[] }> = new Map();
    
    transactions.filter(t => t.type === 'sell').forEach(t => {
      const key = t.customerName.trim().toLowerCase();
      
      // Parse phone if written in remarks
      let phone = '';
      if (t.remarks && t.remarks.includes('Phone:')) {
        const match = t.remarks.match(/Phone:\s*([0-9\s-]+)/);
        if (match) phone = match[1].trim();
      }

      if (!listMap.has(key)) {
        listMap.set(key, {
          name: t.customerName,
          phone: phone || 'N/A',
          visits: 0,
          spend: 0,
          txs: []
        });
      }
      
      const record = listMap.get(key)!;
      record.visits += 1;
      record.spend += t.amount;
      record.txs.push(t);
      if (phone && record.phone === 'N/A') {
        record.phone = phone;
      }
    });

    const res: { name: string; phone: string; visits: number; spend: number; txs: ShopTransaction[] }[] = [];
    listMap.forEach(v => res.push(v));
    return res.sort((a, b) => b.spend - a.spend); // highest spending customer first
  }, [transactions]);

  // Billing Item Search
  const searchFilteredProducts = React.useMemo(() => {
    return inventoryProducts.filter(p => {
      const queryStr = billingSearch.toLowerCase();
      return p.name.toLowerCase().includes(queryStr) || 
             (p.itemCode && p.itemCode.toLowerCase().includes(queryStr));
    });
  }, [inventoryProducts, billingSearch]);

  // General inventory lists filter
  const filterCatalog = React.useMemo(() => {
    return products.filter(p => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = p.name.toLowerCase().includes(q) || 
                            (p.description && p.description.toLowerCase().includes(q)) ||
                            (p.itemCode && p.itemCode.toLowerCase().includes(q));
      const matchesCat = selectedCategoryFilter === 'all' || p.category === selectedCategoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [products, searchQuery, selectedCategoryFilter]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 antialiased font-sans pb-32 max-w-full overflow-x-hidden">
      
      {/* Premium Header */}
      <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-xl border-b border-slate-100 px-5 py-4 flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-emerald-850 to-emerald-950 flex items-center justify-center text-white shadow-lg">
              <ShoppingBag className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-base font-black text-slate-900 tracking-tight leading-none">Avesh's Shop Hub</h1>
              <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest block mt-1">
                Sanazari Retail & Catalog
              </span>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleLogout}
            className="text-slate-400 hover:text-red-650 hover:bg-rose-50/50 rounded-2xl font-bold gap-1 text-xs"
          >
            Lock Portal
          </Button>
        </div>

        {/* Top Operational Switcher */}
        <div className="relative flex w-full max-w-xs h-10 items-center rounded-full bg-slate-100 p-1 mx-auto mt-1 border border-slate-200/20">
          <div
            className={cn(
              'absolute left-1 h-8 w-[calc(50%-4px)] rounded-full bg-white shadow-md transition-transform duration-300 ease-in-out',
              activeMode === 'app' && 'translate-x-[calc(100%+6px)]'
            )}
          />
          <button
            onClick={() => setActiveMode('ledger')}
            className={cn(
              'relative z-10 flex flex-1 items-center justify-center gap-1.5 h-full text-xs font-black uppercase tracking-wider transition-colors',
              activeMode === 'ledger' ? 'text-slate-800' : 'text-slate-450'
            )}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Billing & Ops</span>
          </button>
          <button
            onClick={() => setActiveMode('app')}
            className={cn(
              'relative z-10 flex flex-1 items-center justify-center gap-1.5 h-full text-xs font-black uppercase tracking-wider transition-colors',
              activeMode === 'app' ? 'text-slate-800' : 'text-slate-450'
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>App Catalog</span>
          </button>
        </div>
      </header>

      {/* Mode 1: App Catalog management */}
      {activeMode === 'app' && (
        <main className="flex-1 p-4 md:p-6 max-w-lg mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-300">
          
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black tracking-widest text-emerald-800 uppercase bg-emerald-50 px-3 py-1 rounded-full w-fit">
                App Store Showcase
              </span>
              <h2 className="text-xl font-black text-slate-900 tracking-tight mt-1.5">Manage App Catalog</h2>
            </div>
            
            <Dialog open={isAddProductOpen} onOpenChange={setIsAddProductOpen}>
              <DialogTrigger asChild>
                <Button className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold h-10 px-4 rounded-xl shadow-md flex items-center gap-1.5 text-xs border-none">
                  <Plus className="w-4 h-4" /> Add Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md w-[92%] rounded-[2.5rem] p-0 max-h-[90vh] overflow-y-auto border-none">
                <div className="p-6">
                  <DialogHeader>
                    <DialogTitle className="text-lg font-black text-slate-800">Add Showcase Product</DialogTitle>
                    <DialogDescription className="text-xs text-slate-400">Create details, upload pictures, and feature on catalog homepage.</DialogDescription>
                  </DialogHeader>
                  <ProductForm onSave={() => setIsAddProductOpen(false)} />
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Search bar */}
          <div className="flex flex-col gap-3 bg-white p-3.5 rounded-[2rem] border border-slate-100 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                type="text"
                placeholder="Search catalog items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs"
              />
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-50 overflow-x-auto scroll-hide">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="h-8 px-2 rounded-xl border border-slate-100 bg-slate-50 text-[10px] font-black uppercase text-slate-600 outline-none cursor-pointer"
              >
                <option value="all">All Categories</option>
                {allCategoryNames.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Item Catalog Cards */}
          <div className="space-y-3">
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-800" />
              </div>
            ) : filterCatalog.length > 0 ? (
              filterCatalog.map((p) => (
                <div key={p.id} className="bg-white p-3 rounded-2xl border border-slate-100 shadow-3xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0 aspect-square">
                      {p.imageUrl ? (
                        <Image src={transformGoogleDriveUrl(p.imageUrl)} alt={p.name} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs">📦</div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[8px] font-black text-emerald-800 bg-emerald-50 border border-emerald-100/30 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                        {p.category}
                      </span>
                      <h4 className="font-extrabold text-xs text-slate-800 truncate mt-1 leading-none">{p.name}</h4>
                      <p className="text-[10px] font-bold text-slate-500 mt-1">₹{p.price} / {p.unit || 'pcs'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button 
                      onClick={() => setEditingProduct(p)} 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-50"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl text-slate-350 hover:text-red-650 hover:bg-red-50/50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="rounded-[2rem] max-w-sm w-[90%] border-none p-6">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-slate-805 font-extrabold text-base">Delete product from App?</AlertDialogTitle>
                          <AlertDialogDescription className="text-slate-400 text-xs">This will completely remove "{p.name}" from public listing.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="mt-4 gap-2">
                          <AlertDialogCancel className="rounded-xl border-slate-100 font-bold text-slate-550 text-xs h-10">Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteProduct(p.id, p.name)} className="bg-red-550 hover:bg-red-650 text-white rounded-xl font-bold text-xs h-10 border-none">
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 bg-white rounded-[2rem] p-6 border border-slate-100">
                <p className="text-xs font-semibold text-slate-450">No products found in showcase.</p>
              </div>
            )}
          </div>

          {/* Edit Product Overlay */}
          <Dialog open={!!editingProduct} onOpenChange={(open) => !open && setEditingProduct(null)}>
            <DialogContent className="max-w-md w-[92%] rounded-[2.5rem] p-0 max-h-[90vh] overflow-y-auto border-none">
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="text-lg font-black text-slate-800">Edit Product Catalog Details</DialogTitle>
                </DialogHeader>
                {editingProduct && <ProductForm initialData={editingProduct} onSave={() => setEditingProduct(null)} />}
              </div>
            </DialogContent>
          </Dialog>

        </main>
      )}

      {/* Mode 2: Operations & Sales billing */}
      {activeMode === 'ledger' && (
        <main className="flex-1 p-4 md:p-6 max-w-lg mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-300">
          
          {/* TAB 2.1: OPERATIONAL HOME (SALES KPI & BILLING TRIGER) */}
          {activeTab === 'home' && (
            <div className="space-y-6">
              
              {/* Sales KPIs Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-28">
                  <span className="text-[8px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Today Sales
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-850 tracking-tight">₹{salesStats.todaySales.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Live store collection</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-28">
                  <span className="text-[8px] font-black text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Weekly Sales
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-855 tracking-tight">₹{salesStats.weekSales.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Past 7 days revenue</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-28">
                  <span className="text-[8px] font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    This Month
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">₹{salesStats.monthSales.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Monthly cumulative</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-28">
                  <span className="text-[8px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Est. Stock Value
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-850 tracking-tight">₹{salesStats.totalStockValue.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-450 uppercase mt-0.5">{salesStats.lowStockCount} items running low</p>
                  </div>
                </div>
              </div>

              {/* Primary Billing Trigger */}
              <Dialog open={isBillingOpen} onOpenChange={setIsBillingOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full bg-gradient-to-tr from-emerald-800 to-emerald-900 hover:from-emerald-900 hover:to-emerald-950 text-white font-extrabold h-14 rounded-2xl shadow-lg shadow-emerald-800/10 flex items-center justify-center gap-2 active:scale-95 transition-all text-sm border-none">
                    <TrendingUp className="w-5 h-5 stroke-[2.5px]" />
                    Sell Products (Create Bill)
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md w-[92%] h-[90vh] rounded-[2.5rem] border-none p-0 overflow-hidden flex flex-col">
                  <DialogHeader className="p-5 border-b shrink-0">
                    <DialogTitle className="text-lg font-black text-slate-800">Retail Sales Counter</DialogTitle>
                    <DialogDescription className="text-xs text-slate-400">Checkout products, decrement store stock, and record payment ledger entries.</DialogDescription>
                  </DialogHeader>
                  
                  <form onSubmit={handleCompleteSale} className="flex-1 overflow-y-auto p-5 space-y-4 flex flex-col">
                    
                    {/* Customer Parameters */}
                    <div className="grid grid-cols-2 gap-3 shrink-0">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1 tracking-wider">Customer Name</label>
                        <Input 
                          type="text" 
                          required 
                          placeholder="e.g. Rijvan Sahab" 
                          value={billingCustomer} 
                          onChange={(e) => setBillingCustomer(e.target.value)} 
                          className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1 tracking-wider">Phone (Optional)</label>
                        <Input 
                          type="tel" 
                          placeholder="98765xxxxx" 
                          value={billingPhone} 
                          onChange={(e) => setBillingPhone(e.target.value)} 
                          className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                        />
                      </div>
                    </div>

                    {/* Search and select item row */}
                    <div className="space-y-1.5 shrink-0">
                      <label className="text-[9px] font-black text-slate-400 uppercase pl-1 tracking-wider">Search Shop Items</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input 
                          type="text" 
                          placeholder="Search items by name or code..." 
                          value={billingSearch} 
                          onChange={(e) => setBillingSearch(e.target.value)} 
                          className="pl-9 h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                        />
                      </div>

                      {/* Dropdown matching products */}
                      {billingSearch.trim().length > 0 && (
                        <div className="border border-slate-100 bg-white shadow-lg rounded-2xl p-2 max-h-36 overflow-y-auto space-y-1.5">
                          {searchFilteredProducts.length > 0 ? (
                            searchFilteredProducts.map(p => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  handleAddToBillingCart(p);
                                  setBillingSearch('');
                                }}
                                className="w-full text-left p-2 rounded-xl hover:bg-slate-50 flex items-center justify-between text-xs font-semibold"
                              >
                                <span>{p.name} ({p.unit})</span>
                                <span className="font-extrabold text-emerald-800">₹{p.price} | Stock: {p.quantity || 0}</span>
                              </button>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-400 text-center py-2 font-bold">No matching products.</p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Cart Items List */}
                    <div className="flex-1 border border-slate-100 bg-slate-50/30 rounded-2xl p-3 overflow-y-auto space-y-2 min-h-[140px]">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Billing Cart</span>
                      {billingCart.length > 0 ? (
                        billingCart.map(item => (
                          <div key={item.product.id} className="flex items-center justify-between bg-white border border-slate-100 p-2.5 rounded-xl shadow-3xs">
                            <div className="min-w-0 flex-1 pr-2">
                              <h5 className="font-extrabold text-xs text-slate-800 truncate">{item.product.name}</h5>
                              <span className="text-[9px] text-slate-450 block mt-0.5">₹{item.product.price} / {item.product.unit}</span>
                            </div>
                            
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(item.product.id, parseFloat((item.qty - (item.product.unit === 'Kilo' ? 0.1 : 1)).toFixed(2)), item.product.quantity || 0)}
                                className="h-7 w-7 rounded-lg bg-slate-50 border border-slate-100 text-slate-500 hover:text-emerald-850 flex items-center justify-center active:scale-95 transition-all"
                              >
                                <MinusCircle className="w-3.5 h-3.5" />
                              </button>
                              <Input
                                type="number"
                                step={item.product.unit === 'Kilo' ? '0.01' : '1'}
                                min="0.01"
                                max={item.product.quantity || 0}
                                value={item.qty}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (!isNaN(val)) {
                                    handleUpdateCartQty(item.product.id, val, item.product.quantity || 0);
                                  }
                                }}
                                className="h-7 w-16 rounded-lg bg-slate-50 border border-slate-200 text-center font-black text-xs px-1 focus-visible:ring-emerald-800/20"
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(item.product.id, parseFloat((item.qty + (item.product.unit === 'Kilo' ? 0.1 : 1)).toFixed(2)), item.product.quantity || 0)}
                                className="h-7 w-7 rounded-lg bg-slate-50 border border-slate-100 text-slate-500 hover:text-emerald-850 flex items-center justify-center active:scale-95 transition-all"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full py-6 text-center text-slate-350">
                          <ShoppingBag className="w-8 h-8 stroke-[1.5px] mb-2" />
                          <p className="text-[10px] font-bold">Cart is empty. Search products above to add.</p>
                        </div>
                      )}
                    </div>

                    {/* Discount & Payment mode */}
                    <div className="grid grid-cols-2 gap-3 shrink-0 pt-2 border-t">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1 tracking-wider">Discount (₹)</label>
                        <div className="relative">
                          <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-450" />
                          <Input 
                            type="number" 
                            min="0"
                            placeholder="0.0" 
                            value={billingDiscount} 
                            onChange={(e) => setBillingDiscount(e.target.value)} 
                            className="pl-9 h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1 tracking-wider">Payment Mode</label>
                        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl h-10">
                          <button
                            type="button"
                            onClick={() => setBillingMode('online')}
                            className={cn("py-1 text-[10px] font-black rounded-lg transition-all", billingMode === 'online' ? 'bg-white text-emerald-800 shadow-3xs' : 'text-slate-450 hover:text-slate-700')}
                          >
                            UPI
                          </button>
                          <button
                            type="button"
                            onClick={() => setBillingMode('cash')}
                            className={cn("py-1 text-[10px] font-black rounded-lg transition-all", billingMode === 'cash' ? 'bg-white text-emerald-800 shadow-3xs' : 'text-slate-450 hover:text-slate-700')}
                          >
                            Cash
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Checkout CTA */}
                    <div className="pt-4 shrink-0 flex items-center justify-between border-t gap-4">
                      <div>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Grand Total</span>
                        <h4 className="text-xl font-black text-emerald-800">₹{cartTotal.toLocaleString('en-IN')}</h4>
                      </div>
                      <Button
                        type="submit"
                        disabled={isSubmitting || billingCart.length === 0}
                        className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold px-6 h-11 rounded-xl shadow-lg border-none text-xs"
                      >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Record Sale & Bill'}
                      </Button>
                    </div>

                  </form>
                </DialogContent>
              </Dialog>

              {/* Sales Insights Block */}
              <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-3xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2.5">
                  <h4 className="text-[10px] font-black uppercase text-slate-800 tracking-widest">Store Insights & Analytics</h4>
                  <span className="text-[8px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md uppercase tracking-wider">Live</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Profit Estimator */}
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider">Est. Net Profit (Today)</span>
                    <h4 className="text-base font-black text-slate-800">₹{homeExtendedStats.todayProfit.toLocaleString('en-IN')}</h4>
                    <p className="text-[8px] font-bold text-slate-400 block mt-0.5">Month profit: ₹{homeExtendedStats.monthProfit.toLocaleString('en-IN')}</p>
                  </div>

                  {/* Average Order Value */}
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider">Avg Order Value (Today)</span>
                    <h4 className="text-base font-black text-slate-800">₹{homeExtendedStats.todayAOV.toLocaleString('en-IN')}</h4>
                    <p className="text-[8px] font-bold text-slate-400 block mt-0.5">Month avg: ₹{homeExtendedStats.monthAOV.toLocaleString('en-IN')}</p>
                  </div>
                </div>

                {/* Cash vs UPI split */}
                <div className="space-y-2 pt-2.5 border-t border-slate-50">
                  <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider text-slate-450">
                    <span>Cash vs UPI Collection (Today)</span>
                    <span>₹{(homeExtendedStats.todayCash + homeExtendedStats.todayUPI).toLocaleString('en-IN')} Total</span>
                  </div>
                  
                  {/* Progress bar split */}
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                    {homeExtendedStats.todayCash + homeExtendedStats.todayUPI > 0 ? (
                      <>
                        <div 
                          style={{ width: `${(homeExtendedStats.todayCash / (homeExtendedStats.todayCash + homeExtendedStats.todayUPI)) * 100}%` }}
                          className="h-full bg-amber-500 transition-all duration-500" 
                          title={`Cash: ₹${homeExtendedStats.todayCash}`}
                        />
                        <div 
                          style={{ width: `${(homeExtendedStats.todayUPI / (homeExtendedStats.todayCash + homeExtendedStats.todayUPI)) * 100}%` }}
                          className="h-full bg-emerald-500 transition-all duration-500" 
                          title={`UPI: ₹${homeExtendedStats.todayUPI}`}
                        />
                      </>
                    ) : (
                      <div className="h-full w-full bg-slate-150" />
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-[9px] font-black text-slate-500 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      <span>Cash: ₹{homeExtendedStats.todayCash.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span>UPI: ₹{homeExtendedStats.todayUPI.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sales Activity Tracker below the button */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Live Sales Tracker</h4>
                  
                  {/* Filter tabs */}
                  <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/40">
                    <button
                      onClick={() => setHomeSalesFilter('today')}
                      className={cn(
                        "px-2.5 py-1 text-[9px] font-black rounded-md transition-all uppercase tracking-wider",
                        homeSalesFilter === 'today' ? "bg-white text-emerald-800 shadow-3xs" : "text-slate-450 hover:text-slate-700"
                      )}
                    >
                      Today
                    </button>
                    <button
                      onClick={() => setHomeSalesFilter('week')}
                      className={cn(
                        "px-2.5 py-1 text-[9px] font-black rounded-md transition-all uppercase tracking-wider",
                        homeSalesFilter === 'week' ? "bg-white text-emerald-800 shadow-3xs" : "text-slate-450 hover:text-slate-700"
                      )}
                    >
                      Week
                    </button>
                    <button
                      onClick={() => setHomeSalesFilter('month')}
                      className={cn(
                        "px-2.5 py-1 text-[9px] font-black rounded-md transition-all uppercase tracking-wider",
                        homeSalesFilter === 'month' ? "bg-white text-emerald-800 shadow-3xs" : "text-slate-450 hover:text-slate-700"
                      )}
                    >
                      Month
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-[2rem] border border-slate-100 shadow-3xs p-4 space-y-3 max-h-[300px] overflow-y-auto">
                  {homeFilteredSales.length > 0 ? (
                    homeFilteredSales.map((tx) => {
                      const formattedDate = tx.date ? new Date(tx.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '';
                      
                      // Extract items sold description from remarks (e.g. "Sold: 2x Almonds")
                      const itemsSold = tx.remarks?.startsWith('Sold: ') 
                        ? tx.remarks.replace('Sold: ', '').split('.')[0] 
                        : '';

                      return (
                        <div key={tx.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-none gap-3">
                          <div className="min-w-0 flex-1">
                            <h5 className="font-extrabold text-xs text-slate-805 truncate">{tx.customerName}</h5>
                            <span className="text-[9px] text-slate-400 font-semibold block mt-0.5 truncate">
                              {itemsSold || tx.remarks || 'Store Sale'}
                            </span>
                            <span className="text-[8px] text-slate-450 font-black tracking-wider uppercase block mt-1">
                              {formattedDate} {tx.tags && tx.tags.map(t => `• ${t}`).join(' ')}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-black text-emerald-850">
                              +₹{tx.amount.toLocaleString('en-IN')}
                            </span>
                            <Button
                              onClick={() => startEditingTransaction(tx)}
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-lg text-slate-400 hover:text-emerald-800 hover:bg-slate-50"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-[10px] font-bold text-slate-400 text-center py-8">
                      No sales recorded for this period.
                    </p>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2.2: OPERATIONAL INVENTORY (STOCK CONTROL & INCOMING LOGS) */}
          {activeTab === 'inventory' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              
              {/* Header Cards (Top of Inventory) */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-28">
                  <span className="text-[8px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Fast Selling
                  </span>
                  <div>
                    <h3 className="text-xs font-black text-slate-850 tracking-tight truncate leading-tight mt-1">{fastSellingItem}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Most quantity checkout</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-28">
                  <span className="text-[8px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Stock Alert
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-850 tracking-tight">{salesStats.lowStockCount} Items</h3>
                    <p className="text-[9px] font-bold text-slate-450 uppercase mt-0.5">Running low or sold out</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="grid grid-cols-2 gap-3">
                <Dialog open={isCreateItemOpen} onOpenChange={setIsCreateItemOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold h-12 rounded-2xl shadow-3xs flex items-center justify-center gap-1.5 text-xs border-none">
                      <PlusCircle className="w-4.5 h-4.5 stroke-[2.2px]" /> Create Item
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md w-[92%] rounded-[2.5rem] p-6 max-h-[90vh] overflow-y-auto border-none">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-black text-slate-850">Create New Product</DialogTitle>
                      <DialogDescription className="text-xs text-slate-400">Add operational items with buying and selling prices.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={(e) => { handleFastCreateProduct(e); setIsCreateItemOpen(false); }} className="space-y-3.5 pt-2">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Item Name</label>
                          <Input 
                            type="text" 
                            required 
                            placeholder="e.g. Walnuts (Akhrot)" 
                            value={fastName} 
                            onChange={(e) => setFastName(e.target.value)} 
                            className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Item Code / Barcode</label>
                          <Input 
                            type="text" 
                            placeholder="e.g. WN-101" 
                            value={fastCode} 
                            onChange={(e) => setFastCode(e.target.value)} 
                            className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Buying Price (₹)</label>
                          <Input 
                            type="number" 
                            placeholder="e.g. 450" 
                            value={fastPurchasePrice} 
                            onChange={(e) => setFastPurchasePrice(e.target.value)} 
                            className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Selling Price (₹)</label>
                          <Input 
                            type="number" 
                            required 
                            placeholder="e.g. 600" 
                            value={fastSellingPrice} 
                            onChange={(e) => setFastSellingPrice(e.target.value)} 
                            className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Unit</label>
                          <div className="relative">
                            <select
                              value={fastUnit}
                              onChange={(e) => setFastUnit(e.target.value)}
                              className="flex h-10 w-full rounded-xl border-none bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none appearance-none cursor-pointer"
                            >
                              <option value="Kilo">Per Kg</option>
                              <option value="Pieces">Per Piece (pcs)</option>
                              <option value="Grams">Per Gram</option>
                              <option value="Box">Per Box</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-450 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center gap-4 pt-2">
                        <div className="flex items-center gap-2">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1 shrink-0">Category:</label>
                          <select
                            value={fastCategory}
                            onChange={(e) => setFastCategory(e.target.value)}
                            className="h-8 px-2 rounded-lg border border-slate-100 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-600 outline-none cursor-pointer shrink-0"
                          >
                            {allCategoryNames.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>

                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold h-10 px-5 rounded-xl border-none shadow-md text-xs"
                        >
                          {isSubmitting ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : 'Create Item'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>

                <Dialog open={isAddStockOpen} onOpenChange={setIsAddStockOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-350 text-slate-700 font-extrabold h-12 rounded-2xl shadow-3xs flex items-center justify-center gap-1.5 transition-all text-xs active:scale-95">
                      <PlusCircle className="w-4.5 h-4.5 text-emerald-800 stroke-[2.2px]" /> Add Stock
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-black text-slate-800">Add Inventory Stock</DialogTitle>
                      <DialogDescription className="text-xs text-slate-400">Increase product quantity counts when new restock shipment arrives.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleAddStockSubmit} className="space-y-4 pt-2">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Select Product</label>
                        <div className="relative">
                          <select
                            required
                            value={stockProductSelect}
                            onChange={(e) => setStockProductSelect(e.target.value)}
                            className="flex h-11 w-full rounded-xl border-none bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 outline-none appearance-none cursor-pointer"
                          >
                            <option value="">Select Item...</option>
                            {inventoryProducts.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} {p.itemCode ? `(${p.itemCode})` : ''} - (Current: {p.quantity || 0})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-455 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1">New Stock Qty</label>
                        <Input
                          type="number"
                          required
                          min="1"
                          placeholder="e.g. 50"
                          value={stockAddQty}
                          onChange={(e) => setStockAddQty(e.target.value)}
                          className="h-11 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/20"
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold h-11 rounded-xl border-none shadow-md text-xs"
                      >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Record Arrival'}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Horizontal Stock Cards Slider */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Stock Cards Slider</h4>
                <div className="flex overflow-x-auto gap-3.5 pb-2.5 snap-x snap-mandatory scroll-smooth scrollbar-none">
                  {inventoryProducts.length > 0 ? (
                    inventoryProducts.map((p) => {
                      const qty = p.quantity || 0;
                      const isLow = qty <= 5;
                      const isOut = qty === 0;
                      
                      return (
                        <div 
                          key={p.id} 
                          className={cn(
                            "snap-start shrink-0 w-40 bg-white p-4 rounded-[2rem] border transition-all flex flex-col justify-between h-36 shadow-3xs",
                            isOut 
                              ? "border-rose-100 hover:border-rose-250" 
                              : isLow 
                              ? "border-amber-100 hover:border-amber-250" 
                              : "border-slate-100 hover:border-emerald-700/20"
                          )}
                        >
                          <div className="space-y-1">
                            <span className={cn(
                              "text-[8px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider w-fit block",
                              isOut 
                                ? "bg-rose-50 text-rose-650" 
                                : isLow 
                                ? "bg-amber-50 text-amber-600" 
                                : "bg-emerald-50 text-emerald-800"
                            )}>
                              {p.category}
                            </span>
                            <h5 className="font-black text-xs text-slate-800 truncate mt-1" title={p.name}>{p.name}</h5>
                            <span className="text-[8px] text-slate-400 font-bold block">{p.itemCode ? `Code: ${p.itemCode}` : 'No Code'}</span>
                          </div>

                          <div>
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Stock Available</span>
                            <div className="flex items-baseline gap-1 mt-0.5">
                              <span className={cn(
                                "text-lg font-black tracking-tight",
                                isOut ? "text-rose-650" : isLow ? "text-amber-500" : "text-slate-850"
                              )}>
                                {qty}
                              </span>
                              <span className="text-[9px] font-black text-slate-450 uppercase">{p.unit || 'pcs'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="w-full bg-white p-5 rounded-[2rem] border border-slate-100 text-center">
                      <p className="text-[10px] font-bold text-slate-400">No inventory products found.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Product Quantities List (Kiska Kitna Item Hai) */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Current Stock Levels</h4>
                <div className="bg-white rounded-[2rem] border border-slate-100 shadow-3xs p-4 space-y-3 max-h-[350px] overflow-y-auto">
                  {inventoryProducts.length > 0 ? (
                    inventoryProducts.map((p) => {
                      const qty = p.quantity || 0;
                      const isLow = qty <= 5;
                      const isOut = qty === 0;
                      return (
                        <div key={p.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-none">
                          <div className="min-w-0 flex-1">
                            <h5 className="font-extrabold text-xs text-slate-805 truncate">{p.name}</h5>
                            <span className="text-[9px] text-slate-400 font-semibold block mt-0.5">
                              {p.itemCode ? `Code: ${p.itemCode} • ` : ''}Category: {p.category}
                            </span>
                          </div>
                          <span className={cn(
                            "text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border shrink-0",
                            isOut 
                              ? "bg-rose-50 text-rose-650 border-rose-100/50" 
                              : isLow 
                              ? "bg-amber-50 text-amber-600 border-amber-100/50" 
                              : "bg-emerald-50 text-emerald-800 border-emerald-100/50"
                          )}>
                            {qty} {p.unit || 'pcs'}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-[10px] font-bold text-slate-400 text-center py-6">No inventory items found.</p>
                  )}
                </div>
              </div>

              {/* Best Selling Items Infographic */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Best Selling Items (Infographics)</h4>
                <div className="bg-white rounded-[2rem] border border-slate-100 shadow-3xs p-5 space-y-4">
                  {topSellingProductsChart.length > 0 ? (
                    topSellingProductsChart.map(item => (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-slate-800">{item.name}</span>
                          <span className="font-black text-emerald-800">{item.qty} units sold</span>
                        </div>
                        <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                          <div 
                            style={{ width: `${item.percentage}%` }}
                            className="h-full bg-gradient-to-r from-emerald-600 to-emerald-800 rounded-full transition-all duration-500"
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] font-bold text-slate-400 text-center py-4">
                      No sales recorded to compile infographics.
                    </p>
                  )}
                </div>
              </div>

              {/* Stock logs arrival history list */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Stock Arrival History</h4>
                <div className="bg-white rounded-[2rem] border border-slate-100 shadow-3xs overflow-hidden">
                  <div className="p-3.5 bg-slate-50/75 border-b border-slate-100/60 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-800" />
                    <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider">Incoming stock logs</span>
                  </div>

                  <div className="divide-y divide-slate-50 max-h-[300px] overflow-y-auto p-4 space-y-4">
                    {groupedStockLogs.length > 0 ? (
                      groupedStockLogs.map(group => (
                        <div key={group.date} className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            <span className="text-[10px] font-black text-slate-550 uppercase tracking-wider">{group.date}</span>
                          </div>
                          
                          <div className="pl-3.5 border-l border-slate-100 space-y-2.5">
                            {group.logs.map(log => (
                              <div key={log.id} className="text-xs font-semibold text-slate-700 flex justify-between items-start gap-3">
                                <p className="leading-relaxed">
                                  <span className="font-extrabold text-slate-800">"{log.productName}"</span> stock me <strong className="font-black text-emerald-800">+{log.qtyAdded} {log.unit}</strong> add hue.
                                </p>
                                <span className="text-[9px] text-slate-400 font-bold shrink-0">{log.timeStr}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-[10px] font-bold text-slate-405 text-center py-6">No restock logs found yet.</p>
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2.3: CUSTOMERS DIRECTORY */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-black tracking-widest text-emerald-800 uppercase bg-emerald-50 px-3 py-1 rounded-full w-fit">
                  Database
                </span>
                <h2 className="text-xl font-black text-slate-900 tracking-tight mt-1.5">Customer Database</h2>
              </div>

              {/* Directory list */}
              <div className="space-y-2.5">
                {customerList.length > 0 ? (
                  customerList.map(cust => (
                    <div 
                      key={cust.name} 
                      onClick={() => setSelectedCustomerForHistory({ name: cust.name, phone: cust.phone })}
                      className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-3xs flex items-center justify-between gap-3 hover:border-emerald-700/20 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-xs text-slate-800 truncate">{cust.name}</h4>
                          <p className="text-[9px] text-slate-450 font-semibold block mt-0.5">Phone: {cust.phone}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <div className="text-right">
                          <p className="text-xs font-black text-emerald-800">₹{cust.spend.toLocaleString('en-IN')}</p>
                          <span className="text-[9px] text-slate-400 font-bold block mt-0.5">{cust.visits} purchases</span>
                        </div>
                        {cust.phone !== 'N/A' && (
                          <Button
                            onClick={() => {
                              setSelectedCustomerForWhatsApp({ name: cust.name, phone: cust.phone });
                              setIsTemplateModalOpen(true);
                            }}
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 shrink-0"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 bg-white rounded-[2rem] p-6 border border-slate-100 shadow-3xs">
                    <Users className="mx-auto h-9 w-9 text-slate-300 stroke-[1.5px] mb-2" />
                    <p className="text-xs font-semibold text-slate-405">No store customers recorded yet.</p>
                  </div>
                )}
              </div>

              {/* Customer Transaction Drilldown Dialog */}
              <Dialog open={!!selectedCustomerForHistory} onOpenChange={(open) => !open && setSelectedCustomerForHistory(null)}>
                <DialogContent className="max-w-md w-[92%] h-[75vh] rounded-[2.5rem] p-0 overflow-hidden flex flex-col border-none">
                  <DialogHeader className="p-5 border-b shrink-0 pr-12">
                    <DialogTitle className="text-lg font-black text-slate-800">{selectedCustomerForHistory?.name}</DialogTitle>
                    <DialogDescription className="text-xs text-slate-450 mt-1">
                      Customer Profile & Purchase Timeline records. {selectedCustomerForHistory?.phone && `Phone: ${selectedCustomerForHistory.phone}`}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="flex-1 overflow-y-auto p-5 bg-slate-50/50 space-y-3">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block pl-1">Timeline logs</span>
                    
                    {selectedCustomerForHistory && customerList.find(c => c.name.toLowerCase() === selectedCustomerForHistory.name.toLowerCase())?.txs.map(tx => {
                      const formattedDate = tx.date ? new Date(tx.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '';
                      return (
                        <div key={tx.id} className="bg-white p-3 rounded-xl border border-slate-100 shadow-3xs flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <span className="text-[9px] text-slate-450 font-bold block">{formattedDate}</span>
                            <p className="text-xs font-semibold text-slate-700 mt-1 leading-relaxed">{tx.remarks || 'No sale details'}</p>
                          </div>
                          <span className="font-extrabold text-xs text-emerald-800 shrink-0">₹{tx.amount.toLocaleString('en-IN')}</span>
                        </div>
                      );
                    })}
                  </div>
                </DialogContent>
              </Dialog>

              {/* WhatsApp Message Templates Dialog */}
              <Dialog open={isTemplateModalOpen} onOpenChange={(open) => !open && setIsTemplateModalOpen(false)}>
                <DialogContent className="max-w-md w-[92%] h-[80vh] rounded-[2.5rem] p-0 overflow-hidden flex flex-col border-none">
                  <DialogHeader className="p-5 border-b shrink-0 pr-12">
                    <DialogTitle className="text-lg font-black text-slate-800">WhatsApp Marketing Counter</DialogTitle>
                    <DialogDescription className="text-xs text-slate-400 mt-1">
                      Choose or create a message template to send to <strong className="text-slate-700">{selectedCustomerForWhatsApp?.name}</strong>.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="flex-1 overflow-y-auto p-5 bg-slate-50/50 space-y-4">
                    {/* Add new template container */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-3xs space-y-3">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Create New Template</span>
                      <textarea
                        rows={3}
                        value={newTemplateText}
                        onChange={(e) => setNewTemplateText(e.target.value)}
                        placeholder="Write message... Use {name} for automatic customer name replacement."
                        className="w-full text-xs font-semibold p-3 bg-slate-50 rounded-xl outline-none focus:ring-1 focus:ring-emerald-800/25 border-none resize-none text-slate-800"
                      />
                      <Button
                        onClick={handleAddTemplate}
                        disabled={!newTemplateText.trim()}
                        className="w-full bg-emerald-800 hover:bg-emerald-950 active:scale-95 transition-all text-white font-extrabold h-9 rounded-xl border-none shadow-sm text-xs"
                      >
                        Add Template
                      </Button>
                    </div>

                    {/* Templates list */}
                    <div className="space-y-3">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block pl-1">Select Active Template</span>
                      
                      {whatsappTemplates.length > 0 ? (
                        whatsappTemplates.map((item) => {
                          const previewText = item.text.replace(/{name}/g, selectedCustomerForWhatsApp?.name || 'Customer');
                          return (
                            <div key={item.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-3xs space-y-3 flex flex-col justify-between">
                              <p className="text-xs font-semibold text-slate-700 leading-relaxed italic">
                                "{previewText}"
                              </p>
                              
                              <div className="flex items-center justify-between border-t border-slate-50 pt-2.5">
                                <Button
                                  onClick={() => handleRemoveTemplate(item.id)}
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-xl text-slate-350 hover:text-red-650 hover:bg-red-50/50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                                
                                <Button
                                  onClick={() => handleSendWhatsApp(item.text)}
                                  className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold h-8 px-4 rounded-xl text-[10px] border-none shadow-sm flex items-center gap-1"
                                >
                                  Send on WhatsApp
                                </Button>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[10px] font-bold text-slate-400 text-center py-6">No templates available. Create one above!</p>
                      )}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

            </div>
          )}

          {/* TAB 2.4: OPERATIONS LEDGER (ACCOUNT DETAILS) */}
          {activeTab === 'accounts' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-emerald-800 uppercase bg-emerald-50 px-2 py-0.5 rounded-md w-fit">
                    Ledger & Bookkeeping
                  </span>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight mt-1.5">Account Ledger</h2>
                </div>

                <Dialog open={isAddExpenseOpen} onOpenChange={setIsAddExpenseOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all text-white font-extrabold h-10 px-4 rounded-xl shadow-md flex items-center gap-1 text-xs border-none">
                      <MinusCircle className="w-4 h-4" /> Add Expense
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md w-[92%] rounded-[2.5rem] border-none p-6">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-black text-slate-805">Record Shop Expense</DialogTitle>
                      <DialogDescription className="text-xs text-slate-400">Add shop operational expenses like rent, bills, or pantry supplies.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateExpense} className="space-y-4 pt-2">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Expense Title</label>
                          <Input 
                            type="text" 
                            required 
                            placeholder="e.g. Electric Bill" 
                            value={expenseTitle} 
                            onChange={(e) => setExpenseTitle(e.target.value)} 
                            className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-rose-500/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Amount (₹)</label>
                          <Input 
                            type="number" 
                            required 
                            min="1"
                            placeholder="e.g. 1500" 
                            value={expenseAmount} 
                            onChange={(e) => setExpenseAmount(e.target.value)} 
                            className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-rose-500/20"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Remarks</label>
                        <Input 
                          type="text" 
                          placeholder="Optional notes..." 
                          value={expenseRemarks} 
                          onChange={(e) => setExpenseRemarks(e.target.value)} 
                          className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-rose-500/20"
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all text-white font-extrabold h-11 rounded-xl border-none shadow-md text-xs"
                      >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Record Expense'}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Accounting KPIs Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-24">
                  <span className="text-[8px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Total Revenue
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-850 tracking-tight">₹{accountingStats.totalRevenue.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Gross store sales</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-24">
                  <span className="text-[8px] font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Store Expenses
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-855 tracking-tight">₹{accountingStats.totalExpenses.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Bills, rent & salaries</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-24">
                  <span className="text-[8px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                    Cost of Goods (COGS)
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">₹{accountingStats.totalCOGS.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Purchasing stock cost</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-3xs flex flex-col justify-between h-24">
                  <span className={cn(
                    "text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider w-fit",
                    accountingStats.netProfit >= 0 ? "text-emerald-800 bg-emerald-50" : "text-rose-700 bg-rose-50"
                  )}>
                    Net Profit
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-slate-850 tracking-tight">₹{accountingStats.netProfit.toLocaleString('en-IN')}</h3>
                    <p className="text-[9px] font-bold text-slate-450 uppercase mt-0.5">Revenue - COGS - Expenses</p>
                  </div>
                </div>
              </div>

              {/* Transactions log list */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-450 tracking-widest pl-1">All Transaction Logs</h4>
                <div className="space-y-2.5">
                  {transactions.length > 0 ? (
                    transactions.map((tx) => {
                      const isSell = tx.type === 'sell';
                      const isExpense = tx.type === 'expense';
                      const isPurchase = tx.type === 'purchase';
                      const formattedDate = tx.date ? new Date(tx.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      }) : '';

                      let styleBorder = 'border-slate-100 hover:border-slate-200';
                      let badgeColor = 'bg-slate-50 text-slate-700 border-slate-100/50';
                      let amountSign = '';
                      let amountColor = 'text-slate-800';

                      if (isSell) {
                        styleBorder = 'border-emerald-50/50 hover:border-emerald-100';
                        badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-100/50';
                        amountSign = '+';
                        amountColor = 'text-emerald-800';
                      } else if (isExpense) {
                        styleBorder = 'border-rose-50/50 hover:border-rose-100';
                        badgeColor = 'bg-rose-50 text-rose-605 border-rose-100/50';
                        amountSign = '-';
                        amountColor = 'text-rose-600';
                      } else if (isPurchase) {
                        styleBorder = 'border-amber-50/50 hover:border-amber-100';
                        badgeColor = 'bg-amber-50 text-amber-700 border-amber-100/50';
                        amountSign = '-';
                        amountColor = 'text-amber-700';
                      }

                      return (
                        <div 
                          key={tx.id}
                          className={cn("bg-white p-3.5 rounded-2xl border shadow-3xs flex items-center justify-between gap-4 transition-all", styleBorder)}
                        >
                          <div className="min-w-0 flex-1 flex items-center gap-3">
                            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border", badgeColor)}>
                              {isSell ? (
                                <TrendingUp className="w-4 h-4 stroke-[2.5px]" />
                              ) : (
                                <TrendingUp className="w-4 h-4 stroke-[2.5px] rotate-180" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-extrabold text-xs text-slate-805 truncate leading-snug">
                                {tx.customerName}
                              </h4>
                              {tx.remarks && (
                                <p className="text-[9px] text-slate-400 font-semibold truncate mt-0.5">
                                  {tx.remarks}
                                </p>
                              )}
                              <span className="text-[8px] text-slate-400 font-black tracking-wider tracking-widest uppercase block mt-1">
                                {formattedDate} {tx.tags && tx.tags.map(t => `• ${t}`).join(' ')}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className={cn("text-xs font-black tracking-tight", amountColor)}>
                              {amountSign}₹{tx.amount.toLocaleString('en-IN')}
                            </span>
                            <Button
                              onClick={() => startEditingTransaction(tx)}
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-xl text-slate-400 hover:text-emerald-800 hover:bg-slate-50"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 bg-white rounded-[2rem] p-6 border border-slate-100 shadow-3xs">
                      <FileText className="mx-auto h-9 w-9 text-slate-300 stroke-[1.5px] mb-2" />
                      <p className="text-xs font-semibold text-slate-450">No transaction logs recorded yet.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Floating Glassmorphic Operations Bottom Navigation Bar */}
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[95%] max-w-md bg-white/80 backdrop-blur-xl border border-white/20 shadow-[0_20px_45px_rgba(0,0,0,0.12)] rounded-[2rem] px-4 py-2.5 flex justify-around items-center z-50 transition-all duration-300">
            
            <button 
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={cn("flex flex-col items-center gap-1 transition-all active:scale-90", activeTab === 'home' ? 'text-emerald-800 scale-105 font-black' : 'text-slate-400 hover:text-slate-650')}
            >
              <Home className="w-5 h-5 stroke-[2.5px]" />
              <span className="text-[9px] font-extrabold uppercase tracking-wider select-none">Home</span>
            </button>
            
            <button 
              onClick={() => {
                setActiveTab('inventory');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={cn("flex flex-col items-center gap-1 transition-all active:scale-90", activeTab === 'inventory' ? 'text-emerald-800 scale-105 font-black' : 'text-slate-400 hover:text-slate-650')}
            >
              <ShoppingBag className="w-5 h-5 stroke-[2.5px]" />
              <span className="text-[9px] font-extrabold uppercase tracking-wider select-none">Inventory</span>
            </button>
            
            <button 
              onClick={() => {
                setActiveTab('customers');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={cn("flex flex-col items-center gap-1 transition-all active:scale-90", activeTab === 'customers' ? 'text-emerald-800 scale-105 font-black' : 'text-slate-400 hover:text-slate-650')}
            >
              <Users className="w-5 h-5 stroke-[2.5px]" />
              <span className="text-[9px] font-extrabold uppercase tracking-wider select-none">Customers</span>
            </button>

            <button 
              onClick={() => {
                setActiveTab('accounts');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={cn("flex flex-col items-center gap-1 transition-all active:scale-90", activeTab === 'accounts' ? 'text-emerald-800 scale-105 font-black' : 'text-slate-400 hover:text-slate-650')}
            >
              <FileText className="w-5 h-5 stroke-[2.5px]" />
              <span className="text-[9px] font-extrabold uppercase tracking-wider select-none">Account</span>
            </button>
            
          </div>

        </main>
      )}

      {/* Edit Transaction Dialog */}
      <Dialog open={!!editingTransaction} onOpenChange={(open) => !open && setEditingTransaction(null)}>
        <DialogContent className="max-w-md w-[92%] rounded-[2.5rem] border-none p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-800">Edit Transaction Details</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Update customer/title, amount, remarks, or payment mode.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateTransaction} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Customer / Title</label>
                <Input 
                  type="text" 
                  required 
                  placeholder="Name or Title" 
                  value={editTxCustomer} 
                  onChange={(e) => setEditTxCustomer(e.target.value)} 
                  className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Amount (₹)</label>
                <Input 
                  type="number" 
                  required 
                  min="0"
                  placeholder="Amount" 
                  value={editTxAmount} 
                  onChange={(e) => setEditTxAmount(e.target.value)} 
                  className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Remarks</label>
              <Input 
                type="text" 
                placeholder="Remarks" 
                value={editTxRemarks} 
                onChange={(e) => setEditTxRemarks(e.target.value)} 
                className="h-10 rounded-xl bg-slate-50 border-none font-semibold text-xs focus-visible:ring-emerald-800/25"
              />
            </div>

            {editingTransaction?.type === 'sell' && (
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase pl-1">Payment Mode</label>
                <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl h-10">
                  <button
                    type="button"
                    onClick={() => setEditTxMode('online')}
                    className={cn("py-1 text-[10px] font-black rounded-lg transition-all", editTxMode === 'online' ? 'bg-white text-emerald-800 shadow-3xs' : 'text-slate-450 hover:text-slate-700')}
                  >
                    UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTxMode('cash')}
                    className={cn("py-1 text-[10px] font-black rounded-lg transition-all", editTxMode === 'cash' ? 'bg-white text-emerald-800 shadow-3xs' : 'text-slate-450 hover:text-slate-700')}
                  >
                    Cash
                  </button>
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-emerald-800 hover:bg-emerald-900 active:scale-95 transition-all text-white font-extrabold h-11 rounded-xl border-none shadow-md text-xs"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
