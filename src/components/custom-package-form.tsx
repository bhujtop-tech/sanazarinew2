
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
import { CalendarIcon } from 'lucide-react';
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
import { Loader2 } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(3, {
    message: 'Name must be at least 3 characters.',
  }),
  whatsappNumber: z.string().min(10, {
    message: 'Please enter a valid WhatsApp number.',
  }),
  destination: z.string().min(3, {
    message: 'Destination must be at least 3 characters.',
  }),
  travelDate: z.date({
    required_error: 'A date of travel is required.',
  }),
  days: z.coerce.number().min(1, { message: 'Must be at least 1 day.' }),
  nights: z.coerce.number().min(1, { message: 'Must be at least 1 night.' }),
  adults: z.coerce.number().min(1, { message: 'At least 1 adult is required.' }),
  children: z.coerce.number().min(0).optional(),
  hotelType: z.string().optional(),
  cabType: z.string().optional(),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function CustomPackageForm() {
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { toast } = useToast();
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      destination: '',
      days: 1,
      nights: 1,
      adults: 1,
      children: 0,
      hotelType: '2star',
      cabType: 'sedan',
      requirements: '',
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
        logAnalyticsEvent('form_submit_custom_package', {
            destination: values.destination,
            days: values.days,
            adults: values.adults,
            hotel_type: values.hotelType,
        });

        // 1. SAVE LEAD TO FIRESTORE BEFORE WHATSAPP
        await saveLead({
            name: values.name,
            phone: values.whatsappNumber,
            location: values.destination,
            pax: values.adults + (values.children || 0),
            days: values.days,
            category: values.hotelType || '2star',
            interests: [values.cabType || 'sedan'],
            source: 'custom_package' as const,
            notes: (values.requirements || '') + ` (Adults: ${values.adults}, Kids: ${values.children})`,
        });

        const formattedDate = format(values.travelDate, 'P');
        
        const message = `
🌟 *NEW CUSTOM TOUR PACKAGE INQUIRY - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🗺️ *Custom Itinerary Preferences:*
• *Destination:* 📍 ${values.destination}
• *Travel Date:* 📅 ${formattedDate}
• *Duration:* ⏱️ ${values.days} Days / ${values.nights} Nights
• *Hotel Preference:* ⭐ ${values.hotelType}
• *Cab Type:* 🚗 ${values.cabType}

👥 *Group Composition:*
• *Adults:* ${values.adults}
• *Children:* ${values.children || 0}

✏️ *Special Requirements:*
${values.requirements || 'None'}

-------------------------------------------
Please design a customized tour package itinerary and share pricing. Thank you! 🙏
        `;

        const whatsappUrl = `https://wa.me/916355135992?text=${encodeURIComponent(message.trim())}`;
        window.open(whatsappUrl, '_blank');
        
        toast({
            title: 'Lead Captured',
            description: 'Your request has been saved. Opening WhatsApp...',
        });
    } catch (error) {
        console.error("Lead save error:", error);
        toast({
            title: 'Error',
            description: 'Failed to capture lead. Please try again.',
            variant: 'destructive',
        });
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
                <Input placeholder="Enter your name" {...field} />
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
                <Input type="tel" placeholder="Enter your WhatsApp number" {...field} />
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
              <FormLabel>Destination</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Kashmir, Goa, Manali" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="travelDate"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Travel Date</FormLabel>
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={'outline'}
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
                        setIsCalendarOpen(false);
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

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="days"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Days</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nights"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nights</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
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
                  <Input type="number" {...field} />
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
                  <Input type="number" {...field} />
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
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
          name="cabType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cab Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  placeholder="e.g., Need a wheelchair accessible hotel, interested in adventure sports, etc."
                  {...field}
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
                    Saving Your Request...
                </>
             ) : (
                'Get a Personalized Quote'
             )}
        </Button>
      </form>
    </Form>
  );
}
