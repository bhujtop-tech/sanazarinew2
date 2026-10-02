'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Search, Loader2, IndianRupee, Users, MapPin, Calendar, ScrollText, Menu } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import AdminSidebar from '@/components/admin/admin-sidebar';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';

interface Calculation {
  category: string;
  expression: string;
  result: number;
}

interface Quotation {
  id: string;
  packageName: string;
  customerName: string;
  customerMobile: string;
  destination: string;
  numPassengers: number;
  travelDate: string;
  notes: string;
  totalAmount: number;
  perPersonAmount: number;
  calculations: Calculation[];
  source: string;
}

export default function TourQuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [filtered, setFiltered] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);

  // Derive unique locations
  const uniqueLocations = Array.from(new Set(quotations.map(q => q.destination))).filter(Boolean);

  useEffect(() => {
    setLoading(true);
    const qRef = collection(db, 'quotations');
    
    const unsubscribe = onSnapshot(qRef, (snapshot) => {
      const data: Quotation[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() } as Quotation);
      });
      // Sort to show latest by reversing (simple approach)
      data.reverse();
      setQuotations(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching live quotations:", error);
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  useEffect(() => {
    let result = quotations;
    
    // Filter by location
    if (selectedLocation) {
      result = result.filter(q => q.destination === selectedLocation);
    }
    
    // Filter by search query
    if (searchQuery.trim() !== '') {
      const lower = searchQuery.toLowerCase();
      result = result.filter(q => 
        (q.customerName && q.customerName.toLowerCase().includes(lower)) ||
        (q.customerMobile && q.customerMobile.toLowerCase().includes(lower)) ||
        (q.packageName && q.packageName.toLowerCase().includes(lower))
      );
    }
    
    setFiltered(result);
  }, [searchQuery, selectedLocation, quotations]);

  return (
    <div className="p-4 sm:p-6 space-y-6 pb-24 max-w-7xl mx-auto">
      {/* Modern Header Section */}
      <div className="flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden rounded-xl border-slate-200 bg-white shadow-sm shrink-0">
                  <Menu className="h-5 w-5 text-slate-700" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-72 border-none">
                <AdminSidebar isCollapsed={false} onToggle={() => {}} />
              </SheetContent>
            </Sheet>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-primary leading-none mb-1">Tour Quotations</h1>
              <p className="text-[11px] sm:text-sm text-muted-foreground font-medium">Manage and view synced quotations from the App.</p>
            </div>
          </div>
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search Name, Mobile, or Package..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white shadow-sm border-slate-200 h-11 rounded-xl focus-visible:ring-primary/20"
            />
          </div>
        </div>

        {/* Dynamic Location Tags */}
        {uniqueLocations.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">Locations:</span>
            <Badge 
              variant={selectedLocation === null ? "default" : "secondary"} 
              className={`cursor-pointer rounded-lg px-3 py-1 font-bold transition-all ${selectedLocation === null ? 'shadow-md shadow-primary/20' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              onClick={() => setSelectedLocation(null)}
            >
              All
            </Badge>
            {uniqueLocations.map(loc => (
              <Badge 
                key={loc}
                variant={selectedLocation === loc ? "default" : "secondary"}
                className={`cursor-pointer rounded-lg px-3 py-1 font-bold transition-all ${selectedLocation === loc ? 'shadow-md shadow-primary/20' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-primary/30 hover:text-primary'}`}
                onClick={() => setSelectedLocation(selectedLocation === loc ? null : loc)}
              >
                {loc}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-2xl border-none shadow-xl shadow-slate-200/50 backdrop-blur-xl">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground font-medium">Syncing from Firebase...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-2xl border-none shadow-xl shadow-slate-200/50 backdrop-blur-xl">
          <p className="text-muted-foreground font-medium text-lg">No quotations found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {filtered.map((quote) => (
            <Card 
              key={quote.id} 
              className="rounded-xl border border-slate-100 shadow-sm bg-white overflow-hidden cursor-pointer group hover:border-primary/30 hover:shadow-md transition-all duration-300"
              onClick={() => setSelectedQuote(quote)}
            >
              <div className="p-3.5">
                {/* Header: Package Name & Pax */}
                <div className="flex justify-between items-start gap-2 mb-1">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-primary transition-colors line-clamp-1">{quote.packageName}</h3>
                  <Badge variant="secondary" className="bg-primary/10 text-primary text-[10px] h-5 px-1.5 shrink-0 border-none font-black uppercase tracking-wider">
                    {quote.numPassengers} Pax
                  </Badge>
                </div>
                
                {/* Location & Date */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground font-medium mb-3">
                  <div className="flex items-center">
                    <MapPin className="h-3 w-3 mr-1 shrink-0 text-slate-400" />
                    <span className="truncate">{quote.destination}</span>
                  </div>
                  <div className="flex items-center shrink-0 ml-2">
                    <Calendar className="h-3 w-3 mr-1 text-slate-400" />
                    <span>{quote.travelDate}</span>
                  </div>
                </div>

                {/* Client Box */}
                <div className="flex items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100/60 mb-3">
                  <div className="h-7 w-7 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0 mr-2.5 shadow-sm">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[13px] text-slate-900 truncate leading-tight">{quote.customerName}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{quote.customerMobile}</div>
                  </div>
                </div>

                {/* Pricing Footer */}
                <div className="flex justify-between items-end pt-1">
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Total Cost</div>
                    <div className="font-black text-[15px] sm:text-base text-primary leading-none">{formatCurrency(quote.totalAmount)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Per Person</div>
                    <div className="font-bold text-xs text-slate-700 leading-none">{formatCurrency(quote.perPersonAmount)}</div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedQuote} onOpenChange={(open) => !open && setSelectedQuote(null)}>
        <DialogContent className="sm:max-w-[500px] p-0 rounded-[2rem] overflow-hidden border-none shadow-2xl bg-white">
          {selectedQuote && (
            <>
              <div className="bg-primary/5 px-6 py-6 border-b border-slate-100">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black text-slate-900 flex items-start justify-between gap-4">
                    <span>{selectedQuote.packageName}</span>
                    <Badge variant="outline" className="shrink-0 bg-white shadow-sm border-slate-200">
                      {selectedQuote.numPassengers} Pax
                    </Badge>
                  </DialogTitle>
                  <DialogDescription className="text-sm font-medium text-muted-foreground mt-2 flex items-center">
                    <MapPin className="h-4 w-4 mr-1" /> {selectedQuote.destination} • {selectedQuote.travelDate}
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="px-6 py-4 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                
                {/* Client Info */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center">
                    <Users className="h-3.5 w-3.5 mr-1.5" /> Client Details
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Name</div>
                      <div className="font-semibold text-slate-900">{selectedQuote.customerName}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Mobile</div>
                      <div className="font-semibold text-slate-900">{selectedQuote.customerMobile}</div>
                    </div>
                  </div>
                  {selectedQuote.notes && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <div className="text-xs text-muted-foreground mb-1 flex items-center">
                        <ScrollText className="h-3.5 w-3.5 mr-1" /> Notes
                      </div>
                      <div className="text-sm font-medium text-slate-700 italic">"{selectedQuote.notes}"</div>
                    </div>
                  )}
                </div>

                {/* Calculations Receipt */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center">
                    <IndianRupee className="h-3.5 w-3.5 mr-1.5" /> Itemized Breakdown
                  </h4>
                  <div className="space-y-3">
                    {selectedQuote.calculations?.map((calc, idx) => (
                      <div key={idx} className="flex items-center justify-between group">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center mr-3">
                            <IndianRupee className="h-4 w-4 text-slate-500" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900 capitalize">{calc.category}</div>
                            <div className="text-xs font-medium text-muted-foreground">{calc.expression}</div>
                          </div>
                        </div>
                        <div className="text-sm font-bold text-slate-700">
                          {formatCurrency(calc.result)}
                        </div>
                      </div>
                    ))}
                    
                    {/* Fallback if no calculations exist */}
                    {(!selectedQuote.calculations || selectedQuote.calculations.length === 0) && (
                      <div className="text-sm text-muted-foreground italic text-center py-2">
                        No itemized breakdown available.
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Footer Summary */}
              <div className="bg-slate-900 text-white p-6">
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">Total Cost</div>
                    <div className="text-3xl font-black tracking-tight">{formatCurrency(selectedQuote.totalAmount)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">Per Person</div>
                    <div className="text-lg font-bold text-emerald-400">{formatCurrency(selectedQuote.perPersonAmount)}</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <div className="lg:hidden">
        <CrmBottomNavigation />
      </div>
    </div>
  );
}
