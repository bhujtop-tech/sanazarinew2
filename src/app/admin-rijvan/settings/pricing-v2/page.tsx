
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { 
  getLocations, 
  addLocation, 
  deleteLocation,
  getItemsByLocation,
  addItemByLocation,
  deleteItemByLocation,
  updateItemByLocation,
  updateLocation,
  getPriceHistory,
  deletePriceHistoryEntry,
  Location,
  Hotel,
  Cab,
  Meal
} from '@/lib/firebase/pricing-v2';
import { 
  Loader2, 
  Plus, 
  Trash2, 
  ChevronLeft, 
  Folder, 
  Car, 
  Building2, 
  Apple, 
  Phone, 
  Star, 
  Search,
  Settings2,
  LayoutGrid,
  List,
  CheckCircle2,
  Calendar,
  Pencil,
  ArrowRight,
  MapPin,
  Sparkles,
  History as HistoryIcon,
  Clock,
  X
} from 'lucide-react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogTrigger
} from '@/components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const MONTHS = [
    { id: 1, name: 'Jan' }, { id: 2, name: 'Feb' }, { id: 3, name: 'Mar' }, { id: 4, name: 'Apr' },
    { id: 5, name: 'May' }, { id: 6, name: 'Jun' }, { id: 7, name: 'Jul' }, { id: 8, name: 'Aug' },
    { id: 9, name: 'Sep' }, { id: 10, name: 'Oct' }, { id: 11, name: 'Nov' }, { id: 12, name: 'Dec' }
];

export default function AdminPricingExplorerPage() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [locations, setLocations] = React.useState<Location[]>([]);
  const [currentLocation, setCurrentLocation] = React.useState<Location | null>(null);
  const [currentCategory, setCurrentCategory] = React.useState<'hotels' | 'cabs' | 'meals' | null>(null);
  const [items, setItems] = React.useState<any[]>([]);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = React.useState(false);
  const [showExtraBedConfig, setShowExtraBedConfig] = React.useState(false);
  const [newItemName, setNewItemName] = React.useState('');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');
  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
  const [priceHistory, setPriceHistory] = React.useState<any[]>([]);
  const [histLoading, setHistLoading] = React.useState(false);

  // Form States
  const [hotelForm, setHotelForm] = React.useState<Partial<Hotel>>({
    name: '', star: '3*', category: 'Deluxe', ourPriceSeason: 0, ourPriceOffSeason: 0, contact: '',
    extraBedSeason: 0, extraBedOffSeason: 0, epSeason: 0, epOffSeason: 0, cpSeason: 0, cpOffSeason: 0, mapSeason: 0, mapOffSeason: 0
  });
  const [cabForm, setCabForm] = React.useState<Partial<Cab>>({
    name: '', type: 'Sedan', costPriceSeason: 0, costPriceOffSeason: 0, ourPriceSeason: 0, ourPriceOffSeason: 0, contact: ''
  });
  const [mealForm, setMealForm] = React.useState<Partial<Meal>>({
    name: 'CP', costPriceSeason: 0, costPriceOffSeason: 0, ourPriceSeason: 0, ourPriceOffSeason: 0
  });

  const fetchData = async () => {
    setLoading(true);
    const locs = await getLocations();
    setLocations(locs);
    if (currentLocation) {
        const found = locs.find(l => l.id === currentLocation.id);
        if (found) setCurrentLocation(found);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  React.useEffect(() => {
    if (currentLocation && currentCategory) {
      const fetchItems = async () => {
        setLoading(true);
        const fetched = await getItemsByLocation(currentLocation.id, currentCategory);
        setItems(fetched);
        setLoading(false);
      };
      fetchItems();
    }
  }, [currentLocation, currentCategory]);

  const handleCreateLocation = async () => {
    if (!newItemName) return;
    const id = await addLocation(newItemName);
    if (id) {
        toast({ title: "Success", description: "Location Folder Created." });
        setNewItemName('');
        fetchData();
    }
  };

  const resetForms = () => {
    setHotelForm({ 
        name: '', star: '3*', category: 'Deluxe', ourPriceSeason: 0, ourPriceOffSeason: 0, contact: '',
        extraBedSeason: 0, extraBedOffSeason: 0, epSeason: 0, epOffSeason: 0, cpSeason: 0, cpOffSeason: 0, mapSeason: 0, mapOffSeason: 0
    });
    setCabForm({ name: '', type: 'Sedan', costPriceSeason: 0, costPriceOffSeason: 0, ourPriceSeason: 0, ourPriceOffSeason: 0, contact: '' });
    setMealForm({ name: 'CP', costPriceSeason: 0, costPriceOffSeason: 0, ourPriceSeason: 0, ourPriceOffSeason: 0 });
    setShowExtraBedConfig(false);
  };

  const handleSaveItem = async () => {
    if (!currentLocation || !currentCategory) return;
    let data = {};
    if (currentCategory === 'hotels') data = hotelForm;
    else if (currentCategory === 'cabs') data = cabForm;
    else if (currentCategory === 'meals') data = mealForm;

    let success = false;
    if (editingItemId) {
        success = await updateItemByLocation(currentLocation.id, currentCategory, editingItemId, data).then(() => true).catch(() => false);
    } else {
        success = await addItemByLocation(currentLocation.id, currentCategory, data);
    }

    if (success) {
        toast({ title: "Success", description: editingItemId ? "Entry updated." : "Entry added." });
        setIsDialogOpen(false);
        setEditingItemId(null);
        resetForms();
        const updated = await getItemsByLocation(currentLocation.id, currentCategory);
        setItems(updated);
    }
  };

  const handleEditItem = (item: any) => {
      setEditingItemId(item.id);
      if (currentCategory === 'hotels') {
          setHotelForm(item);
          if (item.extraBedSeason || item.extraBedOffSeason) setShowExtraBedConfig(true);
      }
      else if (currentCategory === 'cabs') setCabForm(item);
      else if (currentCategory === 'meals') setMealForm(item);
      setIsDialogOpen(true);
  };

  const fetchHistory = async () => {
    if (!currentLocation || !currentCategory || !editingItemId) return;
    setHistLoading(true);
    setIsHistoryOpen(true);
    const history = await getPriceHistory(currentLocation.id, currentCategory, editingItemId);
    setPriceHistory(history);
    setHistLoading(false);
  };

  const handleDeleteHistLog = async (logId: string) => {
    if (!currentLocation || !currentCategory || !editingItemId) return;
    if (confirm("Delete this history record?")) {
        await deletePriceHistoryEntry(currentLocation.id, currentCategory, editingItemId, logId);
        setPriceHistory(prev => prev.filter(h => h.id !== logId));
        toast({ title: "Deleted", description: "History entry removed." });
    }
  };

  const deleteItem = async (itemId: string) => {
      if (!currentLocation || !currentCategory) return;
      if (confirm("Permanently delete this entry?")) {
        await deleteItemByLocation(currentLocation.id, currentCategory, itemId);
        const updated = await getItemsByLocation(currentLocation.id, currentCategory);
        setItems(updated);
      }
  }

  const toggleGlobalMonth = async (id: number) => {
      if (!currentLocation) return;
      const current = currentLocation.seasonMonths || [];
      const updated = current.includes(id) ? current.filter(m => m !== id) : [...current, id];
      
      const newLoc = {...currentLocation, seasonMonths: updated};
      setCurrentLocation(newLoc);
      await updateLocation(currentLocation.id, { seasonMonths: updated });
  }

  // --- RENDERING UI HELPERS ---

  const renderLocationCard = (loc: Location) => (
    <Card 
        key={loc.id} 
        className="group cursor-pointer border-none shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 rounded-[2.5rem] bg-white overflow-hidden" 
        onClick={() => setCurrentLocation(loc)}
    >
        <CardContent className="p-8 flex flex-col gap-6">
            <div className="h-16 w-16 bg-neutral-900 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-xl shadow-black/10">
                <Folder className="h-8 w-8 text-white" />
            </div>
            <div className="space-y-1">
                <h3 className="font-extrabold text-2xl tracking-tight text-neutral-900">{loc.name}</h3>
                <p className="text-[11px] text-neutral-400 uppercase font-black tracking-widest flex items-center gap-2"><MapPin className="h-3 w-3" /> Location Master</p>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-neutral-50">
                <span className="text-xs font-bold text-neutral-500">Configure Folder</span>
                <div className="h-10 w-10 rounded-full bg-neutral-50 flex items-center justify-center group-hover:bg-neutral-900 group-hover:text-white transition-colors duration-500">
                    <ArrowRight className="h-5 w-5" />
                </div>
            </div>
        </CardContent>
    </Card>
  );

  const renderItemRow = (item: any) => (
      <div key={item.id} className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-white hover:bg-neutral-50 border-b border-neutral-100 transition-all group">
          <div className="flex items-center gap-5">
              <div className="h-12 w-12 bg-neutral-900 rounded-2xl flex items-center justify-center text-white font-black text-xs shadow-lg">{item.star || '•'}</div>
              <div>
                  <h4 className="font-black text-lg text-neutral-900">{item.name}</h4>
                  <div className="flex gap-2 mt-1">
                    <Badge className="bg-neutral-100 text-neutral-600 border-none font-bold text-[10px] uppercase">{item.category || item.type || 'Standard'}</Badge>
                    <span className="text-xs text-neutral-400 flex items-center gap-1 font-medium"><Phone className="h-3 w-3" /> {item.contact || 'No Contact'}</span>
                  </div>
              </div>
          </div>
          <div className="flex flex-wrap items-center gap-8 mt-6 md:mt-0">
                <div className="text-right">
                    <p className="text-[9px] uppercase font-black text-neutral-400 tracking-widest">Off-Season</p>
                    <p className="text-lg font-black text-neutral-900">₹{item.ourPriceOffSeason || item.epOffSeason || 0}</p>
                </div>
                <div className="text-right bg-neutral-900 text-white px-5 py-2 rounded-2xl shadow-xl shadow-black/10">
                    <p className="text-[9px] uppercase font-black text-neutral-400 tracking-widest">Peak Price</p>
                    <p className="text-lg font-black tracking-tight">₹{item.ourPriceSeason || item.epSeason || 0}</p>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-neutral-400 hover:text-black" onClick={() => handleEditItem(item)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-neutral-400 hover:text-destructive" onClick={() => deleteItem(item.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
          </div>
      </div>
  );

  const renderItemGrid = (item: any) => (
      <Card key={item.id} className="group border-none shadow-sm hover:shadow-2xl transition-all duration-500 rounded-[2rem] bg-white overflow-hidden flex flex-col">
          <div className="p-6 pb-2 flex justify-between items-start">
                <div className="h-10 w-10 bg-neutral-100 rounded-xl flex items-center justify-center font-black text-xs group-hover:bg-neutral-900 group-hover:text-white transition-all">{item.star || <Sparkles className="h-4 w-4" />}</div>
                <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditItem(item)}><Pencil className="h-4 w-4 text-blue-600" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
          </div>
          <CardContent className="p-6 pt-0 flex-1 flex flex-col gap-6">
                <div className="space-y-1">
                    <h4 className="font-black text-xl tracking-tight leading-none">{item.name}</h4>
                    <p className="text-[10px] text-neutral-400 uppercase font-black tracking-widest">{item.category || item.type || 'Standard Plan'}</p>
                </div>
                
                <div className="space-y-4">
                    <div className="bg-neutral-900 rounded-2xl p-4 text-white shadow-xl shadow-black/10">
                        <div className="flex justify-between items-center mb-1">
                            <p className="text-[9px] uppercase font-black text-neutral-500 tracking-widest">Peak Price</p>
                            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                        </div>
                        <p className="text-2xl font-black tracking-tight">₹{item.ourPriceSeason || item.epSeason || 0}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-neutral-50 rounded-2xl p-3">
                            <p className="text-[9px] uppercase font-black text-neutral-400 tracking-widest">Off Season</p>
                            <p className="text-sm font-black">₹{item.ourPriceOffSeason || item.epOffSeason || 0}</p>
                        </div>
                        <div className="bg-neutral-50 rounded-2xl p-3">
                            <p className="text-[9px] uppercase font-black text-neutral-400 tracking-widest">Status</p>
                            <p className="text-[10px] font-bold text-green-600">ACTIVE</p>
                        </div>
                    </div>
                </div>
                <p className="text-[10px] font-bold text-neutral-400 flex items-center gap-2 border-t pt-4 mt-auto">
                    <Phone className="h-3 w-3" /> {item.contact || 'No Contact Available'}
                </p>
          </CardContent>
      </Card>
  );

  if (loading && !currentLocation) {
    return (
        <div className="flex h-screen items-center justify-center bg-white">
            <div className="flex flex-col items-center gap-4">
                <div className="h-16 w-16 relative">
                    <div className="absolute inset-0 rounded-full border-t-4 border-neutral-900 animate-spin" />
                </div>
                <p className="text-xs uppercase font-black tracking-[0.2em] text-neutral-400 animate-pulse">Initializing Interface</p>
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-neutral-50/50 pb-24">
      <AdminHeader />
      
      <main className="flex-1 p-4 md:p-12 max-w-7xl mx-auto w-full space-y-12">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3">
                <div className="flex items-center gap-4">
                    {currentLocation && (
                        <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl bg-white shadow-sm hover:shadow-md transition-all border border-neutral-100" onClick={() => {
                            if (currentCategory) setCurrentCategory(null);
                            else setCurrentLocation(null);
                        }}>
                            <ChevronLeft className="h-6 w-6" />
                        </Button>
                    )}
                    <h1 className="text-5xl font-black tracking-tighter text-neutral-900">
                        {!currentLocation ? "Pricing" : (
                            currentCategory ? currentLocation.name : currentLocation.name
                        )}<span className="text-neutral-300">.</span>
                    </h1>
                </div>
                {!currentLocation && <p className="text-neutral-400 text-sm font-medium tracking-tight">Hierarchical location management & smart seasonal engine.</p>}
            </div>
            
            {!currentLocation ? (
                 <Dialog>
                    <DialogTrigger asChild>
                        <Button className="bg-neutral-900 text-white hover:bg-black shadow-2xl shadow-black/20 rounded-[1.5rem] h-14 px-8 text-sm font-black uppercase tracking-widest border-none">
                            <Plus className="h-5 w-5 mr-3" /> Create Folder
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="rounded-[2rem] border-none shadow-2xl">
                        <DialogHeader><DialogTitle className="text-3xl font-black tracking-tight">Add Destination</DialogTitle></DialogHeader>
                        <div className="space-y-6 py-6">
                            <Input placeholder="Enter destination name..." className="h-14 rounded-2xl bg-neutral-50 border-none shadow-inner" value={newItemName} onChange={e => setNewItemName(e.target.value)} />
                            <Button className="w-full h-14 rounded-2xl bg-neutral-900 text-white font-black uppercase tracking-widest" onClick={handleCreateLocation}>Build Workspace</Button>
                        </div>
                    </DialogContent>
                </Dialog>
            ) : !currentCategory ? (
                 <Button variant="default" className="rounded-2xl gap-3 text-xs h-12 bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-100" onClick={() => setIsSettingsOpen(true)}>
                    <Calendar className="h-4 w-4" /> Seasonal Setup
                 </Button>
            ) : null}
        </div>

        {/* --- ROOT: LOCATIONS --- */}
        {!currentLocation && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {locations.map(renderLocationCard)}
            </div>
        )}

        {/* --- CATEGORIES --- */}
        {currentLocation && !currentCategory && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                    { id: 'hotels', name: 'Accommodations', icon: Building2, color: 'bg-indigo-600', sub: 'Hotels, Camps, Resorts' },
                    { id: 'cabs', name: 'Transport', icon: Car, color: 'bg-neutral-900', sub: 'Cabs, Tempo, Coaches' },
                    { id: 'meals', name: 'Food & Meals', icon: Apple, color: 'bg-rose-600', sub: 'Standard Meal Plans' }
                ].map((cat) => (
                    <Card key={cat.id} className="cursor-pointer hover:shadow-[0_40px_80px_-15px_rgba(0,0,0,0.1)] transition-all duration-700 border-none rounded-[2.5rem] bg-white group overflow-hidden" onClick={() => setCurrentCategory(cat.id as any)}>
                        <CardContent className="p-10 flex flex-col items-center text-center gap-6">
                            <div className={cn("h-24 w-24 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl group-hover:scale-110 transition-transform duration-700", cat.color)}>
                                <cat.icon className="h-10 w-10" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-black text-2xl tracking-tight">{cat.name}</h3>
                                <p className="text-[11px] text-neutral-400 uppercase font-black tracking-widest">{cat.sub}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        )}

        {/* --- LISTINGS --- */}
        {currentLocation && currentCategory && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
                <div className="flex flex-wrap items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                         <div className="flex items-center gap-1 border border-neutral-100 rounded-[1rem] p-1.5 bg-white shadow-sm">
                            <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="icon" className="h-9 w-9 rounded-lg" onClick={() => setViewMode('list')}><List className="h-4 w-4" /></Button>
                            <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="icon" className="h-9 w-9 rounded-lg" onClick={() => setViewMode('grid')}><LayoutGrid className="h-4 w-4" /></Button>
                         </div>
                         <h3 className="font-black text-xs uppercase tracking-[0.2em] text-neutral-400">{currentCategory} database</h3>
                    </div>
                    
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="rounded-2xl h-12 px-6 bg-neutral-900 text-white font-black uppercase tracking-widest text-xs">
                                <Plus className="h-4 w-4 mr-2" /> Add Entry
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto rounded-[2.5rem] border-none shadow-2xl p-8">
                            <DialogHeader>
                                <div className="flex items-center justify-between">
                                    <DialogTitle className="text-3xl font-black tracking-tighter">{editingItemId ? 'Update' : 'New'} Entry</DialogTitle>
                                    {editingItemId && (currentCategory === 'hotels' || currentCategory === 'cabs') && (
                                        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full bg-neutral-50 hover:bg-neutral-900 hover:text-white transition-all shadow-sm" onClick={fetchHistory}>
                                            <HistoryIcon className="h-5 w-5" />
                                        </Button>
                                    )}
                                </div>
                                <DialogDescription className="font-medium">Define pricing tiers for this location.</DialogDescription>
                            </DialogHeader>
                            
                            <div className="space-y-6 py-6">
                                {/* HOTELS FORM */}
                                {currentCategory === 'hotels' && (
                                    <div className="space-y-6">
                                            <div className="space-y-4">
                                                <Input placeholder="Hotel Name" className="h-14 rounded-2xl bg-neutral-50 shadow-inner" value={hotelForm.name} onChange={e => setHotelForm({...hotelForm, name: e.target.value})} />
                                                <div className="grid grid-cols-2 gap-4">
                                                    <Select value={hotelForm.star} onValueChange={v => setHotelForm({...hotelForm, star: v})}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-neutral-50"><SelectValue placeholder="Rating" /></SelectTrigger>
                                                    <SelectContent><SelectItem value="2*">2 Star</SelectItem><SelectItem value="3*">3 Star</SelectItem><SelectItem value="4*">4 Star</SelectItem><SelectItem value="5*">5 Star</SelectItem></SelectContent>
                                                    </Select>
                                                    <Select value={hotelForm.category} onValueChange={v => setHotelForm({...hotelForm, category: v as any})}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-neutral-50"><SelectValue placeholder="Cat" /></SelectTrigger>
                                                    <SelectContent><SelectItem value="Budget">Budget</SelectItem><SelectItem value="Deluxe">Deluxe</SelectItem><SelectItem value="Premium">Premium</SelectItem></SelectContent>
                                                    </Select>
                                                </div>
                                                <Input placeholder="Contact Details" className="h-14 rounded-2xl bg-neutral-50" value={hotelForm.contact} onChange={e => setHotelForm({...hotelForm, contact: e.target.value})} />
                                            </div>

                                            {/* RATE MATRIX (MEAL PLANS) */}
                                            <div className="space-y-4 bg-white border-2 border-neutral-100 p-6 rounded-[2.5rem]">
                                                <div className="flex items-center justify-between border-b pb-4">
                                                     <h4 className="font-black text-[11px] uppercase tracking-tighter">Rate Matrix (Per Night)</h4>
                                                     <Badge className="bg-neutral-800 text-[9px]">Agent Pricing</Badge>
                                                </div>
                                                <div className="space-y-5">
                                                     <div className="grid grid-cols-2 gap-4">
                                                         <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-neutral-400">EP (Peak)</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-neutral-50" placeholder="0" value={hotelForm.epSeason} onChange={e => {
                                                                const v = parseInt(e.target.value) || 0;
                                                                setHotelForm({...hotelForm, epSeason: v, ourPriceSeason: v});
                                                            }} />
                                                         </div>
                                                         <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-neutral-400">EP (Off)</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-neutral-50" placeholder="0" value={hotelForm.epOffSeason} onChange={e => {
                                                                const v = parseInt(e.target.value) || 0;
                                                                setHotelForm({...hotelForm, epOffSeason: v, ourPriceOffSeason: v});
                                                            }} />
                                                         </div>
                                                         <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-indigo-500">CP (Peak)</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-indigo-50/50 border-indigo-100" placeholder="0" value={hotelForm.cpSeason} onChange={e => setHotelForm({...hotelForm, cpSeason: parseInt(e.target.value) || 0})} />
                                                         </div>
                                                         <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-indigo-400">CP (Off)</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-neutral-50" placeholder="0" value={hotelForm.cpOffSeason} onChange={e => setHotelForm({...hotelForm, cpOffSeason: parseInt(e.target.value) || 0})} />
                                                         </div>
                                                         <div className="col-span-2"><Separator className="my-1" /></div>
                                                         <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-rose-500">MAP (Peak)</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-rose-50/30 border-rose-100" placeholder="0" value={hotelForm.mapSeason} onChange={e => setHotelForm({...hotelForm, mapSeason: parseInt(e.target.value) || 0})} />
                                                         </div>
                                                         <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-rose-400">MAP (Off)</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-neutral-50" placeholder="0" value={hotelForm.mapOffSeason} onChange={e => setHotelForm({...hotelForm, mapOffSeason: parseInt(e.target.value) || 0})} />
                                                         </div>
                                                     </div>
                                                </div>
                                            </div>

                                            {/* EXTRA BED */}
                                            <div className="space-y-3">
                                                <Button 
                                                    variant="ghost" 
                                                    className="w-full h-12 rounded-2xl bg-neutral-50 border-2 border-dashed border-neutral-100 flex items-center justify-between px-6 hover:bg-neutral-100 text-neutral-500 hover:text-black transition-all"
                                                    onClick={(e) => { e.preventDefault(); setShowExtraBedConfig(!showExtraBedConfig); }}
                                                >
                                                    <span className="text-[10px] font-black uppercase tracking-widest">Extra Bed Charges</span>
                                                    <Plus className={cn("h-4 w-4 transition-transform", showExtraBedConfig ? "rotate-45" : "rotate-0")} />
                                                </Button>

                                                {showExtraBedConfig && (
                                                    <div className="grid grid-cols-2 gap-4 p-5 bg-neutral-100/50 rounded-[2rem] animate-in slide-in-from-top-2 duration-300">
                                                        <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-neutral-400">Peak</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-white border-none" value={hotelForm.extraBedSeason} onChange={e => setHotelForm({...hotelForm, extraBedSeason: parseInt(e.target.value) || 0})} />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <label className="text-[9px] font-black uppercase text-neutral-400">Off</label>
                                                            <Input type="number" className="h-10 rounded-xl bg-white border-none" value={hotelForm.extraBedOffSeason} onChange={e => setHotelForm({...hotelForm, extraBedOffSeason: parseInt(e.target.value) || 0})} />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                    </div>
                                )}

                                {/* OTHER FORMS (CABS, MEALS) */}
                                {currentCategory !== 'hotels' && (
                                    <div className="space-y-6">
                                        {currentCategory === 'cabs' && (
                                            <div className="space-y-4">
                                                    <Input placeholder="Cab/Vehicle Name" className="h-14 rounded-2xl bg-neutral-50 border-none shadow-inner" value={cabForm.name} onChange={e => setCabForm({...cabForm, name: e.target.value})} />
                                                    <Select value={cabForm.type} onValueChange={v => setCabForm({...cabForm, type: v})}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-neutral-50 border-none"><SelectValue placeholder="Vehicle Type" /></SelectTrigger>
                                                    <SelectContent><SelectItem value="Sedan">Sedan</SelectItem><SelectItem value="SUV">SUV (Innova, etc.)</SelectItem><SelectItem value="Tempo">Tempo Traveler</SelectItem><SelectItem value="Bus">Luxury Bus</SelectItem></SelectContent>
                                                    </Select>
                                                    <Input placeholder="Owner Contact" className="h-14 rounded-2xl bg-neutral-50 border-none shadow-inner" value={cabForm.contact} onChange={e => setCabForm({...cabForm, contact: e.target.value})} />
                                            </div>
                                        )}
                                        {currentCategory === 'meals' && (
                                            <div className="space-y-4">
                                                    <Select value={mealForm.name} onValueChange={v => setMealForm({...mealForm, name: v})}>
                                                    <SelectTrigger className="h-14 rounded-2xl bg-neutral-50 border-none"><SelectValue placeholder="Select Meal Plan" /></SelectTrigger>
                                                    <SelectContent><SelectItem value="CP">CP (Breakfast Only)</SelectItem><SelectItem value="MAP">MAP (Bf + Dinner)</SelectItem></SelectContent>
                                                    </Select>
                                            </div>
                                        )}

                                        {/* PRICE TIERS FOR CABS/MEALS */}
                                        <div className="bg-neutral-900 rounded-[2rem] overflow-hidden p-6 text-white space-y-6">
                                            <h4 className="font-black text-[10px] uppercase tracking-widest text-neutral-500">Peak/Off Pricing</h4>
                                            <div className="grid grid-cols-2 gap-6">
                                                <div className="space-y-4">
                                                    <p className="text-[10px] font-black uppercase text-neutral-500 tracking-widest border-b border-white/10 pb-2">Peak Rate</p>
                                                    <Input type="number" className="h-10 bg-white/20 border-none text-sm font-bold" value={currentCategory === 'cabs' ? cabForm.ourPriceSeason : mealForm.ourPriceSeason} onChange={e => {
                                                        const v = parseInt(e.target.value) || 0;
                                                        if(currentCategory === 'cabs') setCabForm({...cabForm, ourPriceSeason: v});
                                                        else setMealForm({...mealForm, ourPriceSeason: v});
                                                    }} />
                                                </div>
                                                <div className="space-y-4">
                                                    <p className="text-[10px] font-black uppercase text-neutral-500 tracking-widest border-b border-white/10 pb-2">Off-Season</p>
                                                    <Input type="number" className="h-10 bg-white/5 border-none text-sm" value={currentCategory === 'cabs' ? cabForm.ourPriceOffSeason : mealForm.ourPriceOffSeason} onChange={e => {
                                                        const v = parseInt(e.target.value) || 0;
                                                        if(currentCategory === 'cabs') setCabForm({...cabForm, ourPriceOffSeason: v});
                                                        else setMealForm({...mealForm, ourPriceOffSeason: v});
                                                    }} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <Button className="w-full h-16 rounded-[1.5rem] bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-widest shadow-2xl" onClick={handleSaveItem}>
                                    {editingItemId ? 'Update Entry' : 'Add to Database'}
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>

                <div className={cn(
                    "rounded-[2.5rem] overflow-hidden",
                    viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8" : "bg-white border border-neutral-100 shadow-sm divide-y"
                )}>
                    {items.length === 0 ? (
                        <div className="col-span-full py-24 flex flex-col items-center justify-center text-center gap-6">
                            <div className="h-20 w-20 bg-neutral-100 rounded-[2.5rem] flex items-center justify-center">
                                <Search className="h-8 w-8 text-neutral-300" />
                            </div>
                            <div className="space-y-2">
                                <p className="font-extrabold text-2xl tracking-tight text-neutral-900">Empty Workspace.</p>
                                <p className="text-sm text-neutral-400 font-medium">No records found in this category folder.</p>
                            </div>
                        </div>
                    ) : (
                        items.map(item => viewMode === 'list' ? renderItemRow(item) : renderItemGrid(item))
                    )}
                </div>
            </div>
        )}

        {/* Global Settings Dialog (Seasonal Mastery) */}
        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <DialogContent className="rounded-[2.5rem] border-none p-10 max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-3xl font-black tracking-tight">{currentLocation?.name} Mastering</DialogTitle>
                    <DialogDescription className="font-bold text-indigo-600 uppercase text-[10px] tracking-widest">Global Seasonal Control</DialogDescription>
                </DialogHeader>
                
                <div className="space-y-8 py-6">
                    <div className="bg-neutral-950 rounded-[2.5rem] p-8 text-white space-y-6 shadow-2xl">
                        <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase text-neutral-500 tracking-widest">Global Switch</p>
                            <h4 className="text-xl font-black">Define Peak Months<span className="text-indigo-500">.</span></h4>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2 pt-2">
                            {MONTHS.map(m => (
                                <Button 
                                    key={m.id} 
                                    variant={(currentLocation?.seasonMonths || []).includes(m.id) ? 'default' : 'outline'}
                                    className={cn(
                                        "h-10 text-[10px] font-black uppercase rounded-xl transition-all",
                                        (currentLocation?.seasonMonths || []).includes(m.id) 
                                            ? "bg-white text-black hover:bg-neutral-200" 
                                            : "bg-transparent border-white/10 text-white/40 hover:border-white/30 hover:text-white"
                                    )}
                                    onClick={() => toggleGlobalMonth(m.id)}
                                >
                                    {m.name}
                                </Button>
                            ))}
                        </div>
                        
                        <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                            <p className="text-[10px] font-bold text-neutral-500 px-1 italic">Total {currentLocation?.seasonMonths?.length || 0} peak months</p>
                            <Badge className="bg-indigo-600 text-[10px] px-3 font-black">MASTER CONTROL</Badge>
                        </div>
                    </div>
                    
                    <div className="bg-neutral-50 p-6 rounded-3xl space-y-2 border border-neutral-100">
                        <p className="text-sm text-neutral-600 leading-relaxed font-medium">Changing these months will **automatically** update the pricing logic for all Hotels, Cabs, and Meals inside the {currentLocation?.name} folder.</p>
                    </div>

                    <Button className="w-full h-16 rounded-2xl bg-neutral-900 text-white font-black uppercase tracking-widest shadow-2xl" onClick={() => setIsSettingsOpen(false)}>Apply Global Settings</Button>
                </div>
            </DialogContent>
        </Dialog>

        {/* History Dialog */}
        <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
            <DialogContent className="max-w-2xl rounded-[2.5rem] border-none p-6 md:p-10 flex flex-col h-[70vh] md:h-auto md:max-h-[85vh]">
                <DialogHeader className="mb-6 shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="h-14 w-14 bg-indigo-50 rounded-2xl flex items-center justify-center">
                            <Clock className="h-7 w-7 text-indigo-600" />
                        </div>
                        <div>
                            <DialogTitle className="text-3xl font-black tracking-tight">Price History</DialogTitle>
                            <DialogDescription className="font-bold text-neutral-400 uppercase text-[10px] tracking-widest">
                                {currentCategory === 'hotels' ? hotelForm.name : cabForm.name} Audit Trail
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>
                
                <div className="flex-1 overflow-y-auto pr-2 space-y-4 scrollbar-hide">
                    {histLoading ? (
                        <div className="py-24 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-neutral-300" /></div>
                    ) : priceHistory.length === 0 ? (
                        <div className="py-12 text-center space-y-4 bg-neutral-50 rounded-[2rem] border-2 border-dashed">
                            <HistoryIcon className="h-8 w-8 mx-auto text-neutral-300" />
                            <p className="text-neutral-400 font-bold text-sm">No historical changes recorded yet.</p>
                        </div>
                    ) : (
                        priceHistory.map((log) => (
                            <div key={log.id} className="p-6 bg-white border border-neutral-100 rounded-3xl space-y-4 shadow-sm hover:shadow-md transition-shadow group relative">
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="absolute top-4 right-4 h-8 w-8 text-neutral-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                                    onClick={() => handleDeleteHistLog(log.id)}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                                
                                <div className="flex justify-between items-center pb-3 border-b mr-8 md:mr-0">
                                    <Badge variant="secondary" className="font-black text-[10px] opacity-60">
                                        {log.changedAt?.toDate()?.toLocaleString() || 'New Entry'}
                                    </Badge>
                                    <div className="flex items-center gap-1.5 text-green-600">
                                        <CheckCircle2 className="h-3 w-3" />
                                        <span className="text-[10px] font-black uppercase">Captured</span>
                                    </div>
                                </div>
                                
                                {currentCategory === 'hotels' ? (
                                    <div className="grid grid-cols-3 gap-6">
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-neutral-400 uppercase">EP Tier</p>
                                            <p className="text-xs font-bold">P: ₹{log.epSeason} | O: ₹{log.epOffSeason}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-indigo-400 uppercase">CP Tier</p>
                                            <p className="text-xs font-bold text-indigo-600">P: ₹{log.cpSeason} | O: ₹{log.cpOffSeason}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[9px] font-black text-rose-400 uppercase">MAP Tier</p>
                                            <p className="text-xs font-bold text-rose-600">P: ₹{log.mapSeason} | O: ₹{log.mapOffSeason}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-1 text-center bg-neutral-900 text-white rounded-2xl py-3 shadow-xl">
                                            <p className="text-[9px] font-black text-neutral-500 uppercase">Peak Price</p>
                                            <p className="text-xl font-black">₹{log.ourPriceSeason}</p>
                                        </div>
                                        <div className="space-y-1 text-center bg-neutral-50 rounded-2xl py-3 border">
                                            <p className="text-[9px] font-black text-neutral-400 uppercase">Off-Season</p>
                                            <p className="text-xl font-black">₹{log.ourPriceOffSeason}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>

      </main>
      
      <AdminBottomNavigation />
    </div>
  );
}
