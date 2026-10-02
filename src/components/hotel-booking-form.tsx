
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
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
  location: z.string().min(3, {
    message: 'Location must be at least 3 characters.',
  }),
  checkInDate: z.date({
    required_error: 'A check-in date is required.',
  }),
  checkOutDate: z.date({
    required_error: 'A check-out date is required.',
  }),
  adults: z.coerce.number().min(1, { message: 'At least 1 adult is required.' }),
  children: z.coerce.number().min(0).optional(),
  hotelType: z.string().optional(),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function HotelBookingForm() {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isCheckInCalendarOpen, setIsCheckInCalendarOpen] = React.useState(false);
  const [isCheckOutCalendarOpen, setIsCheckOutCalendarOpen] = React.useState(false);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      location: '',
      adults: 1,
      children: 0,
      hotelType: '2star',
      requirements: '',
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
        logAnalyticsEvent('form_submit_hotel_book', {
            location: values.location,
            hotel_type: values.hotelType,
        });

        // 1. SAVE TO CRM
        await saveLead({
            name: values.name,
            phone: values.whatsappNumber,
            location: values.location,
            pax: values.adults + (values.children || 0),
            days: 0,
            category: 'Hotel Only',
            interests: [values.hotelType || '2star'],
            source: 'hotel_booking',
            notes: (values.requirements || '') + ` (Check-in: ${format(values.checkInDate, 'P')}, Check-out: ${format(values.checkOutDate, 'P')})`,
        });

        const formattedCheckIn = format(values.checkInDate, 'P');
        const formattedCheckOut = format(values.checkOutDate, 'P');
        
        const message = `
🌟 *NEW HOTEL INQUIRY - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🏨 *Hotel & Stay Preferences:*
• *Destination:* 📍 ${values.location}
• *Check-in Date:* 📅 ${formattedCheckIn}
• *Check-out Date:* 📅 ${formattedCheckOut}
• *Hotel Category:* ⭐ ${values.hotelType}

👥 *Guests:*
• *Adults:* ${values.adults}
• *Children:* ${values.children || 0}

✏️ *Special Requirements / Notes:*
${values.requirements || 'None'}

-------------------------------------------
Please check availability and share a custom quote. Thank you! 🙏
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

        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>City or Location</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Srinagar, Manali" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="checkInDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Check-in</FormLabel>
                <Popover open={isCheckInCalendarOpen} onOpenChange={setIsCheckInCalendarOpen}>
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
                          if (date) field.onChange(date);
                          setIsCheckInCalendarOpen(false);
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
            name="checkOutDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Check-out</FormLabel>
                <Popover open={isCheckOutCalendarOpen} onOpenChange={setIsCheckOutCalendarOpen}>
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
                          if (date) field.onChange(date);
                          setIsCheckOutCalendarOpen(false);
                      }}
                      disabled={(date) => date < new Date() || (form.getValues().checkInDate && date < form.getValues().checkInDate)}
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
            name="adults"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adults</FormLabel>
                <FormControl>
                  <Input type="number" {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="children"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Children</FormLabel>
                <FormControl>
                  <Input type="number" {...field} disabled={isSubmitting} />
                </FormControl>
                <FormDescription className="text-xs">
                  (Age &gt; 5)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="hotelType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Hotel Preference</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select hotel type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="2star">2 Star</SelectItem>
                  <SelectItem value="3star">3 Star</SelectItem>
                  <SelectItem value="4star">4 Star</SelectItem>
                  <SelectItem value="5star">5 Star</SelectItem>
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
                  placeholder="e.g., Need a room with a view, special requests etc."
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
                 'Find Best Hotels'
             )}
        </Button>
      </form>
    </Form>
  );
}
