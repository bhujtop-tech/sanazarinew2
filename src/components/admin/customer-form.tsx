
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addCustomer, updateCustomer, Customer, addFollowUp } from '@/lib/firebase/crm';
import { CalendarIcon, Loader2, User, Phone, MapPin, Map, Users, Calendar as CalendarIconLucide, Info, Heart, IndianRupee, Share2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Timestamp } from 'firebase/firestore';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  whatsappNumber: z.string().min(10, { message: 'Please enter a valid number.' }),
  location: z.string().min(2, { message: 'Location is required.' }),
  interestedTour: z.string().min(3, { message: 'Tour name is required.' }),
  interestLevel: z.enum(['Low', 'Mid', 'High']),
  travelDate: z.date().optional().nullable(),
  travelMode: z.enum(['Group', 'Private', 'Train', 'Flight']),
  members: z.string().min(1, { message: 'Number of members is required.' }),
  status: z.enum(['New', 'Contacted', 'Converted', 'Lost', 'Confirmed', 'Completed']),
  followUpNeeded: z.enum(['Yes', 'No']),
  tripType: z.enum(['Family', 'Honeymoon', 'Friends', 'Corporate', 'Solo']),
  budget: z.string().optional(),
  source: z.enum(['Instagram', 'Google', 'WhatsApp', 'Facebook', 'Referral', 'Other']),
  newFollowUpNote: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CustomerFormProps {
    initialData?: Customer;
    onSave: () => void;
}

export default function CustomerForm({ initialData, onSave }: CustomerFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false);
  
  const latestFollowUpNote = React.useMemo(() => {
    if (!initialData?.followUps || initialData.followUps.length === 0) {
      return '';
    }
    return initialData.followUps[initialData.followUps.length - 1].note;
  }, [initialData?.followUps]);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      whatsappNumber: initialData?.whatsappNumber || '',
      location: initialData?.location || '',
      interestedTour: initialData?.interestedTour || '',
      interestLevel: initialData?.interestLevel || 'Mid',
      travelDate: initialData?.travelDate ? (initialData.travelDate as Timestamp).toDate() : null,
      travelMode: initialData?.travelMode || 'Group',
      members: initialData?.members || '',
      status: initialData?.status || 'New',
      followUpNeeded: initialData?.followUpNeeded ? 'Yes' : 'No',
      tripType: (initialData as any)?.tripType || 'Family',
      budget: (initialData as any)?.budget || '',
      source: (initialData as any)?.source || 'WhatsApp',
      newFollowUpNote: latestFollowUpNote,
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    const customerDataToSave = {
      name: values.name,
      whatsappNumber: values.whatsappNumber,
      location: values.location,
      interestedTour: values.interestedTour,
      interestLevel: values.interestLevel,
      travelDate: values.travelDate || null,
      travelMode: values.travelMode,
      members: values.members,
      status: values.status,
      followUpNeeded: values.followUpNeeded === 'Yes',
      tripType: values.tripType,
      budget: values.budget,
      source: values.source,
    };

    try {
      if (initialData?.id) {
        await updateCustomer(initialData.id, customerDataToSave as any);
        if (values.newFollowUpNote && values.newFollowUpNote !== latestFollowUpNote) {
            await addFollowUp(initialData.id, values.newFollowUpNote);
        }
        toast({ title: 'Lead Updated' });
      } else {
        const newCustomerId = await addCustomer(customerDataToSave as any);
        if (values.newFollowUpNote) {
          await addFollowUp(newCustomerId, values.newFollowUpNote);
        }
        toast({ title: 'New Lead Generated' });
      }
      onSave();
    } catch (error) {
      toast({ title: 'Error', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-1">
        
        {/* SECTION 1: PERSONAL & CONTACT */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-2 border-b border-slate-50">
            <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><User className="h-3 w-3 text-primary" /> Name</FormLabel>
                        <FormControl>
                            <Input placeholder="Full Name" {...field} className="h-9 text-xs font-bold border-slate-100 rounded-lg bg-slate-50/50" />
                        </FormControl>
                        <FormMessage className="text-[10px]" />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="whatsappNumber"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Phone className="h-3 w-3 text-primary" /> WhatsApp</FormLabel>
                        <FormControl>
                            <Input type="tel" placeholder="91xxxx" {...field} className="h-9 text-xs font-bold border-slate-100 rounded-lg bg-slate-50/50" />
                        </FormControl>
                        <FormMessage className="text-[10px]" />
                    </FormItem>
                )}
            />
        </div>

        {/* SECTION 2: TRIP ESSENTIALS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField
                control={form.control}
                name="interestedTour"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><MapPin className="h-3 w-3 text-primary" /> Destination</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. Kashmir" {...field} className="h-9 text-xs font-bold border-slate-100 rounded-lg" />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="tripType"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Heart className="h-3 w-3 text-rose-500" /> Trip Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger className="h-9 text-xs bg-white font-bold rounded-lg border-slate-100">
                                    <SelectValue placeholder="Trip Type" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Family" className="text-xs font-bold">Family</SelectItem>
                                <SelectItem value="Honeymoon" className="text-xs font-bold text-rose-600">Honeymoon</SelectItem>
                                <SelectItem value="Friends" className="text-xs font-bold">Friends</SelectItem>
                                <SelectItem value="Corporate" className="text-xs font-bold">Corporate</SelectItem>
                                <SelectItem value="Solo" className="text-xs font-bold">Solo</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
             <FormField
                control={form.control}
                name="travelMode"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Users className="h-3 w-3 text-primary" /> Travel Mode</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger className="h-9 text-xs bg-white font-bold rounded-lg border-slate-100">
                                    <SelectValue placeholder="Mode" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Group" className="text-xs font-bold">Group</SelectItem>
                                <SelectItem value="Private" className="text-xs font-bold">Private</SelectItem>
                                <SelectItem value="Train" className="text-xs font-bold">Train</SelectItem>
                                <SelectItem value="Flight" className="text-xs font-bold">Flight</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="travelDate"
                render={({ field }) => (
                    <FormItem className="flex flex-col space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><CalendarIconLucide className="h-3 w-3 text-primary" /> Travel Date</FormLabel>
                        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                    variant={'outline'}
                                    className={cn(
                                        'h-9 w-full pl-3 text-left text-xs font-bold bg-white rounded-lg border-slate-100',
                                        !field.value && 'text-muted-foreground'
                                    )}
                                >
                                {field.value ? format(field.value, 'dd MMM yyyy') : <span>Pick Date</span>}
                                <CalendarIcon className="ml-auto h-3 w-3 opacity-40 text-primary" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={field.value || undefined}
                                onSelect={(date) => {
                                    field.onChange(date);
                                    setIsCalendarOpen(false);
                                }}
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                    </FormItem>
                )}
            />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-2 border-b border-slate-50">
             <FormField
                control={form.control}
                name="members"
                render={({ field }) => (
                <FormItem className="space-y-1">
                    <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Users className="h-3 w-3 text-primary" /> Pax Count</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g. 4" {...field} className="h-9 text-xs font-bold border-slate-100 rounded-lg" />
                    </FormControl>
                </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                <FormItem className="space-y-1">
                    <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Map className="h-3 w-3 text-primary" /> City/Village</FormLabel>
                    <FormControl>
                        <Input placeholder="Location" {...field} className="h-9 text-xs font-bold border-slate-100 rounded-lg" />
                    </FormControl>
                </FormItem>
                )}
            />
        </div>

        {/* SECTION 3: MARKETING & STATUS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
             <FormField
                control={form.control}
                name="budget"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><IndianRupee className="h-3 w-3 text-emerald-600" /> Approx Budget</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. 50,000" {...field} className="h-9 text-xs font-bold border-emerald-100 rounded-lg bg-emerald-50/20" />
                        </FormControl>
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="source"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Share2 className="h-3 w-3 text-indigo-500" /> Inquiry Source</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger className="h-9 text-xs bg-white font-bold rounded-lg border-indigo-100">
                                    <SelectValue placeholder="Source" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Instagram" className="text-xs font-bold text-pink-600">Instagram</SelectItem>
                                <SelectItem value="Google" className="text-xs font-bold text-blue-600">Google</SelectItem>
                                <SelectItem value="WhatsApp" className="text-xs font-bold text-emerald-600">WhatsApp</SelectItem>
                                <SelectItem value="Facebook" className="text-xs font-bold text-indigo-600">Facebook</SelectItem>
                                <SelectItem value="Referral" className="text-xs font-bold text-amber-600">Referral</SelectItem>
                                <SelectItem value="Other" className="text-xs font-bold">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                )}
            />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
             <FormField
                control={form.control}
                name="interestLevel"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Info className="h-3 w-3 text-primary" /> Interest</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger className="h-9 text-xs bg-white font-bold rounded-lg">
                                    <SelectValue placeholder="Interest" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Low" className="text-xs font-bold">Low</SelectItem>
                                <SelectItem value="Mid" className="text-xs font-bold text-emerald-600">Mid</SelectItem>
                                <SelectItem value="High" className="text-xs font-bold text-red-600">High</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormItem>
                )}
            />
             <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                    <FormItem className="space-y-1">
                    <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Master Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger className="h-9 text-xs bg-black text-white font-bold rounded-lg border-none">
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="New" className="text-xs font-bold">New</SelectItem>
                            <SelectItem value="Contacted" className="text-xs font-bold">Contacted</SelectItem>
                            <SelectItem value="Converted" className="text-xs font-bold">Converted</SelectItem>
                            <SelectItem value="Confirmed" className="text-xs font-bold text-emerald-600">Confirmed</SelectItem>
                            <SelectItem value="Completed" className="text-xs font-bold text-slate-500">Completed</SelectItem>
                            <SelectItem value="Lost" className="text-xs font-bold text-red-600">Lost</SelectItem>
                        </SelectContent>
                    </Select>
                    </FormItem>
                )}
            />
        </div>

        <div className="grid grid-cols-1 gap-3 pt-2">
            <FormField
                    control={form.control}
                    name="followUpNeeded"
                    render={({ field }) => (
                        <FormItem className="flex items-center justify-between bg-slate-50 p-2 rounded-xl">
                            <FormLabel className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Follow-Up Alert?</FormLabel>
                            <FormControl>
                                <RadioGroup
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                    className="flex items-center space-x-4"
                                >
                                    <div className="flex items-center space-x-1.5">
                                        <RadioGroupItem value="Yes" id="r-yes" className="h-3.5 w-3.5" />
                                        <Label htmlFor="r-yes" className="font-bold text-[10px] cursor-pointer">YES</Label>
                                    </div>
                                    <div className="flex items-center space-x-1.5">
                                        <RadioGroupItem value="No" id="r-no" className="h-3.5 w-3.5" />
                                        <Label htmlFor="r-no" className="font-bold text-[10px] cursor-pointer text-slate-400">NO</Label>
                                    </div>
                                </RadioGroup>
                            </FormControl>
                        </FormItem>
                    )}
                />
            <FormField
                control={form.control}
                name="newFollowUpNote"
                render={({ field }) => (
                <FormItem className="space-y-1">
                    <FormLabel className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Admin Remarks / Latest Update</FormLabel>
                    <FormControl>
                        <Textarea placeholder="Write something..." {...field} className="min-h-[50px] text-xs font-bold resize-none focus-visible:ring-emerald-500 rounded-xl" />
                    </FormControl>
                </FormItem>
                )}
            />
        </div>

        <Button type="submit" className="w-full h-11 text-[11px] font-black uppercase tracking-[0.2em] bg-primary text-white shadow-2xl hover:bg-black rounded-xl transition-all" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Update Pipeline Record' : 'Commit New Lead')}
        </Button>
      </form>
    </Form>
  );
}
