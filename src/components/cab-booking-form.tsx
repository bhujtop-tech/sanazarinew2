
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from './ui/textarea';
import { logAnalyticsEvent } from '@/lib/analytics';
import React from 'react';
import { saveLead } from '@/lib/firebase/leads';
import { useToast } from '@/hooks/use-toast';

const formSchema = z.object({
  name: z.string().min(3, {
    message: 'Name must be at least 3 characters.',
  }),
  whatsappNumber: z.string().min(10, {
    message: 'Please enter a valid WhatsApp number.',
  }),
  fromLocation: z.string().min(3, { message: 'Please enter a pickup location.' }),
  toLocation: z.string().min(3, { message: 'Please enter a drop-off location.' }),
  pickupDate: z.date({
    required_error: 'A pickup date is required.',
  }),
  dropoffDate: z.date({
    required_error: 'A drop-off date is required.',
  }),
  cabType: z.string({
    required_error: 'Please select a cab type.',
  }),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function CabBookingForm() {
  const [isPickupCalendarOpen, setIsPickupCalendarOpen] = React.useState(false);
  const [isDropoffCalendarOpen, setIsDropoffCalendarOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      fromLocation: '',
      toLocation: '',
      cabType: 'sedan',
      requirements: '',
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
        logAnalyticsEvent('form_submit_cab_book', {
            cab_type: values.cabType,
        });

        // 1. SAVE TO CRM
        await saveLead({
            name: values.name,
            phone: values.whatsappNumber,
            location: `${values.fromLocation} to ${values.toLocation}`,
            pax: 0,
            days: 0,
            category: 'Cab Only',
            interests: [values.cabType],
            source: 'cab_booking',
            notes: (values.requirements || '') + ` (Pickup: ${format(values.pickupDate, 'P')}, Drop: ${format(values.dropoffDate, 'P')})`,
        });

        const formattedPickupDate = format(values.pickupDate, 'P');
        const formattedDropoffDate = format(values.dropoffDate, 'P');
        
        const message = `
🌟 *NEW CAB BOOKING REQUEST - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🚕 *Journey Details:*
• *Pickup Location:* 📍 ${values.fromLocation}
• *Drop-off Location:* 🏁 ${values.toLocation}
• *Pickup Date:* 📅 ${formattedPickupDate}
• *Drop-off Date:* 📅 ${formattedDropoffDate}
• *Vehicle Category:* 🚗 ${values.cabType}

✏️ *Special Requirements / Instructions:*
${values.requirements || 'None'}

-------------------------------------------
Please check driver/cab availability and share the quote. Thank you! 🙏
        `;

        const whatsappUrl = `https://wa.me/916355135992?text=${encodeURIComponent(message.trim())}`;
        window.open(whatsappUrl, '_blank');
        
        toast({ title: "Inquiry Saved", description: "Lead captured. Opening WhatsApp..." });
    } catch (e) {
        toast({ title: "Error", variant: "destructive", description: "Failed to save inquiry." });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter your name" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="whatsappNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>WhatsApp Number</FormLabel>
              <FormControl>
                <Input type="tel" placeholder="Enter your WhatsApp number" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
           <FormField
              control={form.control}
              name="fromLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>From Location</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Bhuj" {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="toLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To Location</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Ahmedabad" {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="pickupDate"
            render={({ field }) => (
                <FormItem className="flex flex-col">
                <FormLabel>Pickup Date</FormLabel>
                <Popover open={isPickupCalendarOpen} onOpenChange={setIsPickupCalendarOpen}>
                    <PopoverTrigger asChild>
                    <FormControl>
                        <Button
                        variant={'outline'}
                        disabled={isSubmitting}
                        className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                        )}
                        >
                        {field.value ? (
                            format(field.value, 'P')
                        ) : (
                            <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                    </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                            if(date) field.onChange(date);
                            setIsPickupCalendarOpen(false);
                        }}
                        disabled={(date) => date < new Date()}
                        initialFocus
                    />
                    </PopoverContent>
                </Popover>
                <FormMessage />
                </FormItem>
            )}
            />
            <FormField
            control={form.control}
            name="dropoffDate"
            render={({ field }) => (
                <FormItem className="flex flex-col">
                <FormLabel>Drop-off Date</FormLabel>
                <Popover open={isDropoffCalendarOpen} onOpenChange={setIsDropoffCalendarOpen}>
                    <PopoverTrigger asChild>
                    <FormControl>
                        <Button
                        variant={'outline'}
                        disabled={isSubmitting}
                        className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                        )}
                        >
                        {field.value ? (
                            format(field.value, 'P')
                        ) : (
                            <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                    </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                            if(date) field.onChange(date);
                            setIsDropoffCalendarOpen(false);
                        }}
                        disabled={(date) => date < new Date() || (form.getValues().pickupDate && date < form.getValues().pickupDate)}
                        initialFocus
                    />
                    </PopoverContent>
                </Popover>
                <FormMessage />
                </FormItem>
            )}
            />
        </div>
        
        <FormField
          control={form.control}
          name="cabType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cab Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select cab type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="sedan">Sedan (4 Seater)</SelectItem>
                  <SelectItem value="suv">SUV (6-7 Seater)</SelectItem>
                  <SelectItem value="tempo">Tempo Traveller</SelectItem>
                  <SelectItem value="luxury">Luxury Car</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="requirements"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Specific Requirements</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g., specific places to visit, special requests, etc."
                  {...field}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full h-11 rounded-xl font-bold" disabled={isSubmitting}>
            {isSubmitting ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Please wait...
                </>
            ) : (
                'Confirm Cab Booking'
            )}
        </Button>
      </form>
    </Form>
  );
}
