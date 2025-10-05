
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { addAccount, addTransaction, updateTransaction, PaymentAccount, Transaction, updateAccount } from '@/lib/firebase/payments';
import { Loader2 } from 'lucide-react';
import { Textarea } from '../ui/textarea';

// Schema for Add/Edit Account Form
const accountFormSchema = z.object({
  name: z.string().min(3, { message: 'Account name must be at least 3 characters.' }),
  remarks: z.string().optional(),
  initialAmount: z.coerce.number().min(0, { message: 'Amount must be 0 or more.' }).optional(),
});

type AccountFormData = z.infer<typeof accountFormSchema>;

interface AccountFormProps {
    onSave: () => void;
    initialData?: PaymentAccount;
}

export function AccountForm({ onSave, initialData }: AccountFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const isEditing = !!initialData;

  const form = useForm<AccountFormData>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: { 
        name: initialData?.name || '', 
        remarks: initialData?.remarks || '', 
        initialAmount: initialData?.initialAmount || 0 
    },
  });

  async function onSubmit(values: AccountFormData) {
    setIsSubmitting(true);
    try {
      if (isEditing && initialData) {
        await updateAccount(initialData.id, { name: values.name, remarks: values.remarks });
        toast({
          title: 'Account Updated!',
          description: `Account "${values.name}" has been updated.`,
        });
      } else {
        await addAccount(values.name, values.initialAmount || 0, values.remarks || '');
        toast({
          title: 'Account Created!',
          description: `Account "${values.name}" has been created.`,
        });
      }
      onSave();
    } catch (error) {
      toast({ title: 'Error', description: `Failed to ${isEditing ? 'update' : 'create'} account.`, variant: 'destructive' });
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
              <FormLabel>Payment Remarks (Optional)</FormLabel>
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
                <Input type="number" placeholder="e.g., 72000" {...field} disabled={isEditing} />
              </FormControl>
               {isEditing && <p className="text-xs text-muted-foreground">Initial amount cannot be changed after creation.</p>}
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (isEditing ? 'Save Changes' : 'Create Account')}
        </Button>
      </form>
    </Form>
  );
}


// Schema for Add/Edit Transaction Form
const transactionFormSchema = z.object({
  amount: z.coerce.number().min(1, { message: 'Amount must be at least 1.' }),
  description: z.string().min(3, { message: 'Description is required.' }),
});

type TransactionFormData = z.infer<typeof transactionFormSchema>;

interface TransactionFormProps {
    accountId: string;
    type: 'income' | 'expense';
    onSave: () => void;
    initialData?: Transaction;
}

export function TransactionForm({ accountId, type, onSave, initialData }: TransactionFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      description: initialData?.description || '',
      amount: initialData?.amount || 0,
    },
  });

  async function onSubmit(values: TransactionFormData) {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
        await updateTransaction(initialData.id, accountId, values);
        toast({
          title: 'Transaction Updated!',
          description: 'The transaction has been successfully updated.',
        });
      } else {
        await addTransaction(accountId, values.description, values.amount, type);
        toast({
          title: 'Transaction Added!',
          description: 'The new transaction has been recorded and the account balance updated.',
        });
      }
      onSave();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to save transaction.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  }
  
  const isEditing = !!initialData;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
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
         <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input placeholder={type === 'income' ? "e.g., Received from client" : "e.g., Paid for hotel booking"} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isEditing ? 'Save Changes' : `Record ${type === 'income' ? 'Income' : 'Expense'}`}
        </Button>
      </form>
    </Form>
  );
}

    