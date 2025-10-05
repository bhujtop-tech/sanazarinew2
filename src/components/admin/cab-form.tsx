
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addCab, updateCab, Cab as CabType, addCabFollowUp } from '@/lib/firebase/cabs';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Vendor name must be at least 2 characters.' }),
  location: z.string().min(2, { message: 'Location is required.' }),
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }),
  contactPerson: z.string().optional(),
  contactNumber: z.string().min(10, { message: 'Please enter a valid phone number.' }),
  notes: z.string().optional(),
  vehicleRates: z.array(z.object({
    vehicleType: z.string().min(3, { message: 'Vehicle type is required.'}),
    rate: z.string().min(2, { message: 'Rate is required.'}),
  })).optional(),
  newFollowUpNote: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CabFormProps {
    initialData?: CabType;
    onSave: () => void;
}

export default function CabForm({ initialData, onSave }: CabFormProps) {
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
      contactPerson: initialData?.contactPerson || '',
      contactNumber: initialData?.contactNumber || '',
      notes: initialData?.notes || '',
      vehicleRates: initialData?.vehicleRates || [{ vehicleType: '', rate: '' }],
      newFollowUpNote: latestFollowUpNote,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "vehicleRates",
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      const cabData = {
        name: values.name,
        location: values.location,
        imageUrl: values.imageUrl,
        contactPerson: values.contactPerson,
        contactNumber: values.contactNumber,
        notes: values.notes,
        vehicleRates: values.vehicleRates?.filter(vr => vr.vehicleType && vr.rate) || [],
      };

      if (initialData?.id) {
        await updateCab(initialData.id, cabData);
         if (values.newFollowUpNote && values.newFollowUpNote !== latestFollowUpNote) {
            await addCabFollowUp(initialData.id, values.newFollowUpNote);
        }
        toast({
          title: 'Cab Vendor Updated!',
          description: `${values.name}'s details have been updated.`,
        });
      } else {
        const newCabId = await addCab(cabData);
         if (values.newFollowUpNote) {
          await addCabFollowUp(newCabId, values.newFollowUpNote);
        }
        toast({
          title: 'Cab Vendor Added!',
          description: `${values.name} has been added to your CRM.`,
        });
      }
      onSave();
    } catch (error) {
      console.error('Failed to save cab vendor:', error);
      toast({
        title: 'Error',
        description: `Failed to save cab vendor. Please try again.`,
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
              <FormLabel>Vendor Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Sahil Travels" {...field} />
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
              <FormLabel>Image URL (Vendor or Vehicle)</FormLabel>
              <FormControl>
                <Input type="url" placeholder="https://example.com/image.jpg" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="space-y-4 rounded-lg border p-4">
            <h3 className="text-lg font-medium">Vehicle Rates</h3>
            {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                       <FormField
                            control={form.control}
                            name={`vehicleRates.${index}.vehicleType`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Vehicle Type</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Innova" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    <div className="col-span-5">
                       <FormField
                            control={form.control}
                            name={`vehicleRates.${index}.rate`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Rate</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., 2500/day" {...field} />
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
             <Button type="button" variant="secondary" size="sm" onClick={() => append({ vehicleType: '', rate: '' })}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Vehicle Rate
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
                    <Input placeholder="Driver/Owner Name" {...field} />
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
                    <Input type="tel" placeholder="Vendor's Phone" {...field} />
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
                <Textarea placeholder="e.g., Booked Innova for 5 days..." {...field} />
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
              <FormLabel>General Notes</FormLabel>
              <FormControl>
                <Textarea placeholder="Any special notes about this vendor..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Add Cab Vendor')}
        </Button>
      </form>
    </Form>
  );
}
