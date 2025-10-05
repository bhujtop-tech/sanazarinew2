
'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PlusCircle, Loader2, IndianRupee, ArrowUpCircle, ArrowDownCircle, Trash2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, onSnapshot, doc, getDoc, where, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PaymentAccount, Transaction, deleteTransaction } from '@/lib/firebase/payments';
import { TransactionForm } from '@/components/admin/payment-forms';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import Link from 'next/link';

const TransactionRow = ({ tx, accountName }: { tx: Transaction; accountName: string }) => {
    const { toast } = useToast();
    const isExpense = tx.type === 'expense';
    
     const handleDelete = async () => {
        try {
            await deleteTransaction(tx.id, tx.accountId, tx.amount, tx.type);
            toast({
                title: 'Transaction Deleted',
                description: `The transaction has been successfully deleted and account balance updated.`,
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete transaction.',
                variant: 'destructive',
            });
        }
    };

    return (
        <div className="flex items-start justify-between gap-4 p-3 rounded-lg bg-muted/50">
            <div className="flex items-start gap-3">
                <div className={cn("mt-1 p-1.5 rounded-full", isExpense ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600')}>
                    {isExpense ? <ArrowDownCircle className="w-5 h-5" /> : <ArrowUpCircle className="w-5 h-5" />}
                </div>
                <div className="flex-1">
                    <p className="font-semibold text-sm">{tx.description}</p>
                    <p className="text-xs text-muted-foreground">{accountName}</p>
                     {tx.timestamp && <p className="text-xs text-muted-foreground mt-1">{format(tx.timestamp.toDate(), 'PP, p')}</p>}
                </div>
            </div>
            <div className="text-right">
                <p className={cn("font-bold text-base", isExpense ? 'text-red-600' : 'text-green-600')}>
                    {isExpense ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                </p>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                            <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will permanently delete this transaction and update the account balance. This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    );
}

export default function AccountDetailsPage({ params }: { params: { id: string } }) {
    const { id } = params;
    const [account, setAccount] = React.useState<PaymentAccount | null>(null);
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isIncomeOpen, setIsIncomeOpen] = React.useState(false);
    const [isExpenseOpen, setIsExpenseOpen] = React.useState(false);
    const { toast } = useToast();

    React.useEffect(() => {
        if (!id) return;
        setIsLoading(true);

        // Fetch account details
        const accountDocRef = doc(db, 'paymentAccounts', id);
        const unsubAccount = onSnapshot(accountDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setAccount({ id: docSnap.id, ...docSnap.data() } as PaymentAccount);
            } else {
                toast({ title: 'Error', description: 'Account not found.', variant: 'destructive' });
                setAccount(null);
            }
        });

        // Fetch transactions for this account
        const txQuery = query(
            collection(db, 'transactions'),
            where('accountId', '==', id)
        );
        
        const unsubTransactions = onSnapshot(txQuery, (snapshot) => {
            const allTransactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
            // Sort client-side
            allTransactions.sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis());
            setTransactions(allTransactions);
            setIsLoading(false);
        }, (error) => {
          console.error("Error fetching transactions:", error);
          toast({ title: 'Error', description: 'Could not fetch transactions.', variant: 'destructive'});
          setIsLoading(false);
        });
        
        return () => {
            unsubAccount();
            unsubTransactions();
        };
    }, [id, toast]);

    if (isLoading) {
        return (
            <div className="flex flex-col min-h-screen items-center justify-center bg-muted/40">
                <Loader2 className="h-10 w-10 animate-spin" />
            </div>
        )
    }

    if (!account) {
         return (
            <div className="flex flex-col min-h-screen items-center justify-center bg-muted/40 p-4 text-center">
                 <h2 className="text-xl font-bold">Account Not Found</h2>
                 <p className="text-muted-foreground">The requested payment account does not exist or has been deleted.</p>
                 <Button asChild variant="link" className="mt-4">
                    <Link href="/admin-rijvan/crm/payments">Go Back to Payments</Link>
                 </Button>
            </div>
        )
    }

    return (
        <div className="flex flex-col min-h-screen bg-muted/40">
            <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b">
                <div className="container mx-auto flex items-center h-16 px-4 gap-4">
                    <Button asChild variant="ghost" size="icon">
                        <Link href="/admin-rijvan/crm/payments">
                            <ArrowLeft />
                        </Link>
                    </Button>
                    <div className="flex-1">
                        <h1 className="text-lg font-bold truncate">{account.name}</h1>
                        <p className="text-xs text-muted-foreground truncate">{account.remarks}</p>
                    </div>
                </div>
            </header>
            <main className="flex-1 p-4 md:p-6 space-y-6">
                <Card>
                    <CardHeader>
                        <CardDescription>Current Balance</CardDescription>
                        <CardTitle className="text-4xl">₹{account.currentBalance.toLocaleString('en-IN')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            Initial Amount: ₹{account.initialAmount.toLocaleString('en-IN')}
                        </p>
                    </CardContent>
                </Card>

                 <div className="grid grid-cols-2 gap-4">
                    <Dialog open={isIncomeOpen} onOpenChange={setIsIncomeOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100 hover:text-green-800">
                                <PlusCircle className="mr-2 h-4 w-4" /> Cash In
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-sm w-[90%] rounded-2xl">
                            <DialogHeader>
                                <DialogTitle>Add Income (Cash In)</DialogTitle>
                                <DialogDescription>Record a new income for "{account.name}".</DialogDescription>
                            </DialogHeader>
                            <TransactionForm accountId={id} type="income" onSave={() => setIsIncomeOpen(false)} />
                        </DialogContent>
                    </Dialog>
                     <Dialog open={isExpenseOpen} onOpenChange={setIsExpenseOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800">
                               <PlusCircle className="mr-2 h-4 w-4" /> Cash Out
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-sm w-[90%] rounded-2xl">
                            <DialogHeader>
                                <DialogTitle>Add Expense (Cash Out)</DialogTitle>
                                <DialogDescription>Record a new expense for "{account.name}".</DialogDescription>
                            </DialogHeader>
                            <TransactionForm accountId={id} type="expense" onSave={() => setIsExpenseOpen(false)} />
                        </DialogContent>
                    </Dialog>
                </div>

                <div>
                    <h2 className="text-lg font-bold mb-4">Recent Transactions</h2>
                    <div className="space-y-3">
                        {transactions.length > 0 ? (
                            transactions.map(tx => (
                                <TransactionRow key={tx.id} tx={tx} accountName={account.name} />
                            ))
                        ) : (
                            <p className="text-muted-foreground text-center py-8">No transactions recorded for this account yet.</p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );

    

    

    

    