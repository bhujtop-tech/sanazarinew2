
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PlusCircle, Loader2, IndianRupee, ArrowUpCircle, ArrowDownCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PaymentAccount, Transaction, deleteAccount, deleteTransaction } from '@/lib/firebase/payments';
import { AccountForm, TransactionForm } from '@/components/admin/payment-forms';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';

const AccountCard = ({ account }: { account: PaymentAccount }) => {
    const { toast } = useToast();

    const handleDelete = async () => {
        try {
            await deleteAccount(account.id);
            toast({
                title: 'Account Deleted',
                description: `The account "${account.name}" and all its transactions have been deleted.`,
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete account.',
                variant: 'destructive',
            });
        }
    };
    
    return (
        <Card className="flex flex-col justify-between">
            <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold truncate">{account.name}</CardTitle>
                <CardDescription>{account.remarks || 'Current Balance'}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex justify-between items-center">
                    <p className="text-2xl font-bold">₹{account.currentBalance.toLocaleString('en-IN')}</p>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive h-8 w-8">
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will permanently delete the account "{account.name}" and all its transactions. This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
                 <p className="text-xs text-muted-foreground mt-1">
                    Initial: ₹{account.initialAmount.toLocaleString('en-IN')}
                </p>
            </CardContent>
        </Card>
    );
};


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

export default function AdminPaymentsPage() {
    const [accounts, setAccounts] = React.useState<PaymentAccount[]>([]);
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);
    const [isAddTxOpen, setIsAddTxOpen] = React.useState(false);

    React.useEffect(() => {
        setIsLoading(true);
        const accQuery = query(collection(db, 'paymentAccounts'), orderBy('timestamp', 'desc'));
        const txQuery = query(collection(db, 'transactions'), orderBy('timestamp', 'desc'));

        const unsubAccounts = onSnapshot(accQuery, (snapshot) => {
            const allAccounts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentAccount));
            setAccounts(allAccounts);
        });

        const unsubTransactions = onSnapshot(txQuery, (snapshot) => {
            const allTransactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
            setTransactions(allTransactions);
            setIsLoading(false);
        });
        
        return () => {
            unsubAccounts();
            unsubTransactions();
        };
    }, []);

    const accountMap = React.useMemo(() => {
        return new Map(accounts.map(acc => [acc.id, acc.name]));
    }, [accounts]);
    
    const totalBalance = React.useMemo(() => {
        return accounts.reduce((acc, account) => acc + account.currentBalance, 0);
    }, [accounts]);

    return (
        <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
            <AdminHeader />
            <main className="flex-1 p-4 md:p-6 space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">Payments</h1>
                     {!isLoading && (
                        <div className="bg-primary/10 text-primary font-bold p-2 px-4 rounded-full">
                           <span className="text-sm">Avl. Balance:</span> ₹{totalBalance.toLocaleString('en-IN')}
                        </div>
                    )}
                </div>
                
                {isLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 gap-4">
                            {accounts.length > 0 ? (
                                accounts.map(acc => <AccountCard key={acc.id} account={acc} />)
                            ) : (
                                <Card className="col-span-1 text-center py-8">
                                    <CardContent>
                                        <IndianRupee className="mx-auto h-10 w-10 text-muted-foreground" />
                                        <p className="mt-4 text-sm text-muted-foreground">No payment accounts yet. Click "Add Account" to start.</p>
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                         <div className="grid grid-cols-2 gap-4">
                            <Dialog open={isAddAccountOpen} onOpenChange={setIsAddAccountOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Add Account</Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-sm w-[90%] rounded-2xl">
                                    <DialogHeader>
                                        <DialogTitle>Add New Payment Account</DialogTitle>
                                        <DialogDescription>Create a new ledger for incoming payments (e.g., from a tour package).</DialogDescription>
                                    </DialogHeader>
                                    <AccountForm onSave={() => setIsAddAccountOpen(false)} />
                                </DialogContent>
                            </Dialog>
                             <Dialog open={isAddTxOpen} onOpenChange={setIsAddTxOpen}>
                                <DialogTrigger asChild>
                                    <Button><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-sm w-[90%] rounded-2xl">
                                    <DialogHeader>
                                        <DialogTitle>Add New Transaction</DialogTitle>
                                        <DialogDescription>Record a new income or expense for an account.</DialogDescription>
                                    </DialogHeader>
                                    <TransactionForm accounts={accounts} onSave={() => setIsAddTxOpen(false)} />
                                </DialogContent>
                            </Dialog>
                        </div>

                        <div>
                            <h2 className="text-lg font-bold mb-4">Recent Transactions</h2>
                            <div className="space-y-3">
                                {transactions.length > 0 ? (
                                    transactions.map(tx => (
                                        <TransactionRow key={tx.id} tx={tx} accountName={accountMap.get(tx.accountId) || 'Unknown Account'} />
                                    ))
                                ) : (
                                    <p className="text-muted-foreground text-center py-8">No transactions recorded yet.</p>
                                )}
                            </div>
                        </div>
                    </>
                )}

            </main>
            <CrmBottomNavigation />
        </div>
    );
}
