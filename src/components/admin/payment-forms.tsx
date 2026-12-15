
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { addAccount, addTransaction, updateTransaction, PaymentAccount, Transaction, updateAccount } from '@/lib/firebase/payments';
import { Loader2 } from 'lucide-react';
import { Textarea } from '../ui/textarea';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

// Schema for Add/Edit Account Form
const accountFormSchema = z.object({
  name: z.string().min(3, { message: 'Account name must be at least 3 characters.' }),
  remarks: z.string().optional(),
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
        await addAccount(values.name, 0, values.remarks || '');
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
  customerName: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  paymentMode: z.enum(['online', 'offline']),
  description: z.string().min(1, { message: 'Description is required.' }),
  relatedTransactionId: z.string().optional(),
  when: z.string().optional(),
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
  const [incomes, setIncomes] = React.useState<Transaction[]>([]);
  const [isLoadingIncomes, setIsLoadingIncomes] = React.useState(false);

  React.useEffect(() => {
    if (type !== 'expense') return;
    setIsLoadingIncomes(true);
    const q = query(
      collection(db, 'transactions'),
      where('accountId', '==', accountId),
      where('type', '==', 'income')
    );
    
    getDocs(q).then((snapshot) => {
      const fetchedIncomes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setIncomes(fetchedIncomes);
    }).catch(err => {
      console.error("Error fetching income transactions:", err);
    }).finally(() => {
      setIsLoadingIncomes(false);
    });
  }, [accountId, type]);

  const [existingCustomers, setExistingCustomers] = React.useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = React.useState(false);

  React.useEffect(() => {
    const q = query(
      collection(db, 'transactions'),
      where('accountId', '==', accountId)
    );
    getDocs(q).then((snapshot) => {
      const names = new Set<string>();
      snapshot.docs.forEach(doc => {
        const name = doc.data().customerName;
        if (name && name.trim()) {
          names.add(name.trim());
        }
      });
      setExistingCustomers(Array.from(names));
    }).catch(err => {
      console.error("Error fetching customer names for autocomplete:", err);
    });
  }, [accountId]);

  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      customerName: initialData?.customerName || '',
      paymentMode: initialData?.paymentMode || 'online',
      description: initialData?.description || (type === 'income' ? 'Cash Inward' : 'Cash Outward'),
      amount: initialData?.amount || 0,
      relatedTransactionId: initialData?.relatedTransactionId || '',
      when: format(
        initialData?.timestamp && typeof initialData.timestamp.toDate === 'function' ? initialData.timestamp.toDate() : new Date(),
        "yyyy-MM-dd'T'HH:mm"
      ),
    },
  });

  const inputValue = form.watch('customerName');

  const filteredSuggestions = React.useMemo(() => {
    if (!inputValue || inputValue.trim() === '') return [];
    return existingCustomers.filter(name => 
      name.toLowerCase().includes(inputValue.toLowerCase()) && 
      name.toLowerCase() !== inputValue.toLowerCase()
    );
  }, [inputValue, existingCustomers]);

  async function onSubmit(values: TransactionFormData) {
    setIsSubmitting(true);
    // Date & time: only saved when the user changed it (new entries otherwise use server time)
    const whenChanged = !!form.formState.dirtyFields.when && !!values.when;
    const when = whenChanged ? new Date(values.when as string) : undefined;
    if (when && isNaN(when.getTime())) {
      toast({ title: 'Error', description: 'Date & time sahi nahi hai.', variant: 'destructive' });
      setIsSubmitting(false);
      return;
    }
    try {
      if (initialData?.id) {
        await updateTransaction(initialData.id, accountId, { ...values, when });
        toast({
          title: 'Transaction Updated!',
          description: 'The transaction has been successfully updated.',
        });
      } else {
        await addTransaction(accountId, values.description, values.amount, type, values.customerName, values.paymentMode, values.relatedTransactionId, when);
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
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-3">
         <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-black text-slate-500 uppercase tracking-wider">Amount (₹)</FormLabel>
              <FormControl>
                <Input type="number" placeholder="e.g., 12000" {...field} className="rounded-xl bg-slate-50 border-none font-semibold h-11" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

         <FormField
          control={form.control}
          name="customerName"
          render={({ field }) => (
            <FormItem className="relative">
              <FormLabel className="text-xs font-black text-slate-500 uppercase tracking-wider">Customer Name</FormLabel>
              <FormControl>
                <Input 
                  placeholder="e.g., Rijvan Khan" 
                  {...field} 
                  className="rounded-xl bg-slate-50 border-none font-semibold h-11" 
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                />
              </FormControl>
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200/50 rounded-xl shadow-lg max-h-40 overflow-y-auto p-1.5 space-y-0.5">
                  {filteredSuggestions.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onMouseDown={() => {
                        form.setValue('customerName', name);
                        setShowSuggestions(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

         <FormField
          control={form.control}
          name="paymentMode"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-black text-slate-500 uppercase tracking-wider">Payment Mode</FormLabel>
              <FormControl>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200/50">
                  <button
                    type="button"
                    onClick={() => field.onChange('online')}
                    className={`py-2 text-xs font-black rounded-lg transition-all ${
                      field.value === 'online'
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Online (UPI/Bank)
                  </button>
                  <button
                    type="button"
                    onClick={() => field.onChange('offline')}
                    className={`py-2 text-xs font-black rounded-lg transition-all ${
                      field.value === 'offline'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Offline (Cash)
                  </button>
                </div>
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
              <FormLabel className="text-xs font-black text-slate-500 uppercase tracking-wider">Remarks / Description</FormLabel>
              <FormControl>
                <Input placeholder={type === 'income' ? "e.g., Kashmir private pkg advance" : "e.g., Cab booking payment"} {...field} className="rounded-xl bg-slate-50 border-none font-semibold h-11" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

         <FormField
          control={form.control}
          name="when"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-black text-slate-500 uppercase tracking-wider">Date &amp; Time</FormLabel>
              <FormControl>
                <Input type="datetime-local" {...field} className="rounded-xl bg-slate-50 border-none font-semibold h-11" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

         {type === 'expense' && incomes.length > 0 && (
           <FormField
            control={form.control}
            name="relatedTransactionId"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-black text-slate-500 uppercase tracking-wider">Deduct From Payment (Optional)</FormLabel>
                <FormControl>
                  <select 
                    {...field} 
                    className="w-full rounded-xl bg-slate-50 border-none font-semibold h-11 px-3 text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                  >
                    <option value="">-- None / Kis payment se deduct karna hai? --</option>
                    {incomes.map((inc) => {
                      const modeText = inc.paymentMode === 'online' ? 'Online' : 'Cash';
                      const dateText = inc.timestamp && typeof inc.timestamp.toDate === 'function' 
                        ? ` [${format(inc.timestamp.toDate(), 'dd MMM')}]` 
                        : '';
                      return (
                        <option key={inc.id} value={inc.id}>
                          {inc.customerName || 'Initial Setup'} (₹{inc.amount.toLocaleString('en-IN')}) - {modeText}{dateText}
                        </option>
                      );
                    })}
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
         )}

        <Button type="submit" className="w-full mt-4 bg-gradient-to-r from-emerald-800 to-emerald-950 text-white font-extrabold h-11 rounded-xl shadow-lg shadow-emerald-800/10 border-none" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isEditing ? 'Save Changes' : `Record ${type === 'income' ? 'Income' : 'Expense'}`}
        </Button>
      </form>
    </Form>
  );
}

    