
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

const formSchema = z.object({
  name: z.string().min(3, {
    message: 'Name must be at least 3 characters.',
  }),
  whatsappNumber: z.string().min(10, {
    message: 'Please enter a valid WhatsApp number.',
  }),
  journeyDate: z.date({
    required_error: 'A journey date is required.',
  }),
  from: z.string().min(3, { message: 'From location is required.' }),
  to: z.string().min(3, { message: 'To location is required.' }),
  adults: z.coerce.number().min(7, { message: 'Minimum 7 adults required.' }),
  busType: z.string({
    required_error: 'Please select a bus type.',
  }),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function BusBookingForm() {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      from: '',
      to: '',
      adults: 7,
      busType: 'seating-ac',
      requirements: '',
    },
  });

  function onSubmit(values: FormData) {
    logAnalyticsEvent('form_submit_bus_rent', {
        bus_type: values.busType,
        from: values.from,
        to: values.to,
    });
    const formattedJourneyDate = format(values.journeyDate, 'PPP');
    
    const message = `
*Bus Rental Request*

*Name:* ${values.name}
*WhatsApp Number:* ${values.whatsappNumber}

*Journey Date:* ${formattedJourneyDate}
*From:* ${values.from}
*To:* ${values.to}
*No. of Adults:* ${values.adults} (age 7+)
*Bus Type:* ${values.busType}
*Special Requirements:* ${values.requirements || 'None'}
    `;

    const whatsappUrl = `https://wa.me/7874635992?text=${encodeURIComponent(message.trim())}`;
    window.open(whatsappUrl, '_blank');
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
            name="journeyDate"
            render={({ field }) => (
                <FormItem className="flex flex-col">
                <FormLabel>Journey Date</FormLabel>
                <Popover>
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
                            format(field.value, 'PPP')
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
                        onSelect={field.onChange}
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
              name="from"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>From</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Mumbai" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="to"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Manali" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <FormField
            control={form.control}
            name="adults"
            render={({ field }) => (
            <FormItem>
                <FormLabel>No. of Adults (7+ age)</FormLabel>
                <FormControl>
                <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />
        
        <FormField
            control={form.control}
            name="busType"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Bus Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Select bus type" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        <SelectItem value="Sleeper AC">Sleeper AC</SelectItem>
                        <SelectItem value="Sleeper Non AC">Sleeper Non AC</SelectItem>
                        <SelectItem value="Seating AC">Seating AC</SelectItem>
                        <SelectItem value="Seating Non AC">Seating Non AC</SelectItem>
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
              <FormLabel>Special Requirements</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g., specific route, stops, etc."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full">Request to Rent Bus</Button>
      </form>
    </Form>
  );
}
