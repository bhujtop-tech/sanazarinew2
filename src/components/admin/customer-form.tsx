
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addCustomer, updateCustomer, Customer } from '@/lib/firebase/crm';
import { Loader2 } from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  whatsappNumber: z.string().min(10, { message: 'Please enter a valid number.' }),
  inquiryFor: z.string().min(3, { message: 'Inquiry type is required.' }),
  status: z.enum(['New', 'Contacted', 'Converted', 'Lost']),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CustomerFormProps {
    initialData?: Customer;
    onSave: () => void;
}

export default function CustomerForm({ initialData, onSave }: CustomerFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      whatsappNumber: initialData?.whatsappNumber || '',
      inquiryFor: initialData?.inquiryFor || 'Tour Package',
      status: initialData?.status || 'New',
      notes: initialData?.notes || '',
    },
  });

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
        await updateCustomer(initialData.id, values);
        toast({
          title: 'Customer Updated!',
          description: `${values.name}'s details have been updated.`,
        });
      } else {
        await addCustomer(values);
        toast({
          title: 'Customer Added!',
          description: `${values.name} has been added to your CRM.`,
        });
      }
      onSave();
    } catch (error) {
      console.error('Failed to save customer:', error);
      toast({
        title: 'Error',
        description: `Failed to save customer. Please try again.`,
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
              <FormLabel>Customer Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., John Doe" {...field} />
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
                <Input type="tel" placeholder="e.g., 91xxxxxxxxxx" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="inquiryFor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Inquiry For</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                  <SelectTrigger>
                      <SelectValue placeholder="Select what the customer is asking about" />
                  </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                      <SelectItem value="Tour Package">Tour Package</SelectItem>
                      <SelectItem value="Cab Booking">Cab Booking</SelectItem>
                      <SelectItem value="Bus Rental">Bus Rental</SelectItem>
                      <SelectItem value="Hotel Booking">Hotel Booking</SelectItem>
                      <SelectItem value="Flight/Train Ticket">Flight/Train Ticket</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                  <SelectTrigger>
                      <SelectValue placeholder="Select lead status" />
                  </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="Contacted">Contacted</SelectItem>
                      <SelectItem value="Converted">Converted</SelectItem>
                      <SelectItem value="Lost">Lost</SelectItem>
                  </SelectContent>
              </Select>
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
                <Textarea placeholder="Add any notes about the customer's inquiry..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Customer'}
        </Button>
      </form>
    </Form>
  );
}
