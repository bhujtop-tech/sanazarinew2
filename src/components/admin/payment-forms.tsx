
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { addAccount, addTransaction, PaymentAccount } from '@/lib/firebase/payments';
import { Loader2 } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '../ui/textarea';

// Schema for Add Account Form
const accountFormSchema = z.object({
  name: z.string().min(3, { message: 'Account name must be at least 3 characters.' }),
  remarks: z.string().optional(),
  initialAmount: z.coerce.number().min(1, { message: 'Amount must be at least 1.' }),
});

type AccountFormData = z.infer<typeof accountFormSchema>;

export function AccountForm({ onSave }: { onSave: () => void }) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<AccountFormData>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: { name: '', remarks: '', initialAmount: 0 },
  });

  async function onSubmit(values: AccountFormData) {
    setIsSubmitting(true);
    try {
      await addAccount(values.name, values.initialAmount, values.remarks || '');
      toast({
        title: 'Account Created!',
        description: `Account "${values.name}" has been created with an initial balance.`,
      });
      onSave();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create account.', variant: 'destructive' });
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
              <FormLabel>Account Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Kashmir Private Package" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="remarks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment Remarks</FormLabel>
              <FormControl>
                <Textarea placeholder="e.g., Customer Name, Booking ID" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="initialAmount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Initial Amount (Advance)</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., 72000" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Account'}
        </Button>
      </form>
    </Form>
  );
}


// Schema for Add Transaction Form
const transactionFormSchema = z.object({
  accountId: z.string({ required_error: 'Please select an account.' }),
  description: z.string().min(3, { message: 'Description is required.' }),
  amount: z.coerce.number().min(1, { message: 'Amount must be at least 1.' }),
  type: z.enum(['income', 'expense'], { required_error: 'Please select transaction type.' }),
});

type TransactionFormData = z.infer<typeof transactionFormSchema>;

interface TransactionFormProps {
    accounts: PaymentAccount[];
    onSave: () => void;
}

export function TransactionForm({ accounts, onSave }: TransactionFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: { description: '', amount: 0, type: 'expense' },
  });

  async function onSubmit(values: TransactionFormData) {
    setIsSubmitting(true);
    try {
      await addTransaction(values.accountId, values.description, values.amount, values.type);
      toast({
        title: 'Transaction Added!',
        description: 'The new transaction has been recorded and the account balance updated.',
      });
      onSave();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to add transaction.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
        <FormField
          control={form.control}
          name="accountId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>For Account</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select which account this is for" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {accounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel>Transaction Type</FormLabel>
              <FormControl>
                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                  <FormItem className="flex items-center space-x-2 space-y-0">
                    <FormControl><RadioGroupItem value="expense" /></FormControl>
                    <FormLabel className="font-normal">Expense</FormLabel>
                  </FormItem>
                  <FormItem className="flex items-center space-x-2 space-y-0">
                    <FormControl><RadioGroupItem value="income" /></FormControl>
                    <FormLabel className="font-normal">Income</FormLabel>
                  </FormItem>
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Paid for hotel booking" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., 12000" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Record Transaction'}
        </Button>
      </form>
    </Form>
  );
}
