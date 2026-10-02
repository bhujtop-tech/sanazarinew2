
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { logAnalyticsEvent } from '@/lib/analytics';
import React from 'react';

const formSchema = z.object({
  name: z.string().min(3, {
    message: 'Name must be at least 3 characters.',
  }),
  whatsappNumber: z.string().min(10, {
    message: 'Please enter a valid WhatsApp number.',
  }),
  ticketType: z.enum(['flight', 'train', 'bus'], {
    required_error: 'You need to select a ticket type.',
  }),
  from: z.string().min(3, { message: 'Please enter a departure location.' }),
  to: z.string().min(3, { message: 'Please enter an arrival location.' }),
  travelDate: z.date({
    required_error: 'A date of travel is required.',
  }),
  adults: z.coerce.number().min(1, { message: 'At least 1 adult is required.' }),
  children: z.coerce.number().min(0).optional(),
  classPreference: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface TicketBookingFormProps {
  ticketType?: 'flight' | 'train' | 'bus';
}

export default function TicketBookingForm({ ticketType = 'flight' }: TicketBookingFormProps) {
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false);
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      ticketType: ticketType,
      from: '',
      to: '',
      adults: 1,
      children: 0,
      classPreference: ticketType === 'bus' ? 'Seating AC' : '',
    },
  });

  function onSubmit(values: FormData) {
    logAnalyticsEvent('form_submit_ticket_book', {
        ticket_type: values.ticketType,
        from: values.from,
        to: values.to,
    });
    const formattedDate = format(values.travelDate, 'P');
    
    let ticketTypeName = 'Ticket';
    if (values.ticketType === 'flight') ticketTypeName = 'Flight';
    if (values.ticketType === 'train') ticketTypeName = 'Train';
    if (values.ticketType === 'bus') ticketTypeName = 'Bus Ticket';


    const message = `
🌟 *NEW TICKET BOOKING INQUIRY - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🎫 *Travel Details:*
• *Ticket Type:* 🎫 ${ticketTypeName}
• *From:* 🛫 ${values.from}
• *To:* 🛬 ${values.to}
• *Travel Date:* 📅 ${formattedDate}
• *Class Preference:* ⭐ ${values.classPreference || 'Standard / Any'}

👥 *Passengers:*
• *Adults:* ${values.adults}
• *Children:* ${values.children || 0}

-------------------------------------------
Please check availability and send flight/train/bus options. Thank you! 🙏
    `;

    const whatsappUrl = `https://wa.me/916355135992?text=${encodeURIComponent(message.trim())}`;
    window.open(whatsappUrl, '_blank');
  }

  const isBus = form.watch('ticketType') === 'bus' || ticketType === 'bus';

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
        
        {!isBus && (
            <FormField
            control={form.control}
            name="ticketType"
            render={({ field }) => (
                <FormItem className="space-y-3">
                <FormLabel>Ticket Type</FormLabel>
                <FormControl>
                    <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex space-x-4"
                    >
                    <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                        <RadioGroupItem value="flight" />
                        </FormControl>
                        <FormLabel className="font-normal">Flight</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                        <RadioGroupItem value="train" />
                        </FormControl>
                        <FormLabel className="font-normal">Train</FormLabel>
                    </FormItem>
                    </RadioGroup>
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
        )}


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
                  <Input placeholder="e.g., Delhi" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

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

        {isBus ? (
          <FormField
            control={form.control}
            name="classPreference"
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
                    <SelectItem value="Any">Any</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <FormField
            control={form.control}
            name="classPreference"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Class Preference</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Economy, Business, Sleeper, 3AC" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}


        <Button type="submit" className="w-full">Find Tickets</Button>
      </form>
    </Form>
  );
}
