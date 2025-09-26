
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from './ui/textarea';
import { logAnalyticsEvent } from '@/lib/analytics';

const formSchema = z.object({
  name: z.string().min(3, {
    message: 'Name must be at least 3 characters.',
  }),
  whatsappNumber: z.string().min(10, {
    message: 'Please enter a valid WhatsApp number.',
  }),
  vehicleType: z.enum(['cab', 'bus'], {
    required_error: 'You need to select a vehicle type.',
  }),
  pickupDate: z.date({
    required_error: 'A pickup date is required.',
  }),
  dropoffDate: z.date({
    required_error: 'A drop-off date is required.',
  }),
  cabType: z.string().optional(),
  busSeater: z.string().optional(),
  busACType: z.string().optional(),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function CabBusBookingForm() {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      vehicleType: 'cab',
      requirements: '',
    },
  });

  const watchedVehicleType = form.watch('vehicleType');

  function onSubmit(values: FormData) {
    logAnalyticsEvent('form_submit_cab_bus_book', {
        vehicle_type: values.vehicleType,
    });
    const formattedPickupDate = format(values.pickupDate, 'PPP');
    const formattedDropoffDate = format(values.dropoffDate, 'PPP');
    
    let vehicleDetails = '';
    if (values.vehicleType === 'cab') {
        vehicleDetails = `*Cab Type:* ${values.cabType || 'Not specified'}`;
    } else {
        vehicleDetails = `*Bus Capacity:* ${values.busSeater || 'Not specified'}\n*Bus Type:* ${values.busACType?.toUpperCase() || 'Not specified'}`;
    }

    const message = `
*Cab/Bus Booking Request*

*Name:* ${values.name}
*WhatsApp Number:* ${values.whatsappNumber}

*Vehicle Type:* ${values.vehicleType === 'cab' ? 'Cab' : 'Bus'}
*Pickup Date:* ${formattedPickupDate}
*Drop-off Date:* ${formattedDropoffDate}
${vehicleDetails}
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
        
        <FormField
          control={form.control}
          name="vehicleType"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel>Vehicle Type</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className="flex space-x-4"
                >
                  <FormItem className="flex items-center space-x-2 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="cab" />
                    </FormControl>
                    <FormLabel className="font-normal">Cab</FormLabel>
                  </FormItem>
                  <FormItem className="flex items-center space-x-2 space-y-0">
                    <FormControl>
                      <RadioGroupItem value="bus" />
                    </FormControl>
                    <FormLabel className="font-normal">Bus</FormLabel>
                  </FormItem>
                </RadioGroup>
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

        {watchedVehicleType === 'cab' && (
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
        )}
        
        {watchedVehicleType === 'bus' && (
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
                name="busACType"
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
        )}
        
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

        <Button type="submit" className="w-full">Request Booking</Button>
      </form>
    </Form>
  );
}
