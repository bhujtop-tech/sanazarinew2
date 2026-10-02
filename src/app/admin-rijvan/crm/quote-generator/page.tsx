
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
    getLocations, 
    getItemsByLocation, 
    Location, 
    Hotel, 
    Cab, 
    Meal 
} from '@/lib/firebase/pricing-v2';
import { calculateFinalPriceV2 } from '@/lib/pricing-engine-v2';
import { 
  Loader2, Plus, Minus, User, Phone, 
  MapPin, Palmtree, Mountain, Ship, 
  Car, BedDouble, Send, Sparkles,
  CheckCircle2, Info, CalendarClock,
  Utensils, Settings2, FolderPlus
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { 
    Dialog, 
    DialogContent, 
    DialogDescription, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger 
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { addCustomer } from '@/lib/firebase/crm';

const MONTHS = [
    { id: 1, name: 'January' }, { id: 2, name: 'February' }, { id: 3, name: 'March' }, { id: 4, name: 'April' },
    { id: 5, name: 'May' }, { id: 6, name: 'June' }, { id: 7, name: 'July' }, { id: 8, name: 'August' },
    { id: 9, name: 'September' }, { id: 10, name: 'October' }, { id: 11, name: 'November' }, { id: 12, name: 'December' }
];

export default function AdminQuoteGeneratorPage() {
  const { toast } = useToast();
  const [initLoading, setInitLoading] = React.useState(true);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [locations, setLocations] = React.useState<Location[]>([]);
  const [activeItems, setActiveItems] = React.useState<any>({ hotels: [], cabs: [], meals: [] });
  const [results, setResults] = React.useState<any>(null);
  const [waTemplate, setWaTemplate] = React.useState<string>(`*OFFICIAL QUOTATION*
--------------------------
👋 *Dear {{name}},*

Plan your perfect trip to *{{location}}* with Sanzari Tourism.

📅 *Month:* {{month}}
🌙 *Duration:* {{nights}} Nights / {{days}} Days
👥 *Group:* {{pax}} Person(s)
🏨 *Hotel:* {{hotel}}
🛌 *Extra Beds:* {{extraBeds}} Nos.
🍴 *Meal:* {{mealPlan}} Plan
🚕 *Car:* {{cabType}}

💰 *Approx. Cost:*
*₹{{perPerson}} Per Person*
(Total Package: ₹{{total}})
{{seasonStatus}}

--------------------------
*Sanzari Tourism - Since 1990*
_Travel with Trust._`);

  // QUICK FORM STATE
  const [input, setInput] = React.useState<any>({
    customerName: '',
    customerPhone: '+91',
    pax: 2,
    days: 4,
    nights: 3,
    locationId: '',
    month: new Date().getMonth() + 1,
    hotelCategory: 'Deluxe',
    hotelId: '',
    mealPlan: 'MAP',
    cabType: 'Sedan',
    cabId: '',
    extraBeds: 0,
    numRooms: 0, // 0 means automatic
    trainRate: 0,
    busRate: 0,
    marginPerPax: 2000,
    otwBfRate: 0, otwBfQty: 0,
    otwLnRate: 0, otwLnQty: 0,
    otwDnRate: 0, otwDnQty: 0,
  });

  const [roundedTotal, setRoundedTotal] = React.useState<number | null>(null);

  React.useEffect(() => {
    const saved = localStorage.getItem('wa_quote_template');
    if (saved) setWaTemplate(saved);
  }, []);

  const saveTemplate = () => {
    localStorage.setItem('wa_quote_template', waTemplate);
    toast({ title: "Template Saved", description: "WhatsApp structure updated successfully." });
    setIsSettingsOpen(false);
  };

  React.useEffect(() => {
    const fetchLocationsList = async () => {
      const locs = await getLocations();
      setLocations(locs);
      if (locs.length > 0) {
        handleUpdate('locationId', locs[0].id);
      }
      setInitLoading(false);
    };
    fetchLocationsList();
  }, []);

  // Fetch Items when location changes
  React.useEffect(() => {
    if (input.locationId) {
      const fetchContextItems = async () => {
        const [h, c, m] = await Promise.all([
            getItemsByLocation(input.locationId, 'hotels'),
            getItemsByLocation(input.locationId, 'cabs'),
            getItemsByLocation(input.locationId, 'meals')
        ]);
        setActiveItems({ hotels: h, cabs: c, meals: m });
        
        // Initial Calculation
        const loc = locations.find(l => l.id === input.locationId);
        const res = calculateFinalPriceV2(input, loc, h, c, m);
        setResults(res);
        setRoundedTotal(res.total);
      };
      fetchContextItems();
    }
  }, [input.locationId]);

  // Recalculate on input change
  React.useEffect(() => {
    if (input.locationId && activeItems.hotels.length > 0) {
        const loc = locations.find(l => l.id === input.locationId);
        const res = calculateFinalPriceV2(input, loc, activeItems.hotels, activeItems.cabs, activeItems.meals);
        setResults(res);
        setRoundedTotal(res.total);
    }
  }, [input.pax, input.nights, input.days, input.hotelCategory, input.hotelId, input.mealPlan, input.cabType, input.cabId, input.month, input.extraBeds, input.numRooms, input.trainRate, input.busRate, input.marginPerPax, input.otwBfRate, input.otwBfQty, input.otwLnRate, input.otwLnQty, input.otwDnRate, input.otwDnQty]);

  const handleUpdate = (field: string, val: any) => {
    setInput((prev: any) => ({ ...prev, [field]: val }));
  };

  const adjustValue = (field: string, delta: number) => {
    const newVal = Math.max(1, (input[field] || 0) + delta);
    handleUpdate(field, newVal);
    if (field === 'nights') handleUpdate('days', newVal + 1);
  };

  const handleWhatsAppShare = () => {
    if (!results) return;

    const locName = locations.find(l => l.id === input.locationId)?.name || 'Destination';
    const monthName = MONTHS.find(m => m.id === input.month)?.name || 'Travel Month';
    const hotelName = activeItems.hotels.find((h: any) => h.id === input.hotelId)?.name || `${input.hotelCategory} Tier`;
    const selectedCab = activeItems.cabs.find((c: any) => c.id === input.cabId);
    const cabName = selectedCab ? `${selectedCab.name} (${selectedCab.type})` : `${input.cabType} Vehicle`;

    const finalTotal = roundedTotal || results.total;
    const finalPerPerson = Math.ceil(finalTotal / input.pax);

    let message = waTemplate
      .split('{{name}}').join(input.customerName || 'Guest')
      .split('{{location}}').join(locName)
      .split('{{month}}').join(monthName)
      .split('{{nights}}').join(String(input.nights))
      .split('{{days}}').join(String(input.days))
      .split('{{pax}}').join(String(input.pax))
      .split('{{hotel}}').join(hotelName)
      .split('{{extraBeds}}').join(String(input.extraBeds))
      .split('{{mealPlan}}').join(input.mealPlan)
      .split('{{cabType}}').join(cabName)
      .split('{{perPerson}}').join(finalPerPerson.toLocaleString('en-IN'))
      .split('{{total}}').join(finalTotal.toLocaleString('en-IN'))
      .split('{{seasonStatus}}').join(results.isSeason ? '_*Season Rates Applied_' : '_*Off-Season Rates Applied_');
    
    const cleanPhone = (input.customerPhone || '').replace(/\D/g, '');
    const mobileNum = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;

    // AUTO-SAVE TO CRM
    const saveToCrm = async () => {
        try {
            await addCustomer({
                name: input.customerName || 'Guest',
                whatsappNumber: cleanPhone,
                location: locName,
                interestedTour: `${input.nights}N/${input.days}D Package`,
                interestLevel: 'Mid',
                travelMode: input.cabType === 'Tempo' ? 'Group' : 'Private',
                members: String(input.pax),
                status: 'New',
                followUpNeeded: true,
                source: 'ai_quotation',
                notes: `AI Quote Generated: ₹${finalTotal.toLocaleString('en-IN')}. Hotel: ${hotelName}, Cab: ${cabName}.`,
                travelDate: null
            });
            toast({
                title: "Inquiry Saved",
                description: "Customer data has been synced to CRM.",
            });
        } catch (error) {
            console.error("CRM Sync Error:", error);
        }
    };

    saveToCrm();

    const whatsappUrl = `https://wa.me/${mobileNum}?text=${encodeURIComponent(message.trim())}`;
    window.open(whatsappUrl, '_blank');
    setIsFormOpen(false);
  };

  if (initLoading) {
    return <div className="flex h-screen items-center justify-center bg-white"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
  }

  return (
    <div className="flex flex-col min-h-screen bg-white pb-24 lg:pb-12 w-full max-w-full overflow-x-hidden">
      <AdminHeader />
      
      <main className="flex-1 p-4 md:p-8 space-y-8 max-w-4xl mx-auto w-full overflow-hidden">
        
        {/* Main Hero Card */}
        <Card className="w-full rounded-[2.5rem] border-none shadow-2xl overflow-hidden bg-slate-900 p-5 md:p-16 text-center relative group">
             <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] bg-repeat"></div>
             <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 blur-[120px] -mr-32 -mt-32 rounded-full" />
             <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 blur-[100px] -ml-32 -mb-32 rounded-full" />
             
            <div className="relative z-10 space-y-4 md:space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10 mb-1">
                    <Sparkles className="h-3 w-3 text-primary" />
                    <span className="text-[9px] font-black text-white/80 uppercase tracking-[0.2em]">AI Protocol</span>
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-7xl font-black text-white tracking-tighter italic leading-none break-words">AutoQuote V2</h1>
                <p className="text-white/50 font-medium text-sm md:text-xl max-w-md mx-auto leading-relaxed px-2">High-fidelity quotation engine synced with real-time location infrastructure.</p>
                
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                        <Button className="h-14 md:h-20 rounded-[2.5rem] px-8 md:px-14 font-black text-lg md:text-2xl shadow-2xl bg-white text-black hover:bg-neutral-100 hover:scale-[1.02] transition-all group active:scale-95 border-none w-full sm:w-auto">
                            INITIATE QUOTE
                            <Send className="ml-2 h-5 w-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl w-[95%] p-0 rounded-[2.5rem] overflow-hidden border-none shadow-2xl bg-white flex flex-col h-[92vh] md:h-auto md:max-h-[95vh]">
                        
                        {/* HEADER */}
                        <div className="bg-slate-900 p-6 md:p-12 text-white text-center rounded-b-[2.5rem] md:rounded-b-[3.5rem] shrink-0 z-10 relative overflow-hidden">
                             <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] bg-repeat"></div>
                            <DialogHeader className="relative z-10">
                                <DialogTitle className="text-2xl sm:text-3xl md:text-6xl font-black tracking-tighter italic leading-none break-words">AutoQuote V2</DialogTitle>
                                <DialogDescription className="text-white/30 font-black uppercase text-[9px] md:text-[11px] tracking-[0.2em] md:tracking-[0.3em] mt-2">Intelligence Hub</DialogDescription>
                            </DialogHeader>
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4 text-white/20 hover:text-white hover:bg-white/10 rounded-full" onClick={() => setIsSettingsOpen(true)}>
                                <Settings2 className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* SCROLLABLE FORM */}
                        <div className="flex-1 overflow-y-auto px-6 md:px-10 py-8 lg:py-12 scrollbar-hide bg-neutral-50/50">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pb-32"> 
                                
                                <div className="space-y-8">
                                    {/* 1. GUEST */}
                                    <section className="space-y-4">
                                        <h3 className="text-[10px] font-black uppercase text-slate-400 px-1 tracking-widest flex items-center gap-2">
                                            <div className="h-1 w-1 rounded-full bg-primary" /> Guest Identification
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div className="relative">
                                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                                <Input placeholder="Guest Name" className="pl-11 h-13 rounded-2xl bg-white border-slate-100 font-bold shadow-sm" value={input.customerName} onChange={e => handleUpdate('customerName', e.target.value)} />
                                            </div>
                                            <div className="relative">
                                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                                                <Input placeholder="Mobile Number" className="pl-11 h-13 rounded-2xl bg-white border-slate-100 font-bold shadow-sm" value={input.customerPhone} onChange={e => handleUpdate('customerPhone', e.target.value)} />
                                            </div>
                                        </div>
                                    </section>

                                    {/* 2. LOCATION & MONTH */}
                                    <section className="space-y-4">
                                        <h3 className="text-[10px] font-black uppercase text-slate-400 px-1 tracking-widest flex items-center gap-2">
                                             <div className="h-1 w-1 rounded-full bg-primary" /> Destination & Timeline
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-black uppercase text-slate-400 px-2 tracking-tighter">Folder Segment</label>
                                                <Select value={input.locationId} onValueChange={v => handleUpdate('locationId', v)}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-white border-slate-100 font-bold shadow-sm"><SelectValue placeholder="Select Destination"  /></SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-none shadow-2xl p-1">
                                                        {locations.map(l => <SelectItem key={l.id} value={l.id} className="rounded-xl font-bold">{l.name}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-black uppercase text-primary/60 px-2 tracking-tighter">Target Month</label>
                                                <Select value={String(input.month)} onValueChange={v => handleUpdate('month', parseInt(v))}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-primary/5 border-primary/10 text-primary font-black shadow-sm"><SelectValue placeholder="Select Month"  /></SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-none shadow-2xl p-1">
                                                        {MONTHS.map(m => <SelectItem key={m.id} value={String(m.id)} className="rounded-xl font-bold">{m.name}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    </section>

                                    {/* 3. GROUP STATS */}
                                    <section className="space-y-4">
                                        <h3 className="text-[10px] font-black uppercase text-slate-400 px-1 tracking-widest flex items-center gap-2">
                                            <div className="h-1 w-1 rounded-full bg-primary" /> Configuration Matrix
                                        </h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-black uppercase text-slate-400 px-2 tracking-tighter">Pax Count</label>
                                                <div className="flex items-center justify-between p-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50" onClick={() => adjustValue('pax', -1)}><Minus className="w-4 h-4" /></Button>
                                                    <span className="text-xl font-black">{input.pax}</span>
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50" onClick={() => adjustValue('pax', 1)}><Plus className="w-4 h-4" /></Button>
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-black uppercase text-slate-400 px-2 tracking-tighter">Trip Nights</label>
                                                <div className="flex items-center justify-between p-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50" onClick={() => adjustValue('nights', -1)}><Minus className="w-4 h-4" /></Button>
                                                    <span className="text-xl font-black">{input.nights}</span>
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50" onClick={() => adjustValue('nights', 1)}><Plus className="w-4 h-4" /></Button>
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-black uppercase text-indigo-500/60 px-2 tracking-tighter">Rooms Required</label>
                                                <div className="flex items-center justify-between p-1.5 bg-indigo-50/30 rounded-2xl border border-indigo-100/50 shadow-sm">
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 text-indigo-400 rounded-xl hover:bg-white" onClick={() => { if(input.numRooms > 0) handleUpdate('numRooms', input.numRooms - 1); }}><Minus className="w-4 h-4" /></Button>
                                                    <span className="text-xl font-black text-indigo-900">{input.numRooms || Math.max(1, Math.floor(input.pax / 2))}</span>
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 text-indigo-400 rounded-xl hover:bg-white" onClick={() => handleUpdate('numRooms', (input.numRooms || Math.floor(input.pax / 2)) + 1)}><Plus className="w-4 h-4" /></Button>
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-black uppercase text-slate-400 px-2 tracking-tighter">Extra Beds</label>
                                                <div className="flex items-center justify-between p-1.5 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50" onClick={() => adjustValue('extraBeds', -1)}><Minus className="w-4 h-4" /></Button>
                                                    <span className="text-xl font-black">{input.extraBeds}</span>
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50" onClick={() => adjustValue('extraBeds', 1)}><Plus className="w-4 h-4" /></Button>
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* TRAVEL MEALS INTEGRATED */}
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="bg-neutral-50/50 p-2 rounded-2xl border border-neutral-100 flex flex-col justify-between">
                                            <div className="flex items-center justify-between px-1">
                                                <label className="text-[10px] font-black uppercase text-neutral-400">Meals Bf</label>
                                                <span className={cn("text-[8px] font-black px-1.5 rounded-full border", input.otwBfQty > 0 ? "bg-black text-white" : "text-neutral-400")}>x{input.otwBfQty || 1}</span>
                                            </div>
                                            <div className="flex items-center gap-1 mt-2">
                                                <div className="relative flex-1">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-[10px]">₹</span>
                                                    <Input type="number" className="h-9 rounded-xl bg-white border-slate-100 font-black text-xs pl-4 pr-1" value={input.otwBfRate} onChange={e => handleUpdate('otwBfRate', parseInt(e.target.value) || 0)} />
                                                </div>
                                                <Button variant="ghost" size="icon" className={cn("h-9 w-9 shrink-0 rounded-xl border transition-all", input.otwBfQty > 0 ? "bg-black text-white border-black" : "bg-white border-neutral-200")} onClick={() => handleUpdate('otwBfQty', (input.otwBfQty || 0) + 1)}>
                                                    <Plus className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="bg-neutral-50/50 p-2 rounded-2xl border border-neutral-100 flex flex-col justify-between">
                                            <div className="flex items-center justify-between px-1">
                                                <label className="text-[10px] font-black uppercase text-neutral-400">Meals Ln</label>
                                                <span className={cn("text-[8px] font-black px-1.5 rounded-full border", input.otwLnQty > 0 ? "bg-black text-white" : "text-neutral-400")}>x{input.otwLnQty || 1}</span>
                                            </div>
                                            <div className="flex items-center gap-1 mt-2">
                                                <div className="relative flex-1">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-[10px]">₹</span>
                                                    <Input type="number" className="h-9 rounded-xl bg-white border-slate-100 font-black text-xs pl-4 pr-1" value={input.otwLnRate} onChange={e => handleUpdate('otwLnRate', parseInt(e.target.value) || 0)} />
                                                </div>
                                                <Button variant="ghost" size="icon" className={cn("h-9 w-9 shrink-0 rounded-xl border transition-all", input.otwLnQty > 0 ? "bg-black text-white border-black" : "bg-white border-neutral-200")} onClick={() => handleUpdate('otwLnQty', (input.otwLnQty || 0) + 1)}>
                                                    <Plus className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="bg-neutral-50/50 p-2 rounded-2xl border border-neutral-100 flex flex-col justify-between">
                                            <div className="flex items-center justify-between px-1">
                                                <label className="text-[10px] font-black uppercase text-neutral-400">Meals Dn</label>
                                                <span className={cn("text-[8px] font-black px-1.5 rounded-full border", input.otwDnQty > 0 ? "bg-black text-white" : "text-neutral-400")}>x{input.otwDnQty || 1}</span>
                                            </div>
                                            <div className="flex items-center gap-1 mt-2">
                                                <div className="relative flex-1">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-neutral-400 font-bold text-[10px]">₹</span>
                                                    <Input type="number" className="h-9 rounded-xl bg-white border-slate-100 font-black text-xs pl-4 pr-1" value={input.otwDnRate} onChange={e => handleUpdate('otwDnRate', parseInt(e.target.value) || 0)} />
                                                </div>
                                                <Button variant="ghost" size="icon" className={cn("h-9 w-9 shrink-0 rounded-xl border transition-all", input.otwDnQty > 0 ? "bg-black text-white border-black" : "bg-white border-neutral-200")} onClick={() => handleUpdate('otwDnQty', (input.otwDnQty || 0) + 1)}>
                                                    <Plus className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-8">
                                    {/* 4. CHOICES */}
                                    <section className="space-y-3">
                                        <div className="flex items-center justify-between px-1">
                                            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Hotel Category</h3>
                                            {input.locationId && activeItems.hotels.length > 0 && (
                                                <div className="flex items-center gap-2 text-[10px] font-bold text-primary italic">
                                                    <Info className="h-3 w-3" /> Property Specific
                                                </div>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {['Budget', 'Deluxe', 'Premium'].map((cat) => (
                                                <button key={cat} onClick={() => handleUpdate('hotelCategory', cat)} className={cn("p-4 rounded-2xl border text-left flex items-center justify-between transition-all", input.hotelCategory === cat ? "border-slate-900 bg-slate-900 text-white shadow-xl" : "border-slate-100 bg-white hover:border-primary/40")}>
                                                    <div className="flex items-center gap-4">
                                                        <BedDouble className={cn("h-5 w-5", input.hotelCategory === cat ? "text-primary" : "text-slate-300")} />
                                                        <span className="font-bold text-sm tracking-tight">{cat} Class</span>
                                                    </div>
                                                    {input.hotelCategory === cat && <div className="h-2 w-2 bg-primary rounded-full" />}
                                                </button>
                                            ))}
                                        </div>

                                        {/* SPECIFIC HOTEL DROPDOWN */}
                                        {activeItems.hotels.filter((h: any) => h.category === input.hotelCategory).length > 0 && (
                                            <div className="mt-4 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <label className="text-[9px] font-black uppercase text-slate-400 px-1 italic tracking-widest">Property Assignment</label>
                                                <Select value={input.hotelId} onValueChange={v => handleUpdate('hotelId', v)}>
                                                    <SelectTrigger className="h-13 rounded-2xl bg-white border-dashed border-slate-200 font-bold shadow-sm">
                                                        <SelectValue placeholder={`Select ${input.hotelCategory} Hotel`}  />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-none shadow-2xl p-1">
                                                        {activeItems.hotels.filter((h: any) => h.category === input.hotelCategory).map((h: any) => (
                                                            <SelectItem key={h.id} value={h.id} className="rounded-xl font-bold">{h.name} ({h.star}★)</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}
                                    </section>

                                    <section className="space-y-3">
                                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">Transport Matrix</h3>
                                        <div className="grid grid-cols-1 gap-2">
                                            {['Sedan', 'SUV', 'Tempo'].map((cab) => (
                                                <button key={cab} onClick={() => handleUpdate('cabType', cab)} className={cn("p-4 rounded-2xl border text-left flex items-center justify-between transition-all", input.cabType === cab ? "border-slate-900 bg-slate-900 text-white shadow-xl" : "border-slate-100 bg-white hover:border-primary/40")}>
                                                    <div className="flex items-center gap-4">
                                                        <Car className={cn("h-5 w-5", input.cabType === cab ? "text-primary" : "text-slate-300")} />
                                                        <span className="font-bold text-sm tracking-tight">{cab} Logistics</span>
                                                    </div>
                                                    {input.cabType === cab && <div className="h-2 w-2 bg-primary rounded-full" />}
                                                </button>
                                            ))}
                                        </div>

                                        {/* SPECIFIC CAB DROPDOWN */}
                                        {activeItems.cabs.filter((c: any) => c.type === input.cabType).length > 0 && (
                                            <div className="mt-4 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <label className="text-[9px] font-black uppercase text-slate-400 px-1 italic tracking-widest">Specific Vehicle</label>
                                                <Select value={input.cabId} onValueChange={v => handleUpdate('cabId', v)}>
                                                    <SelectTrigger className="h-13 rounded-2xl bg-white border-dashed border-slate-200 font-bold shadow-sm">
                                                        <SelectValue placeholder={`Select ${input.cabType} Cab`}  />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-none shadow-2xl p-1">
                                                        {activeItems.cabs.filter((c: any) => c.type === input.cabType).map((c: any) => (
                                                            <SelectItem key={c.id} value={c.id} className="rounded-xl font-bold">{c.name} (₹{c.ourPriceSeason}/day)</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}
                                    </section>

                                    <section className="space-y-3">
                                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-1">Meal Protocol</h3>
                                        <div className="grid grid-cols-3 gap-2">
                                            {['CP', 'MAP', 'AP'].map((m) => (
                                                <button key={m} onClick={() => handleUpdate('mealPlan', m)} className={cn("p-4 rounded-2xl border transition-all font-black text-xs tracking-tighter", input.mealPlan === m ? "bg-primary border-primary text-white shadow-lg shadow-primary/20" : "bg-white border-slate-100 text-slate-900")}>
                                                    {m} PLAN
                                                </button>
                                            ))}
                                        </div>
                                    </section>

                                    {/* TICKETS & MARGIN SECTION */}
                                    <section className="space-y-4 pt-4 border-t border-dashed border-slate-200">
                                        <h3 className="text-[10px] font-black uppercase text-indigo-500 px-1 italic tracking-widest">Financial Overrides</h3>
                                        <div className="p-5 rounded-[2rem] border border-indigo-100 bg-indigo-50/20 space-y-4 shadow-sm">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-black uppercase text-slate-400 px-2 tracking-tighter">Train Rate</label>
                                                    <Input type="number" className="h-10 rounded-xl bg-white border-slate-100 font-bold shadow-sm" value={input.trainRate} onChange={e => handleUpdate('trainRate', parseInt(e.target.value) || 0)} />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-black uppercase text-slate-400 px-2 tracking-tighter">Bus Rate</label>
                                                    <Input type="number" className="h-10 rounded-xl bg-white border-slate-100 font-bold shadow-sm" value={input.busRate} onChange={e => handleUpdate('busRate', parseInt(e.target.value) || 0)} />
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-[9px] font-black uppercase text-indigo-500/60 px-2 tracking-tighter">Yield Margin (Per Pax)</label>
                                                <Input type="number" className="h-12 rounded-xl bg-white border-indigo-100 font-black text-indigo-900 shadow-sm" value={input.marginPerPax} onChange={e => handleUpdate('marginPerPax', parseInt(e.target.value) || 0)} />
                                            </div>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        </div>

                         {/* RESULTS FOOTER */}
                         <div className="p-4 md:p-12 bg-white border-t border-slate-100 shrink-0 z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.03)] backdrop-blur-md bg-white/95">
                             {results && (
                                <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6 max-w-5xl mx-auto">
                                    <div className="flex items-center justify-between md:justify-start gap-4 md:gap-8 w-full md:w-auto">
                                        <div className="leading-tight shrink-0">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Estimate</p>
                                            <div className="flex items-baseline gap-1.5">
                                                <p className="text-2xl sm:text-3xl md:text-6xl font-black italic tracking-tighter text-slate-900">
                                                    ₹{(roundedTotal ? Math.ceil(roundedTotal / input.pax) : results.perPerson).toLocaleString('en-IN')}
                                                </p>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl bg-slate-100 hover:bg-primary hover:text-white transition-all shadow-sm" onClick={() => setRoundedTotal(Math.ceil((roundedTotal || results.total) / 1000) * 1000)}>
                                                    <Sparkles className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-1.5">
                                                <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse shadow-sm", results.isSeason ? "bg-orange-500" : "bg-emerald-500")} />
                                                <span className={cn("text-[9px] font-black uppercase tracking-widest", results.isSeason ? "text-orange-600" : "text-emerald-600")}>
                                                    {results.isSeason ? 'Peak' : 'Std'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right md:text-left leading-tight border-l border-slate-100 pl-4 md:pl-8">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total</p>
                                            <p className="text-lg md:text-3xl font-black text-slate-900 tracking-tight">₹{(roundedTotal || results.total).toLocaleString('en-IN')}</p>
                                        </div>
                                    </div>
                                    <Button className="h-14 md:h-20 rounded-2xl md:rounded-[2rem] w-full md:w-auto md:px-14 font-black text-sm md:text-2xl shadow-2xl bg-emerald-500 hover:bg-emerald-600 text-white transition-all hover:scale-[1.02] flex items-center justify-center gap-2 md:gap-4 border-none" onClick={handleWhatsAppShare}>
                                        <Send className="h-5 w-5 relative top-0.5" />
                                        GENERATE QUOTE
                                    </Button>
                                </div>
                             )}
                        </div>

                        {/* PRICE BREAKDOWN (DEEP DEBUG) */}
                        {results && results.breakdown && (
                            <div className="bg-slate-50 p-6 md:px-12 border-t border-slate-100">
                                <h3 className="text-[10px] font-black uppercase text-slate-400 mb-4 px-1 tracking-[0.2em]">Financial Transparency Matrix</h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                                    {[
                                        { label: 'Hotel', val: results.breakdown.hotel },
                                        { label: 'Beds', val: results.breakdown.extraBed },
                                        { label: 'Cab', val: results.breakdown.cab },
                                        { label: 'Food', val: results.breakdown.meal },
                                        { label: 'Train', val: results.breakdown.train },
                                        { label: 'Bus', val: results.breakdown.bus },
                                        { label: 'Margin', val: results.breakdown.margin },
                                    ].map((item) => (
                                        <div key={item.label} className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm">
                                            <p className="text-[8px] font-black uppercase text-slate-400 leading-none mb-1.5 tracking-tighter">{item.label}</p>
                                            <p className="font-black text-sm text-slate-900 leading-none tracking-tight">₹{item.val?.toLocaleString('en-IN')}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>

                {/* TEMPLATE SETTINGS DIALOG */}
                <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                    <DialogContent className="max-w-md rounded-[2.5rem] border-none p-8 shadow-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-3xl font-black tracking-tight italic">Message Protocol</DialogTitle>
                            <DialogDescription className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-widest">WhatsApp Template Engine</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-6">
                            <div className="bg-slate-50 p-4 rounded-2xl space-y-2 border border-slate-100">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Available Injectors</p>
                                <p className="text-[8px] font-bold text-slate-500 flex flex-wrap gap-2 italic">
                                    <span>{"{{name}}"}</span> <span>{"{{location}}"}</span> <span>{"{{month}}"}</span> <span>{"{{pax}}"}</span> <span>{"{{total}}"}</span> <span>{"{{hotel}}"}</span> <span>{"{{perPerson}}"}</span>
                                </p>
                            </div>
                            <Textarea 
                                className="min-h-[300px] rounded-2xl bg-white border-slate-100 font-bold text-sm leading-relaxed shadow-inner"
                                value={waTemplate}
                                onChange={e => setWaTemplate(e.target.value)}
                            />
                            <Button className="w-full h-14 rounded-2xl bg-slate-900 text-white font-black uppercase tracking-[0.2em] shadow-xl hover:bg-black transition-all" onClick={saveTemplate}>
                                DEPLOY TEMPLATE
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>

            </div>
        </Card>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full pb-10">
            <Card className="rounded-[2rem] p-8 border border-slate-100 shadow-sm bg-white flex items-start gap-6 transition-all hover:shadow-md">
                <div className="h-14 w-14 rounded-2xl bg-slate-900 flex items-center justify-center shrink-0 shadow-lg shadow-black/10">
                    <FolderPlus className="text-primary h-7 w-7" />
                </div>
                <div>
                    <h3 className="font-black text-xl tracking-tight text-slate-900">Infrastructure Link</h3>
                    <p className="text-slate-500 text-sm font-medium leading-relaxed mt-1">AutoQuote pulls data directly from your verified location folders for 100% accuracy.</p>
                </div>
            </Card>
            <Card className="rounded-[2rem] p-8 border border-slate-100 shadow-sm bg-white flex items-start gap-6 transition-all hover:shadow-md">
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 shadow-lg shadow-primary/5">
                    <CalendarClock className="text-primary h-7 w-7" />
                </div>
                <div>
                    <h3 className="font-black text-xl tracking-tight text-slate-900">Yield Intelligence</h3>
                    <p className="text-slate-500 text-sm font-medium leading-relaxed mt-1">Automatic seasonal variance switch based on target travel month selection.</p>
                </div>
            </Card>
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
