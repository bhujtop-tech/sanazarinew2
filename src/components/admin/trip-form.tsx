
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { logAnalyticsEvent } from '@/lib/analytics';

const formSchema = z.object({
  title: z.string().min(5, {
    message: 'Title must be at least 5 characters.',
  }),
  image: z.string().url({ message: 'Please enter a valid image URL.' }),
  instagramReelUrl: z.string().url({ message: 'Please enter a valid Instagram Reel URL.' }).optional().or(z.literal('')),
  currentLocation: z.string().min(3, {
    message: 'Location must be at least 3 characters.',
  }),
  nextLocation: z.string().min(3, {
    message: 'Next location must be at least 3 characters.',
  }),
  currentDay: z.coerce.number().min(0, { message: 'Must be 0 or more.' }),
  totalDays: z.coerce.number().min(1, { message: 'Must be at least 1 day.' }),
  participants: z.coerce.number().min(1, { message: 'At least 1 participant is required.' }),
  status: z.enum(['live', 'upcoming'], {
    required_error: 'You need to select a trip status.',
  }),
});

type FormData = z.infer<typeof formSchema>;

interface TripFormProps {
    initialData?: Partial<FormData> & { id?: string };
}

export default function TripForm({ initialData }: TripFormProps) {
  const { toast } = useToast();
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialData?.title || '',
      image: initialData?.image || '',
      instagramReelUrl: initialData?.instagramReelUrl || '',
      currentLocation: initialData?.currentLocation || '',
      nextLocation: initialData?.nextLocation || '',
      currentDay: initialData?.currentDay || 0,
      totalDays: initialData?.totalDays || 1,
      participants: initialData?.participants || 1,
      status: initialData?.status || 'upcoming',
    },
  });

  function onSubmit(values: FormData) {
    // In a real app, you'd handle form submission here (e.g., call an API)
    console.log(values);

    const eventName = initialData?.id ? 'admin_trip_updated' : 'admin_trip_added';
    logAnalyticsEvent(eventName, { trip_title: values.title, trip_status: values.status });
    
    toast({
        title: initialData?.id ? 'Trip Updated!' : 'Trip Added!',
        description: `The trip "${values.title}" has been successfully saved.`,
    });
    
    // Here you would typically close the dialog, which needs state management in the parent component.
    // For now, we just log and show a toast.
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Trip Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Kashmir Explorer Group" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="image"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Image URL</FormLabel>
              <FormControl>
                <Input type="url" placeholder="https://example.com/image.jpg" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="instagramReelUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instagram Reel URL</FormLabel>
              <FormControl>
                <Input type="url" placeholder="https://www.instagram.com/reel/..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="currentLocation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Location</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Gulmarg" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nextLocation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Next Location</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Pahalgam" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="currentDay"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Day</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="totalDays"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Total Days</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="participants"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Participants</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Trip Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="live">Live</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full mt-4">
            {initialData?.id ? 'Save Changes' : 'Create Trip'}
        </Button>
      </form>
    </Form>
  );
}
