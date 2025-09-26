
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
  pickupDate: z.date({
    required_error: 'A pickup date is required.',
  }),
  dropoffDate: z.date({
    required_error: 'A drop-off date is required.',
  }),
  busSeater: z.string({
    required_error: 'Please select bus capacity.',
  }),
  busType: z.string({
    required_error: 'Please select AC or Non-AC.',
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
      busSeater: '12',
      busType: 'ac',
      requirements: '',
    },
  });

  function onSubmit(values: FormData) {
    logAnalyticsEvent('form_submit_bus_book', {
        bus_seater: values.busSeater,
        bus_type: values.busType,
    });
    const formattedPickupDate = format(values.pickupDate, 'PPP');
    const formattedDropoffDate = format(values.dropoffDate, 'PPP');
    
    const message = `
*Bus Rental Request*

*Name:* ${values.name}
*WhatsApp Number:* ${values.whatsappNumber}

*Pickup Date:* ${formattedPickupDate}
*Drop-off Date:* ${formattedDropoffDate}
*Bus Capacity:* ${values.busSeater} Seater
*Bus Type:* ${values.busType.toUpperCase()}
*Other Requirements:* ${values.requirements || 'None'}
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

        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="pickupDate"
            render={({ field }) => (
                <FormItem className="flex flex-col">
                <FormLabel>From</FormLabel>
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
            <FormField
            control={form.control}
            name="dropoffDate"
            render={({ field }) => (
                <FormItem className="flex flex-col">
                <FormLabel>To</FormLabel>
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
        
        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="busSeater"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Bus Capacity</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Select seats" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                    <SelectItem value="12">12 Seater</SelectItem>
                    <SelectItem value="20">20 Seater</SelectItem>
                    <SelectItem value="30">30 Seater</SelectItem>
                    <SelectItem value="40">40 Seater</SelectItem>
                    <SelectItem value="50">50+ Seater</SelectItem>
                    </SelectContent>
                </Select>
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
                        <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                    <SelectItem value="ac">AC</SelectItem>
                    <SelectItem value="non-ac">Non-AC</SelectItem>
                    </SelectContent>
                </Select>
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
