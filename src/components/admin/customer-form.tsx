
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
import { Separator } from '../ui/separator';
import { Label } from '../ui/label';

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
  const pasteRef = React.useRef<HTMLTextAreaElement>(null);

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

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    event.preventDefault();
    const pastedText = event.clipboardData.getData('text');
    parseAndFillForm(pastedText);
    if(pasteRef.current) {
        // We keep the text for reference, it won't interfere with the form state
        // pasteRef.current.value = '';
    }
  };

  const parseAndFillForm = (text: string) => {
    let inquiryFor = 'General Inquiry';
    let name = '';
    let whatsappNumber = '';

    const inquiryMatch = text.match(/\*(Tour Package Booking|Custom Tour Package Request|Cab Booking Request|Full Bus Rental Request|Hotel Booking Request|.*Ticket Booking Request):\s*(.*?)\*/);
    if (inquiryMatch && inquiryMatch[2]) {
        inquiryFor = inquiryMatch[2].trim();
    } else if (text.includes('Custom Tour Package Request')) {
        inquiryFor = 'Custom Package';
    } else if (text.includes('Cab Booking Request')) {
        inquiryFor = 'Cab Booking';
    }


    const nameMatch = text.match(/\*Name:\*\s*(.*)/);
    if (nameMatch) name = nameMatch[1].trim();
      
    const numberMatch = text.match(/\*WhatsApp Number:\*\s*(.*)/);
    if (numberMatch) whatsappNumber = numberMatch[1].trim();

    form.setValue('name', name, { shouldValidate: true });
    form.setValue('whatsappNumber', whatsappNumber, { shouldValidate: true });
    form.setValue('inquiryFor', inquiryFor, { shouldValidate: true });
    form.setValue('notes', text); // Store the full text in notes for reference

    toast({
        title: "Form Auto-filled",
        description: "Customer details have been parsed from the pasted text.",
    });
  };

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
        
        {!initialData && (
          <>
            <div className="space-y-2">
              <Label htmlFor="paste-area">Paste WhatsApp Inquiry</Label>
              <Textarea
                id="paste-area"
                ref={pasteRef}
                placeholder="Paste the full WhatsApp inquiry text here to auto-fill the form."
                onPaste={handlePaste}
                className="mt-1"
              />
            </div>
            <div className="flex items-center gap-2">
              <Separator className="flex-1"/>
              <span className="text-xs text-muted-foreground">OR</span>
              <Separator className="flex-1"/>
            </div>
          </>
        )}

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
              <Input placeholder="e.g., Kerala Package, Cab to Manali" {...field} />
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
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Add Customer')}
        </Button>
      </form>
    </Form>
  );
}
