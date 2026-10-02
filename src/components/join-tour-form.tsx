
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
  adults: z.coerce.number().min(1, { message: 'At least 1 adult is required.' }),
  children: z.coerce.number().min(0).optional(),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface JoinTourFormProps {
  tourName: string;
  totalSeats: number;
  bookedSeats: number;
}

export default function JoinTourForm({ tourName, totalSeats, bookedSeats }: JoinTourFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { toast } = useToast();
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      adults: 1,
      children: 0,
      requirements: '',
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
        logAnalyticsEvent('form_submit_join_tour', {
            tour_name: tourName,
            adults: values.adults,
        });

        // 1. SAVE LEAD TO CRM
        await saveLead({
            name: values.name,
            phone: values.whatsappNumber,
            location: tourName, // Use tour name as location for upcoming tour inquiries
            pax: values.adults + (values.children || 0),
            days: 0,
            category: 'Group Tour',
            interests: [tourName],
            source: 'app',
            notes: (values.requirements || '') + ` (Adults: ${values.adults}, Kids: ${values.children}) [Request to Join: ${tourName}]`,
        });

        const message = `
🌟 *NEW GROUP TOUR BOOKING - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🗺️ *Tour Information:*
• *Tour Name:* 🚩 ${tourName}
• *Current Booking Status:* 📊 ${bookedSeats}/${totalSeats} Seats Filled

👥 *Group Composition:*
• *Adults:* ${values.adults}
• *Children:* ${values.children || 0}

✏️ *Special Requirements / Notes:*
${values.requirements || 'None'}

-------------------------------------------
Please confirm my slot and share reservation details. Thank you! 🙏
        `;

        const whatsappUrl = `https://wa.me/916355135992?text=${encodeURIComponent(message.trim())}`;
        window.open(whatsappUrl, '_blank');

        toast({
            title: 'Lead Saved',
            description: 'Your inquiry is now in our CRM. Opening WhatsApp...',
        });
    } catch (error) {
        console.error("Error saving upcoming lead:", error);
        toast({
            title: 'Error',
            description: 'Could not save lead to CRM. Please try again.',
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
          name="requirements"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Specific Requirements</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g., specific needs, requests, etc."
                  {...field}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Please wait...
                </>
            ) : (
                'Request to Join'
            )}
        </Button>
      </form>
    </Form>
  );
}
