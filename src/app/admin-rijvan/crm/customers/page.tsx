
'use client';

import * as React from 'react';
import Link from 'next/link';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { 
  PlusCircle, Loader2, Users, MoreVertical, Edit, Trash2, 
  MessageSquare, Phone, Search, Bell, ChevronDown, Plus, 
  FolderPlus, Grid, List, LayoutGrid, Folder, MapPin,
  IndianRupee, Wallet, CreditCard, Calendar as CalendarIcon, 
  Sparkles, CheckCircle2, XCircle, Clock, Save,
  CheckCircle, Archive, Filter, MessageCircle, Move, User,
  ChevronRight, ChevronLeft, X, List as ListIcon, ArrowRight,
  TrendingUp, AlertCircle, Check, Star, Timer, Info,
  Calendar as CalendarIconLucide
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {   
  updateCustomer, 
  deleteCustomer, 
  CustomerStatus, 
  Customer, 
  addFollowUp
} from '@/lib/firebase/crm';
import { 
  CrmFolder, 
  addCrmFolder, 
  updateCrmFolder, 
  deleteCrmFolder 
} from '@/lib/firebase/folders';
import { Checkbox } from '@/components/ui/checkbox';
import CustomerForm from '@/components/admin/customer-form';
import { formatDistanceToNow } from 'date-fns';
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, 
  DropdownMenuTrigger, DropdownMenuRadioGroup, DropdownMenuRadioItem, 
  DropdownMenuLabel, DropdownMenuSeparator 
} from '@/components/ui/dropdown-menu';
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, 
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter, 
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import FollowUpChat from '@/components/admin/follow-up-chat';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const getStatusTheme = (status: string) => {
  switch (status) {
    case 'New': return { dot: 'bg-blue-500', bg: 'bg-blue-50/40', border: 'border-blue-100', text: 'text-blue-700' };
    case 'Contacted': return { dot: 'bg-indigo-500', bg: 'bg-indigo-50/40', border: 'border-indigo-100', text: 'text-indigo-700' };
    case 'Converted': return { dot: 'bg-emerald-500', bg: 'bg-emerald-50/40', border: 'border-emerald-100', text: 'text-emerald-700' };
    case 'Lost': return { dot: 'bg-rose-500', bg: 'bg-rose-50/40', border: 'border-rose-100', text: 'text-rose-700' };
    case 'Confirmed': return { dot: 'bg-primary', bg: 'bg-primary/10', border: 'border-primary/20', text: 'text-primary' };
    case 'Completed': return { dot: 'bg-slate-500', bg: 'bg-slate-100', border: 'border-slate-200', text: 'text-slate-600' };
    default: return { dot: 'bg-slate-400', bg: 'bg-slate-50/40', border: 'border-slate-100', text: 'text-slate-600' };
  }
};

const getInterestBadgeColor = (level: string) => {
    switch (level) {
      case 'High': return 'bg-red-50 text-red-600 border-red-100';
      case 'Mid': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Low': return 'bg-slate-50 text-slate-500 border-slate-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
};

const CustomerCard = ({ 
    customer, 
    isSelected, 
    onToggleSelect,
    onDragStart,
    selectedFolderId
}: { 
    customer: Customer, 
    isSelected: boolean, 
    onToggleSelect: (id: string) => void,
    onDragStart: (e: React.DragEvent, id: string) => void,
    selectedFolderId: string | null
}) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isFollowUpOpen, setIsFollowUpOpen] = React.useState(false);
    const [isFinanceLoading, setIsFinanceLoading] = React.useState(false);

    const [tempTotal, setTempTotal] = React.useState(customer.paymentDetails?.totalAmount || 0);
    const [tempPaid, setTempPaid] = React.useState(customer.paymentDetails?.advancePaid || 0);

    React.useEffect(() => {
        setTempTotal(customer.paymentDetails?.totalAmount || 0);
        setTempPaid(customer.paymentDetails?.advancePaid || 0);
    }, [customer.paymentDetails?.totalAmount, customer.paymentDetails?.advancePaid]);

    const theme = getStatusTheme(customer.status);

    const handleSaveFinance = async () => {
        setIsFinanceLoading(true);
        try {
            const balanceDue = tempTotal - tempPaid;
            const status = balanceDue <= 0 ? 'fully_paid' : (tempPaid > 0 ? 'partially_paid' : 'pending');
            const updatedDetails = { totalAmount: tempTotal, advancePaid: tempPaid, balanceDue, status };
            await updateCustomer(customer.id, { paymentDetails: updatedDetails } as any);
            toast({ title: "Finance Update Logged" });
        } catch (e) {
            toast({ title: "Failed", variant: "destructive" });
        } finally {
            setIsFinanceLoading(false);
        }
    };

    const handleStatusUpdate = async (newStatus: CustomerStatus) => {
        try {
            await updateCustomer(customer.id, { status: newStatus });
            toast({ title: `Status Updated to ${newStatus}` });
        } catch (error) {
            toast({ title: 'Error', variant: 'destructive' });
        }
    };

    const hasChanges = tempTotal !== (customer.paymentDetails?.totalAmount || 0) || tempPaid !== (customer.paymentDetails?.advancePaid || 0);

    return (
        <Card 
            className={cn(
                "w-full transition-all border-none overflow-hidden rounded-3xl group/card shadow-lg hover:shadow-xl",
                theme.bg,
                isSelected 
                ? "ring-2 ring-primary ring-offset-2 scale-[1.02]" 
                : ""
            )}
            style={{ cursor: 'grab' }}
            draggable
            onDragStart={(e) => onDragStart(e, customer.id)}
        >
            <CardContent className="p-0 flex flex-col relative">
                {/* Status Glow Indicator */}
                <div className={cn("absolute top-0 right-0 w-32 h-32 blur-[60px] opacity-20 -mr-16 -mt-16 rounded-full", theme.dot)} />
                
                <div className="p-5 space-y-4 relative z-10">
                    <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                            <div className="pt-1">
                                <Checkbox 
                                    checked={isSelected} 
                                    onCheckedChange={() => onToggleSelect(customer.id)} 
                                    className="h-5 w-5 rounded-lg border-slate-300 bg-white/80 backdrop-blur-sm" 
                                />
                            </div>
                            <div>
                                <h4 className={cn("font-black leading-tight text-sm md:text-lg tracking-tight break-words", theme.text)}>{customer.name}</h4>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                                    <span className="text-[10px] font-black text-slate-500/80 uppercase flex items-center gap-1">
                                        <MapPin className="h-3 w-3" /> {customer.location}
                                    </span>
                                    {(customer as any).source && (
                                        <Badge variant="outline" className="text-[8px] font-black uppercase px-1.5 py-0 bg-white/50 border-emerald-100 text-emerald-800 backdrop-blur-sm">{(customer as any).source}</Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-white/80 transition-colors">
                                    <MoreVertical className="h-4.5 w-4.5 text-slate-400" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-2xl border shadow-2xl p-1.5 w-52 font-sans">
                                <DropdownMenuLabel className="text-[10px] font-black text-slate-400 uppercase p-2 tracking-widest">Lead Protocols</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                    <DialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="rounded-xl gap-3 font-bold py-2.5 px-4 text-xs">
                                            <Edit className="h-4 w-4 text-primary" /> Edit Details
                                        </DropdownMenuItem>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-xl w-[95%] rounded-[2.5rem] p-4 md:p-8 overflow-y-auto max-h-[90vh] border-none shadow-2xl">
                                        <DialogHeader className="mb-4">
                                            <DialogTitle className="text-2xl font-black">Refine Lead Profile</DialogTitle>
                                        </DialogHeader>
                                        <CustomerForm initialData={customer} onSave={() => setIsEditDialogOpen(false)} />
                                    </DialogContent>
                                </Dialog>
                                <DropdownMenuItem 
                                    className="rounded-xl gap-3 font-bold py-2.5 px-4 text-xs text-rose-500"
                                    onClick={() => {
                                        if (confirm('Permanently decommission this lead?')) {
                                            deleteCustomer(customer.id);
                                            toast({ title: 'Lead Erased' });
                                        }
                                    }}
                                >
                                    <Trash2 className="h-4 w-4" /> Purge Lead
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Badge className={cn("px-3 py-1 rounded-xl font-black text-[10px] uppercase border-none shadow-sm", getInterestBadgeColor(customer.interestLevel))}>
                            {customer.interestLevel} Priority
                        </Badge>
                        <Badge variant="secondary" className="px-3 py-1 rounded-xl text-[10px] font-black uppercase bg-white/60 text-slate-700 border-none backdrop-blur-md shadow-sm">
                            {customer.interestedTour}
                        </Badge>
                    </div>

                    {/* NEW: QUICK INFO GRID */}
                    <div className="grid grid-cols-2 gap-3 py-2 border-y border-white/20">
                        <div className="space-y-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <CalendarIcon className="h-3 w-3" /> Inquiry Date
                            </p>
                            <p className="text-[10px] font-black text-slate-700">
                                {customer.timestamp ? format(customer.timestamp.toDate(), "dd MMM, hh:mm a") : 'N/A'}
                            </p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <Users className="h-3 w-3" /> Members
                            </p>
                            <p className="text-[10px] font-black text-slate-700">
                                {customer.members || 'N/A'} Pax
                            </p>
                        </div>
                        <div className="space-y-1 col-span-2">
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <MapPin className="h-3 w-3" /> Travel Departure Date
                            </p>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button className="text-[10px] font-black text-primary hover:underline flex items-center gap-1.5 transition-all">
                                        {customer.travelDate ? format(customer.travelDate instanceof Timestamp ? customer.travelDate.toDate() : new Date(customer.travelDate), "dd MMMM yyyy") : 'Click to set date'}
                                        <Edit className="h-2.5 w-2.5 opacity-40" />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0 rounded-2xl border-none shadow-2xl" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={customer.travelDate ? (customer.travelDate instanceof Timestamp ? customer.travelDate.toDate() : new Date(customer.travelDate)) : undefined}
                                        onSelect={(date) => {
                                            if (date) {
                                                updateCustomer(customer.id, { travelDate: Timestamp.fromDate(date) } as any);
                                            }
                                        }}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* QUICK ACTION FOR FOLLOW-UPS */}
                    {selectedFolderId === 'Special_FollowUp' && (
                        <div className="mt-2 bg-amber-50 p-2 rounded-xl border border-amber-100 animate-in fade-in zoom-in-95 duration-300">
                            <p className="text-[9px] font-black text-amber-700 uppercase mb-2 flex items-center gap-1">
                                <Info className="h-3 w-3" /> Set Next Reminder
                            </p>
                            <div className="grid grid-cols-3 gap-1.5 mb-2">
                                {[
                                    { label: '+2d', days: 2 },
                                    { label: '+4d', days: 4 },
                                    { label: '+1w', days: 7 }
                                ].map((opt) => (
                                    <Button 
                                        key={opt.label}
                                        variant="outline"
                                        onClick={() => {
                                            const nextDate = new Date();
                                            nextDate.setDate(nextDate.getDate() + opt.days);
                                            updateCustomer(customer.id, { 
                                                nextFollowUpDate: Timestamp.fromDate(nextDate),
                                                followUpNeeded: false 
                                            } as any);
                                            toast({ title: `Reminder set for ${opt.label}` });
                                        }}
                                        className="h-7 text-[8px] font-black border-amber-200 text-amber-700 hover:bg-amber-100 p-0"
                                    >
                                        {opt.label}
                                    </Button>
                                ))}
                            </div>
                            <Button 
                                onClick={() => {
                                    const note = window.prompt("Add a quick follow-up note:");
                                    if (note) {
                                        addFollowUp(customer.id, note);
                                        updateCustomer(customer.id, { 
                                            followUpNeeded: false,
                                            nextFollowUpDate: null 
                                        } as any);
                                        toast({ title: "Follow-up Logged", description: "Reminder cleared." });
                                    }
                                }}
                                className="w-full h-8 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black rounded-lg shadow-sm"
                            >
                                <CheckCircle2 className="h-3 w-3 mr-1" /> Just Done
                            </Button>
                        </div>
                    )}

                    <div className="pt-2 flex items-center justify-between gap-3">
                        <div className="flex-1">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button className={cn(
                                        "w-full flex items-center justify-between p-2.5 px-4 rounded-2xl transition-all border border-white/50 bg-white/40 backdrop-blur-md shadow-sm hover:bg-white/60",
                                        "cursor-pointer group/status"
                                    )}>
                                        <div className="flex items-center gap-2.5">
                                            <div className={cn("w-2 h-2 rounded-full animate-pulse", theme.dot)} />
                                            <span className={cn("text-[11px] font-black uppercase tracking-wider", theme.text)}>{customer.status}</span>
                                        </div>
                                        <ChevronDown className={cn("h-3.5 w-3.5 opacity-30 group-hover/status:opacity-60 transition-opacity", theme.text)} />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start" className="w-56 rounded-[2rem] border p-1.5 shadow-2xl overflow-hidden font-sans">
                                    <DropdownMenuLabel className="text-[10px] font-black text-slate-400 uppercase p-3 tracking-widest">Update Pipeline Stage</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {['New', 'Contacted', 'Converted', 'Lost', 'Confirmed', 'Completed'].map((s) => (
                                        <DropdownMenuItem key={s} onClick={() => handleStatusUpdate(s as CustomerStatus)} className="rounded-xl gap-3 font-black py-3 px-5 text-[11px] uppercase tracking-wide mb-1 last:mb-0">
                                            <div className={cn("h-2.5 w-2.5 rounded-full", getStatusTheme(s).dot)} /> {s}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" asChild className="h-11 w-11 rounded-2xl hover:bg-emerald-500 hover:text-white text-emerald-600 bg-white/80 border border-white/50 shadow-md transition-all">
                                 <Link href={`https://wa.me/${customer.whatsappNumber}`} target="_blank">
                                    <MessageSquare className="h-5 w-5" />
                                 </Link>
                            </Button>
                            <Dialog open={isFollowUpOpen} onOpenChange={setIsFollowUpOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" className={cn(
                                        "h-11 w-11 rounded-2xl transition-all p-0 flex items-center justify-center shadow-md", 
                                        customer.followUpNeeded ? "bg-primary text-white border-none animate-pulse shadow-primary/20" : "bg-white/80 text-slate-500 border-white/50"
                                    )}>
                                        <Sparkles className="h-5 w-5" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-md w-[95%] rounded-[2.5rem] p-0 overflow-y-auto max-h-[90vh] border-none shadow-2xl">
                                    <FollowUpChat customer={customer} onNewNote={() => {}} />
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                </div>

                {customer.status === 'Confirmed' && (
                    <div className="p-2 md:p-3 pt-0" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                        <div className="bg-slate-950 text-white rounded-xl md:rounded-2xl p-3 md:p-4 space-y-3 md:space-y-4 shadow-xl border border-white/5 mt-1">
                            <div className="flex items-center justify-between">
                                <div className="flex flex-col">
                                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">Commercial Finance</span>
                                    <span className={cn(
                                        "text-[9px] font-black uppercase",
                                        customer.paymentDetails?.status === 'fully_paid' ? "text-emerald-400" : "text-primary"
                                    )}>
                                        {customer.paymentDetails?.status?.replace('_', ' ') || 'PENDING'}
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    <Select 
                                        value={customer.travelMode || 'Private'} 
                                        onValueChange={(val) => updateCustomer(customer.id, { travelMode: val as any })}
                                    >
                                        <SelectTrigger className="h-7 md:h-8 bg-white/10 border-white/10 text-[9px] font-black uppercase rounded-lg w-20 md:w-24">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border shadow-2xl p-1 font-sans">
                                            <SelectItem value="Private" className="text-[10px] font-black uppercase">Private</SelectItem>
                                            <SelectItem value="Group" className="text-[10px] font-black uppercase">Group</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <div className="h-8 w-8 rounded-xl bg-white/5 flex items-center justify-center">
                                        <IndianRupee className="h-3.5 w-3.5 text-slate-500" />
                                    </div>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <p className="text-[7px] text-slate-500 uppercase font-black pl-1">Total Package</p>
                                    <input 
                                        type="number" 
                                        className="w-full bg-white/5 border border-white/10 p-2 text-[10px] md:text-[11px] font-black rounded-xl focus:ring-1 focus:ring-primary focus:outline-none focus:bg-white/10"
                                        value={tempTotal || ''}
                                        onChange={(e) => setTempTotal(parseInt(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <p className="text-[7px] text-slate-500 uppercase font-black pl-1">Current Status</p>
                                    <div className="bg-white/5 border border-white/10 p-2 text-[10px] md:text-[11px] font-black rounded-xl text-primary flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                                        CONFIRMED TOUR
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-1 border-t border-white/5 mt-2 pt-3">
                                <div className="flex flex-col">
                                    <p className="text-[7px] text-slate-500 uppercase font-black pl-1">Paid Amount</p>
                                    <input 
                                        type="number" 
                                        className="w-24 bg-white/5 border border-white/10 p-2 text-[10px] md:text-[11px] font-black rounded-xl focus:ring-1 focus:ring-emerald-500 focus:outline-none text-emerald-400 focus:bg-white/10 mt-1"
                                        value={tempPaid || ''}
                                        onChange={(e) => setTempPaid(parseInt(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    {hasChanges && (
                                        <Button 
                                            onClick={handleSaveFinance} 
                                            disabled={isFinanceLoading}
                                            className="h-9 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white border-none text-[9px] font-black uppercase tracking-widest shadow-lg shadow-primary/20"
                                        >
                                            {isFinanceLoading ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <><Save className="h-3 w-3 mr-1.5" /> Save</>}
                                        </Button>
                                    )}
                                    <Button 
                                        onClick={() => handleStatusUpdate('Completed')}
                                        className="h-9 px-4 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/20 text-[9px] font-black uppercase tracking-widest"
                                    >
                                        <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Finish Tour
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default function AdminCrmPage() {
  const { toast } = useToast();
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [folders, setFolders] = React.useState<CrmFolder[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = React.useState(false);
  const [isFolderDialogOpen, setIsFolderDialogOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('All');
  const [viewMode, setViewMode] = React.useState<'grid' | 'row'>('grid');
  
  // Special Virtual Segments: null = Active Pipeline (EXCLUDES Confirmed), 'Special_Confirmed' = ONLY Confirmed
  const [selectedFolderId, setSelectedFolderId] = React.useState<string | null>(null);
  
  const [newFolderName, setNewFolderName] = React.useState('');
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [isMovePending, setIsMovePending] = React.useState<{ids: string[], folderId: string} | null>(null);
  const [confirmedSubFilter, setConfirmedSubFilter] = React.useState<'All' | 'Private' | 'Group'>('All');

  React.useEffect(() => {
    setIsLoading(true);
    const folderUnsubscribe = onSnapshot(query(collection(db, 'crm_folders'), orderBy('createdAt', 'desc')), (snapshot) => {
        setFolders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CrmFolder)));
    });

    const unsubscribe = onSnapshot(query(collection(db, 'crm'), orderBy('timestamp', 'desc')), (snapshot) => {
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer)));
      setIsLoading(false);
    });

    return () => { unsubscribe(); folderUnsubscribe(); };
  }, []);

  const handleCreateFolder = async () => {
      if (!newFolderName.trim()) return;
      try {
          await addCrmFolder(newFolderName);
          setNewFolderName('');
          setIsFolderDialogOpen(false);
          toast({ title: "Folder Protocol Initialized" });
      } catch (e) {
          toast({ title: "Process Error", variant: "destructive" });
      }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
      e.dataTransfer.setData("customerId", id);
  };

  const handleDropOnFolder = async (e: React.DragEvent, folderId: string) => {
      e.preventDefault();
      const droppedId = e.dataTransfer.getData("customerId");
      const idsToMove = selectedIds.includes(droppedId) ? selectedIds : [droppedId];
      setIsMovePending({ ids: idsToMove, folderId });
  };

  const confirmMove = async () => {
      if (!isMovePending) return;
      const { ids, folderId } = isMovePending;
      try {
          await Promise.all(ids.map(id => updateCustomer(id, { folderId } as any)));
          setSelectedIds([]);
          setIsMovePending(null);
          toast({ title: "Pipeline Migrated" });
      } catch (e) {
          toast({ title: "Batch Failure", variant: "destructive" });
      }
  };

  const toggleSelect = (id: string) => {
      setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const filteredCustomers = React.useMemo(() => {
    let filtered = customers;
    
    // Status Logic
    if (statusFilter !== 'All') {
        filtered = filtered.filter(c => c.status === statusFilter);
    } else {
        // Handle the "Main Vault" vs "Confirmed Archive" logic
        if (selectedFolderId === 'Special_Confirmed') {
            filtered = filtered.filter(c => c.status === 'Confirmed');
            if (confirmedSubFilter !== 'All') {
                filtered = filtered.filter(c => c.travelMode === confirmedSubFilter);
            }
        } else if (selectedFolderId === 'Special_FollowUp') {
            // SMART ALGORITHM FOR FOLLOW-UP REMINDERS
            const now = Date.now();
            const twoDaysAgo = now - (2 * 24 * 60 * 60 * 1000);
            
            filtered = filtered.filter(c => {
                // Rule 0: If nextFollowUpDate is set and is in the future, HIDE it
                if (c.nextFollowUpDate && c.nextFollowUpDate.toMillis() > now) {
                    return false;
                }

                // Rule 1: Manually flagged as needing follow-up
                if (c.followUpNeeded) return true;
                
                // Rule 2: New leads older than 2 days with no follow-ups
                const isOldNewLead = c.status === 'New' && c.timestamp.toMillis() < twoDaysAgo && (!c.followUps || c.followUps.length === 0);
                if (isOldNewLead) return true;
                
                // Rule 3: Last follow-up was more than 3 days ago (and not Lost/Completed/Confirmed)
                if (c.status !== 'Lost' && c.status !== 'Completed' && c.status !== 'Confirmed') {
                    const lastFollowUp = c.followUps && c.followUps.length > 0 ? c.followUps[c.followUps.length - 1].timestamp.toMillis() : c.timestamp.toMillis();
                    if (lastFollowUp < now - (3 * 24 * 60 * 60 * 1000)) return true;
                }
                
                return false;
            });
        } else if (selectedFolderId === 'Special_History') {
            filtered = filtered.filter(c => c.status === 'Completed');
        } else if (selectedFolderId === null) {
            // Main Vault EXCLUDES Confirmed AND Completed
            filtered = filtered.filter(c => c.status !== 'Confirmed' && c.status !== 'Completed');
        } else {
            // Specific Folder logic
            filtered = filtered.filter(c => c.folderId === selectedFolderId);
        }
    }

    if (searchTerm) {
      const low = searchTerm.toLowerCase();
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(low) || (c.whatsappNumber || '').includes(low) || (c.interestedTour || '').toLowerCase().includes(low)
      );
    }
    return filtered;
  }, [customers, searchTerm, statusFilter, selectedFolderId]);

  return (
    <div className="flex flex-col min-h-screen bg-white pb-24 lg:pb-12 w-full max-w-full overflow-hidden">
      <AdminHeader />
      <main className="flex-1 p-3 md:p-6 lg:p-8 space-y-6 max-w-full mx-auto w-full overflow-hidden">
        
        {/* HEADER AREA */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tighter flex flex-wrap items-center gap-2">
                    Lead Engine
                    <Badge variant="outline" className="text-[9px] md:text-[10px] bg-emerald-50 font-black px-2 py-0 border-emerald-100 text-emerald-800 shadow-sm whitespace-nowrap">{customers.length} Records</Badge>
                </h1>
                <p className="text-slate-400 text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.2em] mt-1">Global Infrastructure</p>
            </div>
            <div className="hidden md:flex items-center gap-3 w-full md:w-auto">
                <Button variant="outline" onClick={() => setIsFolderDialogOpen(true)} className="w-full sm:w-auto md:flex-none h-11 md:h-9 rounded-xl px-4 font-black text-[10px] gap-2 border-slate-200 bg-white shadow-sm">
                    <FolderPlus className="h-4 w-4 text-primary" /> SEGMENT
                </Button>
                <Button onClick={() => setIsAddDialogOpen(true)} className="w-full sm:w-auto md:flex-none h-11 md:h-9 rounded-xl px-4 font-black text-[10px] gap-2 bg-primary text-white border-none shadow-xl shadow-primary/20">
                    <PlusCircle className="h-4 w-4" /> INTAKE
                </Button>
            </div>
        </div>        {/* FOLDERS / SEGMENTS */}
        <div className="w-full relative overflow-hidden">
            <div 
                className="flex gap-3 md:gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth px-1 md:px-0"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
            >
                <style dangerouslySetInnerHTML={{__html: `div::-webkit-scrollbar { display: none; }`}} />
                
                <button 
                    onClick={() => setSelectedFolderId(null)}
                    className={cn(
                        "flex flex-col justify-between w-[125px] md:w-[160px] h-[80px] md:h-[100px] rounded-2xl p-3 md:p-4 transition-all border shadow-sm snap-start shrink-0",
                        selectedFolderId === null ? "bg-slate-900 border-slate-900 text-white shadow-md md:shadow-xl" : "bg-slate-50/50 border-slate-100 text-slate-900 hover:border-primary/40"
                    )}
                >
                    <Archive className={cn("h-4 w-4", selectedFolderId === null ? "text-primary" : "text-slate-300")} />
                    <div className="text-left mt-auto">
                        <span className="text-[10px] md:text-[11px] font-black block uppercase tracking-tight">Active Pipeline</span>
                        <span className="text-[8px] md:text-[9px] opacity-40 font-bold uppercase">All In-Process</span>
                    </div>
                </button>

                <button 
                    onClick={() => setSelectedFolderId('Special_FollowUp')}
                    className={cn(
                        "flex flex-col justify-between w-[125px] md:w-[160px] h-[80px] md:h-[100px] rounded-2xl p-3 md:p-4 transition-all border shadow-sm snap-start shrink-0",
                        selectedFolderId === 'Special_FollowUp' ? "bg-amber-500 border-none text-white shadow-md md:shadow-xl" : "bg-amber-50/50 border-amber-100 text-amber-900 hover:ring-2 hover:ring-amber-200"
                    )}
                >
                    <Bell className={cn("h-4 w-4", selectedFolderId === 'Special_FollowUp' ? "text-white" : "text-amber-500")} />
                    <div className="text-left mt-auto">
                        <span className="text-[10px] md:text-[11px] font-black block uppercase tracking-tight">Follow-up Alerts</span>
                        <span className="text-[8px] md:text-[9px] opacity-60 font-bold uppercase tracking-widest">Need Attention</span>
                    </div>
                </button>

                <button 
                    onClick={() => setSelectedFolderId('Special_Confirmed')}
                    className={cn(
                        "flex flex-col justify-between w-[125px] md:w-[160px] h-[80px] md:h-[100px] rounded-2xl p-3 md:p-4 transition-all border shadow-sm snap-start shrink-0",
                        selectedFolderId === 'Special_Confirmed' ? "bg-emerald-600 border-none text-white shadow-md md:shadow-xl" : "bg-emerald-50/50 border-emerald-100 text-emerald-900 hover:ring-2 hover:ring-emerald-200"
                    )}
                >
                    <CheckCircle className={cn("h-4 w-4", selectedFolderId === 'Special_Confirmed' ? "text-white" : "text-emerald-500")} />
                    <div className="text-left mt-auto">
                        <span className="text-[10px] md:text-[11px] font-black block uppercase tracking-tight">Confirmed Bank</span>
                        <span className="text-[8px] md:text-[9px] opacity-60 font-bold uppercase tracking-widest">Active Tours</span>
                    </div>
                </button>

                <button 
                    onClick={() => setSelectedFolderId('Special_History')}
                    className={cn(
                        "flex flex-col justify-between w-[125px] md:w-[160px] h-[80px] md:h-[100px] rounded-2xl p-3 md:p-4 transition-all border shadow-sm snap-start shrink-0",
                        selectedFolderId === 'Special_History' ? "bg-slate-500 border-none text-white shadow-md md:shadow-xl" : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                    )}
                >
                    <Archive className={cn("h-4 w-4", selectedFolderId === 'Special_History' ? "text-white" : "text-slate-400")} />
                    <div className="text-left mt-auto">
                        <span className="text-[10px] md:text-[11px] font-black block uppercase tracking-tight">Tour History</span>
                        <span className="text-[8px] md:text-[9px] opacity-60 font-bold uppercase tracking-widest">Completed</span>
                    </div>
                </button>

                {folders.map((folder) => (
                    <div 
                        key={folder.id}
                        className="relative shrink-0 group/folder"
                    >
                        <button 
                            onClick={() => setSelectedFolderId(folder.id)}
                            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('ring-2', 'ring-primary'); }}
                            onDragLeave={(e) => { e.currentTarget.classList.remove('ring-2', 'ring-primary'); }}
                            onDrop={(e) => { e.currentTarget.classList.remove('ring-2', 'ring-primary'); handleDropOnFolder(e, folder.id); }}
                            className={cn(
                                "flex flex-col justify-between w-[130px] md:w-[160px] h-[85px] md:h-[100px] rounded-2xl p-3 md:p-4 transition-all border shadow-sm snap-start text-left",
                                selectedFolderId === folder.id ? "bg-primary border-none text-white shadow-md md:shadow-xl" : "bg-slate-100/50 border-slate-200 text-slate-900 hover:border-primary/40"
                            )}
                        >
                            <Folder className={cn("h-4 w-4", selectedFolderId === folder.id ? "text-white" : "text-primary")} />
                            <div className="mt-auto">
                                <span className="text-[10px] md:text-[11px] font-black block truncate max-w-[90px] uppercase tracking-tight">{folder.name}</span>
                                <span className="text-[8px] md:text-[9px] opacity-40 font-bold uppercase tracking-widest">Segment</span>
                            </div>
                        </button>

                        <div className="absolute top-1.5 right-1.5">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className={cn(
                                        "h-7 w-7 rounded-lg transition-colors", 
                                        selectedFolderId === folder.id ? "text-white/40 hover:text-white hover:bg-white/10" : "text-slate-300 hover:text-primary hover:bg-primary/10"
                                    )}>
                                        <MoreVertical className="h-3.5 w-3.5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48 rounded-2xl border p-1.5 shadow-2xl font-sans">
                                    <DropdownMenuLabel className="text-[10px] font-black text-slate-400 uppercase p-2 tracking-widest">Folder Mgmt</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                        className="rounded-xl gap-3 font-bold py-2.5 px-4 text-xs"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const newName = prompt('Enter new folder name:', folder.name);
                                            if (newName && newName !== folder.name) {
                                                updateCrmFolder(folder.id, { name: newName });
                                                toast({ title: 'Folder Renamed' });
                                            }
                                        }}
                                    >
                                        <Edit className="h-3.5 w-3.5 text-primary" /> Rename Folder
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                        className="rounded-xl gap-3 font-bold py-2.5 px-4 text-xs text-rose-500"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm(`CAUTION: Delete "${folder.name}"? Leads will be unassigned but NOT deleted.`)) {
                                                deleteCrmFolder(folder.id);
                                                if (selectedFolderId === folder.id) setSelectedFolderId(null);
                                                toast({ title: 'Folder Decommissioned', variant: 'destructive' });
                                            }
                                        }}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" /> Delete Folder
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                ))}
            </div>

            {/* CONFIRMED SUB-FILTERS */}
            {selectedFolderId === 'Special_Confirmed' && (
                <div className="flex gap-2 mt-4 animate-in fade-in slide-in-from-top-1">
                    {['All', 'Private', 'Group'].map((type) => (
                        <Button 
                            key={type}
                            variant={confirmedSubFilter === type ? 'default' : 'outline'}
                            onClick={() => setConfirmedSubFilter(type as any)}
                            className={cn(
                                "h-8 rounded-xl text-[9px] font-black uppercase tracking-widest px-4",
                                confirmedSubFilter === type ? "bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 border-none" : "border-emerald-100 text-emerald-700 hover:bg-emerald-50"
                            )}
                        >
                            {type} Tours
                        </Button>
                    ))}
                </div>
            )}
        </div>

        {/* TOOLBAR */}
        <div className="flex flex-col md:flex-row gap-3 md:gap-4 items-center bg-slate-50/50 p-3 md:p-4 rounded-2xl md:rounded-[2.5rem] border border-slate-100 shadow-sm">
            <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                <Input 
                    placeholder="Scan lead ecosystem..."
                    className="pl-11 h-11 md:h-12 rounded-xl md:rounded-2xl bg-white border-slate-200 text-xs md:text-sm font-black shadow-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
                <Select onValueChange={setStatusFilter} value={statusFilter}>
                    <SelectTrigger className="h-12 rounded-2xl w-full md:w-48 bg-white border-slate-200 text-[10px] font-black uppercase tracking-widest px-5 shadow-sm">
                        <SelectValue placeholder="STATUS" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border shadow-2xl p-1 font-sans">
                        <SelectItem value="All" className="text-[10px] font-black uppercase">ALL STAGES</SelectItem>
                        <SelectItem value="New" className="text-[10px] font-black uppercase tracking-tight">NEW</SelectItem>
                        <SelectItem value="Confirmed" className="text-[10px] font-black uppercase tracking-tight text-emerald-600">CONFIRMED</SelectItem>
                        <SelectItem value="Completed" className="text-[10px] font-black uppercase tracking-tight text-slate-500">COMPLETED</SelectItem>
                        <SelectItem value="Lost" className="text-[10px] font-black uppercase tracking-tight text-rose-500">LOST</SelectItem>
                    </SelectContent>
                </Select>
                <div className="flex h-11 md:h-12 bg-white rounded-xl md:rounded-2xl p-1 md:p-1.5 border border-slate-200 shadow-sm">
                    <Button variant="ghost" size="icon" className={cn("h-full w-10 md:w-11 rounded-lg md:rounded-xl", viewMode === 'grid' ? "bg-slate-900 text-white shadow-xl shadow-black/10" : "text-slate-300")} onClick={() => setViewMode('grid')}><Grid className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className={cn("h-full w-10 md:w-11 rounded-lg md:rounded-xl", viewMode === 'row' ? "bg-slate-900 text-white shadow-xl shadow-black/10" : "text-slate-300")} onClick={() => setViewMode('row')}><List className="h-4 w-4" /></Button>
                </div>
            </div>
        </div>

         {/* CONTENT */}
        {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                {isLoading ? <Loader2 className="h-8 w-8 animate-spin mx-auto py-20 text-primary" /> : 
                 filteredCustomers.length > 0 ? filteredCustomers.map(c => <CustomerCard key={c.id} customer={c} isSelected={selectedIds.includes(c.id)} onToggleSelect={toggleSelect} onDragStart={handleDragStart} selectedFolderId={selectedFolderId} />) : 
                 <div className="col-span-full border-2 border-dashed border-slate-200 rounded-[2rem] md:rounded-[3rem] py-16 md:py-24 text-center">
                    <p className="text-slate-300 font-black uppercase tracking-[0.3em] text-[10px]">Registry environment Clear</p>
                 </div>}
            </div>
        ) : (
            <div className="bg-white border border-slate-100 rounded-2xl md:rounded-[2.5rem] overflow-hidden shadow-xl">
                <div className="block md:hidden divide-y divide-slate-50">
                    {filteredCustomers.map((c) => {
                        const theme = getStatusTheme(c.status);
                        return (
                            <div key={c.id} className={cn("p-4 flex flex-col gap-3", theme.bg)}>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <Checkbox checked={selectedIds.includes(c.id)} onCheckedChange={() => toggleSelect(c.id)} className="rounded-md h-5 w-5 border-slate-300" />
                                        <div>
                                            <div className={cn("text-sm font-black leading-none mb-1", theme.text)}>{c.name}</div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[9px] font-bold text-slate-400 uppercase">{c.location}</span>
                                                {(c as any).source && <Badge variant="outline" className="text-[7px] font-black px-1 py-0 border-emerald-100 bg-white text-emerald-800 uppercase">{(c as any).source}</Badge>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="ghost" size="icon" asChild className="h-8 w-8 rounded-lg text-emerald-600 bg-white border border-emerald-100/50 shadow-sm">
                                            <Link href={`https://wa.me/${c.whatsappNumber}`} target="_blank">
                                                <MessageSquare className="h-3.5 w-3.5" />
                                            </Link>
                                        </Button>
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-lg border", c.followUpNeeded ? "bg-primary text-white border-none shadow-md shadow-primary/20" : "text-emerald-200 border-emerald-100 bg-white shadow-sm")}>
                                                    <Sparkles className="h-3.5 w-3.5" />
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="max-w-md w-[95%] rounded-2xl p-0 overflow-y-auto max-h-[90vh] border-none shadow-2xl">
                                                <FollowUpChat customer={c} onNewNote={() => {}} />
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-[10px]">
                                    <div className="flex items-center gap-2">
                                        <span className="font-black text-slate-900">{c.interestedTour}</span>
                                        <span className="text-slate-400 font-bold">{c.whatsappNumber}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <div className={cn("w-1.5 h-1.5 rounded-full", theme.dot)} />
                                        <span className="font-black uppercase text-slate-900 tracking-wider">{c.status}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left font-sans">
                        <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100/50">
                            <tr>
                                <th className="p-6">Profile Descriptor</th>
                                <th className="p-6">Execution Details</th>
                                <th className="p-6">Stage Identity</th>
                                <th className="p-6 text-right">System Ops</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filteredCustomers.map((c, i) => {
                                const theme = getStatusTheme(c.status);
                                return (
                                    <tr key={c.id} className={cn(
                                        "transition-colors group",
                                        i % 2 === 1 ? "bg-white" : theme.bg
                                    )}>
                                        <td className="p-6">
                                            <div className="flex items-center gap-4">
                                                <Checkbox checked={selectedIds.includes(c.id)} onCheckedChange={() => toggleSelect(c.id)} className="rounded-lg h-5 w-5 border-slate-300" />
                                                <div>
                                                    <div className={cn("text-sm font-black leading-none mb-1.5", theme.text)}>{c.name}</div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase">{c.location}</span>
                                                        {(c as any).source && <Badge variant="outline" className="text-[7px] font-black px-1 py-0 border-emerald-100 bg-white text-emerald-800 uppercase trackers-tighter">{(c as any).source}</Badge>}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="text-[11px] font-black text-slate-900 mb-1 leading-tight">{c.interestedTour}</div>
                                            <div className="flex flex-col gap-0.5">
                                                <div className="text-[10px] text-slate-400 font-bold tracking-tight">{c.whatsappNumber}</div>
                                                <div className="text-[9px] text-primary font-black uppercase tracking-tighter">
                                                    {c.members ? `${c.members} Pax` : ''} 
                                                    {c.travelDate ? ` • ${format(c.travelDate instanceof Timestamp ? c.travelDate.toDate() : new Date(c.travelDate), "dd MMM")}` : ''}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center gap-2.5">
                                                <div className={cn("w-2 h-2 rounded-full", theme.dot)} />
                                                <span className="text-[10px] font-black uppercase text-slate-900 tracking-widest">{c.status}</span>
                                            </div>
                                        </td>
                                        <td className="p-6 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button variant="ghost" size="icon" asChild className="h-9 w-9 rounded-xl hover:bg-emerald-500 hover:text-white text-emerald-600 bg-white border border-emerald-100/50 shadow-sm transition-all">
                                                    <Link href={`https://wa.me/${c.whatsappNumber}`} target="_blank">
                                                        <MessageSquare className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className={cn("h-9 w-9 rounded-xl border", c.followUpNeeded ? "bg-primary text-white border-none shadow-md shadow-primary/20" : "text-emerald-200 border-emerald-100 bg-white shadow-sm")}>
                                                            <Sparkles className="h-4 w-4" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent className="max-w-md w-[95%] rounded-2xl p-0 overflow-y-auto max-h-[90vh] border-none shadow-2xl">
                                                        <FollowUpChat customer={c} onNewNote={() => {}} />
                                                    </DialogContent>
                                                </Dialog>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        )}

        {/* MOVE CONFIRMATION DIALOG */}
        <AlertDialog open={!!isMovePending} onOpenChange={(open: boolean) => !open && setIsMovePending(null)}>
            <AlertDialogContent className="rounded-[3rem] border-none shadow-2xl p-8">
                <AlertDialogHeader>
                    <AlertDialogTitle className="font-black text-2xl text-slate-900 tracking-tighter mb-2">Systems Directive</AlertDialogTitle>
                    <AlertDialogDescription className="font-bold text-slate-500 text-sm leading-relaxed">
                        Transitioning <span className="bg-emerald-50 text-primary px-2 py-0.5 rounded-lg">{isMovePending?.ids.length}</span> lead record(s) to the following commercial infrastructure segment: <span className="text-black font-black uppercase underline decoration-primary decoration-2 underline-offset-4">{folders.find(f => f.id === isMovePending?.folderId)?.name}</span>.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="mt-8 gap-3">
                    <AlertDialogCancel className="rounded-2xl border-none font-black text-[10px] uppercase tracking-widest h-12 hover:bg-slate-100">Abort Command</AlertDialogCancel>
                    <AlertDialogAction onClick={confirmMove} className="rounded-2xl bg-black text-white hover:bg-slate-900 border-none font-black text-[10px] uppercase tracking-widest h-12 px-8 shadow-xl">Confirm Command</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        {/* MULTI_SELECT_BAR */}
        {selectedIds.length > 0 && (
            <div className="fixed bottom-24 lg:bottom-10 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-5 w-[90%] md:w-auto">
                <Card className="bg-slate-900 border-none shadow-[0_20px_60px_rgba(0,0,0,0.6)] rounded-2xl md:rounded-[2.5rem] p-2 md:p-3 flex items-center justify-between md:justify-start gap-2 md:gap-6 ring-4 ring-primary/20">
                    <div className="pl-3 md:pl-6 flex items-center gap-2 md:gap-4 text-white">
                        <div className="h-8 w-8 md:h-9 md:w-9 bg-primary rounded-lg md:rounded-xl flex items-center justify-center text-[11px] md:text-[13px] font-black">{selectedIds.length}</div>
                        <span className="hidden sm:block text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Batch Active</span>
                    </div>
                    <div className="hidden md:block h-10 w-px bg-white/10" />
                    <div className="flex items-center gap-1 md:gap-2 mr-1 md:mr-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-10 md:h-12 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black text-white hover:bg-white/10 gap-2 md:gap-3 px-3 md:px-6 uppercase tracking-widest">
                                    <FolderPlus className="h-4 w-4 md:h-5 md:w-5 text-emerald-400" /> MIGRATE
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56 rounded-2xl border p-2 shadow-2xl mt-2 font-sans">
                                {folders.map(f => (
                                    <DropdownMenuItem key={f.id} onClick={() => setIsMovePending({ ids: selectedIds, folderId: f.id })} className="rounded-xl font-black text-[9px] md:text-[10px] py-3 px-4 uppercase tracking-tighter">
                                        {f.name}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-10 md:h-12 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black text-rose-500 hover:bg-rose-500/10 gap-2 md:gap-3 px-3 md:px-6 uppercase tracking-widest"
                            onClick={async () => {
                                if (confirm(`Purge ${selectedIds.length} records permanently?`)) {
                                    await Promise.all(selectedIds.map(id => deleteCustomer(id)));
                                    setSelectedIds([]);
                                    toast({ title: "Purge Verified" });
                                }
                            }}
                        >
                            <Trash2 className="h-4 w-4 md:h-5 md:w-5" /> PURGE
                        </Button>
                        <button className="text-[8px] md:text-[9px] font-black text-white/30 hover:text-white px-3 md:px-5 uppercase tracking-widest transition-colors" onClick={() => setSelectedIds([])}>Dismiss</button>
                    </div>
                </Card>
            </div>
        )}

        {/* FOLDER CREATION */}
        <Dialog open={isFolderDialogOpen} onOpenChange={setIsFolderDialogOpen}>
            <DialogContent className="max-w-md w-[95%] rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 border-none shadow-2xl overflow-hidden">
                <DialogHeader className="mb-4 md:mb-6">
                    <DialogTitle className="text-2xl md:text-3xl font-black tracking-tighter text-slate-950">Initialize Pipeline Branch</DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 pl-1">Segment Identity</label>
                        <Input 
                            value={newFolderName}
                            onChange={(e) => setNewFolderName(e.target.value)}
                            placeholder="e.g. Europe Winter Expedition"
                            className="rounded-2xl h-14 text-sm font-black border-slate-100 shadow-sm focus:ring-primary"
                        />
                    </div>
                    <Button onClick={handleCreateFolder} className="w-full h-14 rounded-2xl bg-black text-white hover:bg-slate-900 border-none font-black text-[11px] uppercase tracking-widest shadow-xl">
                        Commit Branch
                    </Button>
                </div>
            </DialogContent>
        </Dialog>

        {/* MOBILE STICKY ACTIONS */}
        <div className="md:hidden fixed bottom-[64px] left-0 right-0 z-40 px-4 py-3 bg-gradient-to-t from-white via-white to-transparent max-w-[100vw] overflow-hidden">
            <div className="flex gap-2 max-w-full mx-auto">
                <Button 
                    variant="outline" 
                    onClick={() => setIsFolderDialogOpen(true)} 
                    className="flex-1 h-12 rounded-2xl font-black text-[11px] gap-2 border-slate-200 bg-white shadow-lg shadow-black/5"
                >
                    <FolderPlus className="h-4 w-4 text-primary" /> CREATE FOLDER
                </Button>
                <Button 
                    onClick={() => setIsAddDialogOpen(true)} 
                    className="flex-[1.5] h-12 rounded-2xl font-black text-[11px] gap-2 bg-primary text-white border-none shadow-xl shadow-primary/20"
                >
                    <PlusCircle className="h-4 w-4" /> ADD NEW LEAD
                </Button>
            </div>
        </div>

        {/* LEAD REGISTRATION */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogContent className="max-w-xl w-[95%] rounded-[2.5rem] p-4 md:p-10 border-none shadow-2xl overflow-y-auto max-h-[90vh]">
                <DialogHeader className="mb-4 md:mb-6 px-1">
                    <DialogTitle className="text-3xl md:text-4xl font-black tracking-tighter text-slate-900 leading-none">Intake Protocol</DialogTitle>
                    <p className="text-slate-400 text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] mt-2 md:mt-3">Establishing New Lead Infrastructure</p>
                </DialogHeader>
                <div className="px-1">
                    <CustomerForm onSave={() => setIsAddDialogOpen(false)} />
                </div>
            </DialogContent>
        </Dialog>

        <div className="lg:hidden"><CrmBottomNavigation /></div>
      </main>
    </div>
  );
}
