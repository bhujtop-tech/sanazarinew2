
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
import { addCustomer, updateCustomer, Customer, addFollowUp } from '@/lib/firebase/crm';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { Separator } from '../ui/separator';
import { Label } from '../ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Timestamp } from 'firebase/firestore';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  whatsappNumber: z.string().min(10, { message: 'Please enter a valid number.' }),
  location: z.string().min(2, { message: 'Location is required.' }),
  interestedTour: z.string().min(3, { message: 'Tour name is required.' }),
  interestLevel: z.enum(['Low', 'Mid', 'High']),
  travelDate: z.date().optional().nullable(),
  travelMode: z.enum(['Group', 'Private', 'Train', 'Flight']),
  members: z.string().min(1, { message: 'Number of members is required.' }),
  status: z.enum(['New', 'Contacted', 'Converted', 'Lost']),
  followUpNeeded: z.enum(['Yes', 'No']),
  newFollowUpNote: z.string().optional(), // New field for adding one note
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
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false);
  const pasteRef = React.useRef<HTMLTextAreaElement>(null);
  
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
      whatsappNumber: initialData?.whatsappNumber || '',
      location: initialData?.location || '',
      interestedTour: initialData?.interestedTour || '',
      interestLevel: initialData?.interestLevel || 'Mid',
      travelDate: initialData?.travelDate ? (initialData.travelDate as Timestamp).toDate() : null,
      travelMode: initialData?.travelMode || 'Group',
      members: initialData?.members || '',
      status: initialData?.status || 'New',
      followUpNeeded: initialData?.followUpNeeded ? 'Yes' : 'No',
      newFollowUpNote: latestFollowUpNote, // Display the latest note here
      notes: initialData?.notes || '',
    },
  });

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    event.preventDefault();
    const pastedText = event.clipboardData.getData('text');
    parseAndFillForm(pastedText);
    if(pasteRef.current) {
        pasteRef.current.value = '';
    }
  };

  const parseAndFillForm = (text: string) => {
    let name = '';
    let whatsappNumber = '';

    const nameMatch = text.match(/\*Name:\*\s*(.*)/);
    if (nameMatch) name = nameMatch[1].trim();
      
    const numberMatch = text.match(/\*WhatsApp Number:\*\s*(.*)/);
    if (numberMatch) whatsappNumber = numberMatch[1].trim();

    form.setValue('name', name, { shouldValidate: true });
    form.setValue('whatsappNumber', whatsappNumber, { shouldValidate: true });
    form.setValue('notes', text); // Store the full text in notes for reference

    toast({
        title: "Form Auto-filled",
        description: "Name and WhatsApp Number parsed.",
    });
  };

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    
    // Data for the main customer document (excluding notes)
    const customerDataToSave = {
      name: values.name,
      whatsappNumber: values.whatsappNumber,
      location: values.location,
      interestedTour: values.interestedTour,
      interestLevel: values.interestLevel,
      travelDate: values.travelDate || null,
      travelMode: values.travelMode,
      members: values.members,
      status: values.status,
      followUpNeeded: values.followUpNeeded === 'Yes',
      notes: values.notes,
    };

    try {
      if (initialData?.id) {
        // This is an existing customer
        await updateCustomer(initialData.id, customerDataToSave);
        
        // Check if a new follow-up note was added/changed
        if (values.newFollowUpNote && values.newFollowUpNote !== latestFollowUpNote) {
            await addFollowUp(initialData.id, values.newFollowUpNote);
        }

        toast({
          title: 'Customer Updated!',
          description: `${values.name}'s details have been updated.`,
        });
      } else {
        // This is a new customer
        const newCustomerId = await addCustomer(customerDataToSave);
        if (values.newFollowUpNote) {
          await addFollowUp(newCustomerId, values.newFollowUpNote);
        }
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
                placeholder="Paste the full WhatsApp inquiry text here to auto-fill Name and Number."
                onPaste={handlePaste}
                className="mt-1"
              />
            </div>
            <div className="flex items-center gap-2">
              <Separator className="flex-1"/>
              <span className="text-xs text-muted-foreground">OR FILL MANUALLY</span>
              <Separator className="flex-1"/>
            </div>
          </>
        )}
        
        <div className="grid grid-cols-2 gap-4">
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
        </div>

        <FormField
            control={form.control}
            name="interestedTour"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Interested Tour</FormLabel>
                <FormControl>
                <Input placeholder="e.g., Kashmir, Himachal" {...field} />
                </FormControl>
                <FormMessage />
            </FormItem>
            )}
        />
        
        <div className="grid grid-cols-2 gap-4">
            <FormField
                control={form.control}
                name="interestLevel"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Interest Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select interest level" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="Low">Low</SelectItem>
                            <SelectItem value="Mid">Mid</SelectItem>
                            <SelectItem value="High">High</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
            />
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
                        selected={field.value || undefined}
                        onSelect={(date) => {
                            field.onChange(date);
                            setIsCalendarOpen(false);
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>
        
        <FormField
            control={form.control}
            name="travelMode"
            render={({ field }) => (
                <FormItem>
                <FormLabel>Travel Mode</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                    <SelectTrigger>
                        <SelectValue placeholder="Select travel mode" />
                    </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        <SelectItem value="Group">Group</SelectItem>
                        <SelectItem value="Private">Private</SelectItem>
                        <SelectItem value="Train">Train</SelectItem>
                        <SelectItem value="Flight">Flight</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
                </FormItem>
            )}
        />
        
        <div className="grid grid-cols-2 gap-4">
             <FormField
                control={form.control}
                name="members"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>Members</FormLabel>
                    <FormControl>
                    <Input placeholder="e.g., 4 or 4m-5m" {...field} />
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
                    <FormLabel>Village/City</FormLabel>
                    <FormControl>
                    <Input placeholder="e.g., Bhuj" {...field} />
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
              <FormLabel>Lead Status</FormLabel>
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
            name="followUpNeeded"
            render={({ field }) => (
                <FormItem className="space-y-3">
                <FormLabel>Follow-Up Needed?</FormLabel>
                <FormControl>
                    <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex items-center space-x-4"
                    >
                    <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                        <RadioGroupItem value="Yes" />
                        </FormControl>
                        <FormLabel className="font-normal">Yes</FormLabel>
                    </FormItem>
                    <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                        <RadioGroupItem value="No" />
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
            name="newFollowUpNote"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Follow-Up Notes</FormLabel>
                <FormControl>
                <Textarea placeholder="e.g., Called on 5th July, needs a call back..." {...field} />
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
                <FormLabel>Original Inquiry Notes</FormLabel>
                <FormControl>
                <Textarea placeholder="Original pasted inquiry will appear here..." {...field} />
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
