
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addHotel, updateHotel, Hotel as HotelType, addHotelFollowUp } from '@/lib/firebase/hotels';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  location: z.string().min(2, { message: 'Location is required.' }),
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }),
  category: z.enum(['1-Star', '2-Star', '3-Star', '4-Star', '5-Star', 'Other']),
  contactPerson: z.string().optional(),
  contactNumber: z.string().min(10, { message: 'Please enter a valid phone number.' }),
  notes: z.string().optional(),
  roomRates: z.array(z.object({
    roomType: z.string().min(3, { message: 'Room type is required.'}),
    rate: z.string().min(2, { message: 'Rate is required.'}),
  })).optional(),
  newFollowUpNote: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface HotelFormProps {
    initialData?: HotelType;
    onSave: () => void;
}

export default function HotelForm({ initialData, onSave }: HotelFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  
  const latestFollowUpNote = React.useMemo(() => {
    if (!initialData?.followUps || initialData.followUps.length === 0) {
      return '';
    }
    return initialData.followUps[initialData.followUps.length - 1].note;
  }, [initialData?.followUps]);


  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      location: initialData?.location || '',
      imageUrl: initialData?.imageUrl || '',
      category: initialData?.category || '3-Star',
      contactPerson: initialData?.contactPerson || '',
      contactNumber: initialData?.contactNumber || '',
      notes: initialData?.notes || '',
      roomRates: initialData?.roomRates || [{ roomType: '', rate: '' }],
      newFollowUpNote: latestFollowUpNote,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "roomRates",
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      const hotelData: Omit<HotelType, 'id' | 'timestamp' | 'followUps'> = {
        name: values.name,
        location: values.location,
        imageUrl: values.imageUrl,
        category: values.category,
        contactPerson: values.contactPerson,
        contactNumber: values.contactNumber,
        notes: values.notes,
        roomRates: values.roomRates?.filter(rr => rr.roomType && rr.rate) || [],
      };

      if (initialData?.id) {
        await updateHotel(initialData.id, hotelData);
         if (values.newFollowUpNote && values.newFollowUpNote !== latestFollowUpNote) {
            await addHotelFollowUp(initialData.id, values.newFollowUpNote);
        }
        toast({
          title: 'Hotel Updated!',
          description: `${values.name}'s details have been updated.`,
        });
      } else {
        const newHotelId = await addHotel(hotelData);
         if (values.newFollowUpNote) {
          await addHotelFollowUp(newHotelId, values.newFollowUpNote);
        }
        toast({
          title: 'Hotel Added!',
          description: `${values.name} has been added to your CRM.`,
        });
      }
      onSave();
    } catch (error) {
      console.error('Failed to save hotel:', error);
      toast({
        title: 'Error',
        description: `Failed to save hotel. Please try again.`,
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
              <FormLabel>Hotel Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Grand Hyatt" {...field} />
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
              <FormLabel>Location</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Srinagar, Kashmir" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="imageUrl"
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
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select hotel category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="1-Star">1-Star</SelectItem>
                  <SelectItem value="2-Star">2-Star</SelectItem>
                  <SelectItem value="3-Star">3-Star</SelectItem>
                  <SelectItem value="4-Star">4-Star</SelectItem>
                  <SelectItem value="5-Star">5-Star</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="space-y-4 rounded-lg border p-4">
            <h3 className="text-lg font-medium">Room Rates</h3>
            {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                       <FormField
                            control={form.control}
                            name={`roomRates.${index}.roomType`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Room Type</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Deluxe" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    <div className="col-span-5">
                       <FormField
                            control={form.control}
                            name={`roomRates.${index}.rate`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Rate</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., 2500" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    <div className="col-span-2">
                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                </div>
            ))}
             <Button type="button" variant="secondary" size="sm" onClick={() => append({ roomType: '', rate: '' })}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Room Rate
            </Button>
        </div>


        <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="contactPerson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Person</FormLabel>
                  <FormControl>
                    <Input placeholder="Manager's Name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Number</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="Hotel's Phone" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>
        <FormField
          control={form.control}
          name="newFollowUpNote"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Follow-Up Note</FormLabel>
              <FormControl>
                <Textarea placeholder="e.g., Booked deluxe room for 2 nights..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea placeholder="Any special notes about this hotel..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Add Hotel')}
        </Button>
      </form>
    </Form>
  );
}
