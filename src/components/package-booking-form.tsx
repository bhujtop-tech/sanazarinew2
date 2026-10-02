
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from './ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { logAnalyticsEvent } from '@/lib/analytics';

const formSchema = z.object({
  name: z.string().min(3, {
    message: 'Name must be at least 3 characters.',
  }),
  whatsappNumber: z.string().min(10, {
    message: 'Please enter a valid WhatsApp number.',
  }),
  adults: z.coerce.number().min(1, { message: 'At least 1 adult is required.' }),
  children: z.coerce.number().min(0).optional(),
  hotelType: z.string().optional(),
  travelPreference: z.enum(['flight', 'train', 'none']).optional(),
  requirements: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface PackageBookingFormProps {
  tourName: string;
}

export default function PackageBookingForm({ tourName }: PackageBookingFormProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      whatsappNumber: '',
      adults: 1,
      children: 0,
      hotelType: '2star',
      travelPreference: 'none',
      requirements: '',
    },
  });

  function onSubmit(values: FormData) {
    logAnalyticsEvent('form_submit_package_booking', {
      package_name: tourName,
      hotel_type: values.hotelType,
      travel_preference: values.travelPreference,
    });
    
    let travelPrefText = 'Not specified';
    if (values.travelPreference === 'flight') travelPrefText = 'Flight';
    if (values.travelPreference === 'train') travelPrefText = 'Train';

    const message = `
🌟 *NEW TOUR PACKAGE INQUIRY - SANZARI TOURISM* 🌟
-------------------------------------------

👤 *Customer Details:*
• *Name:* ${values.name}
• *WhatsApp:* ${values.whatsappNumber}

🗺️ *Package Details:*
• *Package Name:* 🚩 ${tourName}
• *Hotel Preference:* ⭐ ${values.hotelType}
• *Travel Preference (Flight/Train):* ✈️ ${travelPrefText}

👥 *Group Composition:*
• *Adults:* ${values.adults}
• *Children:* ${values.children || 0}

✏️ *Specific Requirements:*
${values.requirements || 'None'}

-------------------------------------------
Please review my selection and share pricing details. Thank you! 🙏
    `;

    const whatsappUrl = `https://wa.me/916355135992?text=${encodeURIComponent(message.trim())}`;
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
            name="travelPreference"
            render={({ field }) => (
                <FormItem className="space-y-3">
                <FormLabel>Need Flight/Train Tickets?</FormLabel>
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
                     <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                        <RadioGroupItem value="none" />
                        </FormControl>
                        <FormLabel className="font-normal">No</FormLabel>
                    </FormItem>
                    </RadioGroup>
                </FormControl>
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
                  placeholder="e.g., Interested in adventure sports, need a guide, etc."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />


        <Button type="submit" className="w-full">Send Booking Request</Button>
      </form>
    </Form>
  );
}
