
'use client';

import { parseTourDate } from '@/lib/tour-dates';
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
import { useToast } from '@/hooks/use-toast';
import { logAnalyticsEvent } from '@/lib/analytics';
import { addTrip, updateTrip, Trip, NewTripData } from '@/lib/firebase/trips';
import { Loader2 } from 'lucide-react';
import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';

const DEFAULT_TRIP_IMAGE = 'https://img.freepik.com/premium-vector/save-planet-earth-globe-low-poly-design-illustration-mother-green-nature-icon_194708-1734.jpg';

const formSchema = z.object({
  title: z.string().min(5, {
    message: 'Title must be at least 5 characters.',
  }),
  useDefaultImage: z.boolean().default(false),
  image: z.string().url({ message: 'Please enter a valid image URL.' }).optional().or(z.literal('')),
  instagramReelUrl: z.string().url({ message: 'Please enter a valid Instagram Reel URL.' }).optional().or(z.literal('')),
  currentLocation: z.string().min(3, {
    message: 'Location must be at least 3 characters.',
  }),
  nextLocation: z.string().min(3, {
    message: 'Next location must be at least 3 characters.',
  }),
  status: z.enum(['live', 'upcoming', 'completed'], {
    required_error: 'You need to select a trip status.',
  }),
  // Live trip fields
  currentDay: z.coerce.number().min(0, { message: 'Must be 0 or more.' }).optional(),
  totalDays: z.coerce.number().min(1, { message: 'Must be at least 1 day.' }).optional(),
  participants: z.coerce.number().min(1, { message: 'At least 1 participant is required.' }).optional(),
  // Upcoming trip fields
  totalSeats: z.coerce.number().min(0).optional(),
  bookedSeats: z.coerce.number().min(0).optional(),
  startDate: z.string().optional(),
  subtitle: z.string().optional(),
}).refine(data => !data.useDefaultImage ? !!data.image : true, {
    message: "Image URL is required if not using the default image.",
    path: ["image"],
});

type FormData = z.infer<typeof formSchema>;

interface TripFormProps {
    initialData?: Partial<Trip>;
    onTripSaved: () => void;
}

// The date box only accepts YYYY-MM-DD, so older entries like "25 July" are converted.
function toDateInput(raw?: string) {
  const d = parseTourDate(raw);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function TripForm({ initialData, onTripSaved }: TripFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const defaultValues = {
      title: initialData?.title || '',
      useDefaultImage: initialData?.image === DEFAULT_TRIP_IMAGE,
      image: initialData?.image === DEFAULT_TRIP_IMAGE ? '' : initialData?.image || '',
      instagramReelUrl: initialData?.instagramReelUrl || '',
      currentLocation: initialData?.currentLocation || '',
      nextLocation: initialData?.nextLocation || '',
      status: initialData?.status || 'upcoming',
      currentDay: initialData?.currentDay || 0,
      totalDays: initialData?.totalDays || 1,
      participants: initialData?.participants || 1,
      totalSeats: initialData?.totalSeats || 20,
      bookedSeats: initialData?.bookedSeats || 0,
      startDate: toDateInput(initialData?.startDate),
      subtitle: initialData?.subtitle || '',
    };
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });
  
  const watchedStatus = form.watch('status');
  const useDefaultImage = form.watch('useDefaultImage');

  React.useEffect(() => {
    if (useDefaultImage) {
        form.setValue('image', '');
        form.clearErrors('image');
    }
  }, [useDefaultImage, form]);

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    
    const dataToSave: any = {
        ...defaultValues, // Ensure all fields have a default
        ...values, // Overwrite with form values
        image: values.useDefaultImage ? DEFAULT_TRIP_IMAGE : values.image || '',
    };

    // Set optional fields to a default if they aren't relevant for the status
    if (values.status !== 'live') {
      dataToSave.currentDay = dataToSave.currentDay || 0;
      dataToSave.totalDays = dataToSave.totalDays || 1;
      dataToSave.participants = dataToSave.participants || 0;
    }
     if (values.status !== 'upcoming') {
      dataToSave.totalSeats = dataToSave.totalSeats || 0;
      dataToSave.bookedSeats = dataToSave.bookedSeats || 0;
      dataToSave.startDate = dataToSave.startDate || '';
      dataToSave.subtitle = dataToSave.subtitle || '';
    }

    try {
      if (initialData?.id) {
        await updateTrip(initialData.id, dataToSave);
        toast({
          title: 'Trip Updated!',
          description: `The trip "${values.title}" has been successfully updated.`,
        });
        logAnalyticsEvent('admin_trip_updated', { trip_title: values.title });
      } else {
        await addTrip(dataToSave as NewTripData);
        toast({
          title: 'Trip Added!',
          description: `The trip "${values.title}" has been successfully created.`,
        });
        logAnalyticsEvent('admin_trip_added', { trip_title: values.title });
      }
      onTripSaved();
    } catch (error) {
      console.error("Failed to save trip:", error);
      toast({
        title: 'An error occurred.',
        description: 'Unable to save the trip. Please try again.',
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
                    <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
        />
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
                <Input type="url" placeholder="https://example.com/image.jpg" {...field} disabled={useDefaultImage} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="useDefaultImage"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>
                  Use Default Image
                </FormLabel>
                <FormDescription>
                  If you don't have a specific image, check this box to use a default one.
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        {watchedStatus === 'live' && (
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
        )}

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="currentLocation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current/Start Location</FormLabel>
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

        {watchedStatus === 'upcoming' && (
            <>
                <FormField
                    control={form.control}
                    name="subtitle"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Subtitle (for upcoming tours)</FormLabel>
                        <FormControl>
                        <Input placeholder="e.g., Sun, Sand & Fun" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Start Date</FormLabel>
                        <FormControl>
                        <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="totalSeats"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Total Seats</FormLabel>
                            <FormControl>
                            <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="bookedSeats"
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Booked Seats</FormLabel>
                            <FormControl>
                            <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                </div>
            </>
        )}

        {watchedStatus === 'live' && (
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
        )}

        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData?.id ? 'Save Changes' : 'Create Trip')}
        </Button>
      </form>
    </Form>
  );
}
