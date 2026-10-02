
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
  pickup: z.string().min(3, { message: 'Pickup location is required.' }),
  destination: z.string().min(3, { message: 'Destination is required.' }),
  journeyDate: z.date({
    required_error: 'A journey date is required.',
  }),
  arrivalDate: z.date({
    required_error: 'An arrival date is required.',
  }),
  busCapacity: z.string({
    required_error: 'Please select a bus capacity.',
  }),
  totalMembers: z.coerce.number().min(1, { message: 'Group must have at least 1 member.' }),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function BusBookingForm() {
  const [isJourneyCalendarOpen, setIsJourneyCalendarOpen] = React.useState(false);
  const [isArrivalCalendarOpen, setIsArrivalCalendarOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      pickup: '',
      destination: '',
      busCapacity: '25 Seater',
      totalMembers: 25,
      requirements: '',
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
        logAnalyticsEvent('form_submit_bus_rent', {
            bus_capacity: values.busCapacity,
            pickup: values.pickup,
            destination: values.destination,
            total_members: values.totalMembers,
        });

        // 1. SAVE TO CRM
        await saveLead({
            name: values.name,
            phone: values.whatsappNumber,
            location: `${values.pickup} to ${values.destination}`,
            pax: values.totalMembers,
            days: 0,
            category: 'Bus Rental',
            interests: [values.busCapacity],
            source: 'app',
            notes: (values.requirements || '') + ` (Capacity: ${values.busCapacity}, Journey: ${format(values.journeyDate, 'P')})`,
        });

        const formattedJourneyDate = format(values.journeyDate, 'P');
        const formattedArrivalDate = format(values.arrivalDate, 'P');
        
        const message = `
🌟 *NEW BUS RENTAL INQUIRY - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🚌 *Rental & Route Preferences:*
• *Pickup Point:* 📍 ${values.pickup}
• *Destination Point:* 🏁 ${values.destination}
• *Journey Start Date:* 📅 ${formattedJourneyDate}
• *Journey Return Date:* 📅 ${formattedArrivalDate}
• *Bus Capacity Selection:* 🚍 ${values.busCapacity}
• *Group Size (Pax):* 👥 ${values.totalMembers} Passengers

✏️ *Special Requirements / Route Stops:*
${values.requirements || 'None'}

-------------------------------------------
Please check bus availability and share rental pricing. Thank you! 🙏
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
              name="pickup"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pick Up</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Bhuj" {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="destination"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To Destination</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Mandvi" {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="grid grid-cols-2 gap-4">
            <FormField
                control={form.control}
                name="journeyDate"
                render={({ field }) => (
                    <FormItem className="flex flex-col">
                    <FormLabel>Journey Date</FormLabel>
                    <Popover open={isJourneyCalendarOpen} onOpenChange={setIsJourneyCalendarOpen}>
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
                                setIsJourneyCalendarOpen(false);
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
                name="arrivalDate"
                render={({ field }) => (
                    <FormItem className="flex flex-col">
                    <FormLabel>Arrival Date</FormLabel>
                    <Popover open={isArrivalCalendarOpen} onOpenChange={setIsArrivalCalendarOpen}>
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
                                setIsArrivalCalendarOpen(false);
                            }}
                            disabled={(date) => date < new Date() || (form.getValues().journeyDate && date < form.getValues().journeyDate)}
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                    <FormMessage />
                    </FormItem>
                )}
            />
        </div>
        <div className="grid grid-cols-2 gap-4">
        <FormField
            control={form.control}
            name="busCapacity"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Bus Capacity</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Select bus capacity" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        <SelectItem value="25 Seater">25 Seater</SelectItem>
                        <SelectItem value="32 Sleeper">32 Sleeper</SelectItem>
                        <SelectItem value="36 Sleeper">36 Sleeper</SelectItem>
                        <SelectItem value="40 Sleeper">40 Sleeper</SelectItem>
                        <SelectItem value="50 Seater">50 Seater</SelectItem>
                        <SelectItem value="56 Seater">56 Seater</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
        />
        
         <FormField
            control={form.control}
            name="totalMembers"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Total Members</FormLabel>
                <FormControl>
                <Input type="number" placeholder="e.g., 40, 50" {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />
        </div>
        <FormField
          control={form.control}
          name="requirements"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Special Requirements</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g., specific route, stops, etc."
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
                'Request to Rent Bus'
            )}
        </Button>
      </form>
    </Form>
  );
}
